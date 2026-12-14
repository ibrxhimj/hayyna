"""Row-level security test for the Hayyna schema, run against a plain Postgres with a stand-in for
Supabase's auth schema (auth.users, auth.uid(), anon/authenticated roles).

Usage: python supabase/tests/rls_test.py "postgresql://postgres@localhost:54329/postgres"
It drops and recreates everything in the target database. Never point it at a real project.
"""
import sys
import uuid
from pathlib import Path

import psycopg

ROOT = Path(__file__).resolve().parents[1]
DSN = sys.argv[1] if len(sys.argv) > 1 else "postgresql://postgres@localhost:54329/postgres"

STUB = """
drop schema if exists public cascade; drop schema if exists auth cascade;
create schema public; create schema auth;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
"""

passed, failed = 0, 0


def check(name, ok):
    global passed, failed
    if ok:
        passed += 1
        print(f"  ok    {name}")
    else:
        failed += 1
        print(f"  FAIL  {name}")


class As:
    """Run statements as a given user (None = anon) inside a savepoint-free autocommit connection."""

    def __init__(self, conn, uid):
        self.c, self.uid = conn, uid

    def run(self, sql, params=()):
        with self.c.cursor() as cur:
            cur.execute("reset role")
            cur.execute("select set_config('request.jwt.claim.sub', %s, false)", (str(self.uid) if self.uid else "",))
            cur.execute("set role " + ("authenticated" if self.uid else "anon"))
            try:
                cur.execute(sql, params)
                rows = cur.fetchall() if cur.description else []
                return True, rows
            except psycopg.Error as e:
                return False, str(e).splitlines()[0]
            finally:
                cur.execute("reset role")


def main():
    conn = psycopg.connect(DSN, autocommit=True)
    conn.execute(STUB)
    conn.execute((ROOT / "migrations" / "0001_init.sql").read_text())
    conn.execute((ROOT / "seed.sql").read_text())
    print("schema + seed loaded")

    A, B, C, M = (uuid.uuid4() for _ in range(4))
    for u in (A, B, C, M):
        conn.execute("insert into auth.users (id, email) values (%s, %s)", (u, f"{u}@test"))
    check("profile row created for every new user", conn.execute("select count(*) from public.profiles").fetchone()[0] == 4)
    conn.execute("update public.profiles set is_moderator = true where id = %s", (M,))

    a, b, c, m, anon = As(conn, A), As(conn, B), As(conn, C), As(conn, M), As(conn, None)
    ready = "update public.profiles set nickname=%s, town='madinat_zayed', is_adult=true, agreed_rules=true where id = auth.uid()"
    for who, nick in ((a, "Organiser"), (b, "Member"), (m, "Mod")):
        ok, _ = who.run(ready, (nick,))
        check(f"{nick} can complete own profile", ok)
    ok, err = b.run("update public.profiles set is_moderator = true where id = auth.uid()")
    check("cannot make yourself a moderator", not ok)
    ok, rows = b.run("select count(*) from public.profiles")
    check("profiles: a user sees only their own row", ok and rows[0][0] == 1)
    ok, rows = anon.run("select count(*) from public.profiles")
    check("profiles: anon sees none", ok and rows[0][0] == 0)

    # clubs
    ok, _ = c.run("insert into public.clubs (town, name, category) values ('madinat_zayed', 'No profile club', 'sport')")
    check("user without a complete profile cannot create a club", not ok)
    ok, rows = a.run("insert into public.clubs (town, name, category, status) values ('madinat_zayed', 'Friday cricket', 'sport', 'live') returning id, status")
    check("organiser can create a club; status forced to pending", ok and rows[0][1] == "pending")
    club = rows[0][0]
    ok, rows = a.run("select role, status from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    check("creator becomes approved organiser", ok and rows == [("organiser", "approved")])
    ok, rows = anon.run("select count(*) from public.clubs where id = %s", (club,))
    check("pending club hidden from anon", ok and rows[0][0] == 0)
    ok, rows = b.run("select count(*) from public.clubs where id = %s", (club,))
    check("pending club hidden from other users", ok and rows[0][0] == 0)
    ok, rows = a.run("select count(*) from public.clubs where id = %s", (club,))
    check("creator sees own pending club", ok and rows[0][0] == 1)
    ok, _ = b.run("select public.moderate('club', %s, 'live')", (club,))
    check("non-moderator cannot moderate", not ok)
    ok, _ = a.run("update public.clubs set status = 'live' where id = %s", (club,))
    check("organiser cannot approve own club", not ok)
    ok, _ = m.run("select public.moderate('club', %s, 'live')", (club,))
    check("moderator approves club", ok)
    ok, rows = anon.run("select name from public.clubs where id = %s", (club,))
    check("live club visible to anon", ok and rows == [("Friday cricket",)])

    # WhatsApp link: members only
    ok, _ = a.run("insert into public.club_private (club_id, whatsapp_link) values (%s, 'https://chat.whatsapp.com/AbC123')", (club,))
    check("organiser can add WhatsApp link", ok)
    ok, _ = a.run("update public.club_private set whatsapp_link = 'not a link' where club_id = %s", (club,))
    check("invalid WhatsApp link rejected", not ok)
    ok, rows = b.run("select count(*) from public.club_private where club_id = %s", (club,))
    check("non-member cannot see WhatsApp link", ok and rows[0][0] == 0)
    ok, rows = anon.run("select count(*) from public.club_private")
    check("anon cannot see WhatsApp links", ok and rows[0][0] == 0)

    # joining
    ok, _ = c.run("insert into public.memberships (club_id, user_id) values (%s, auth.uid())", (club,))
    check("user without complete profile cannot join", not ok)
    ok, _ = b.run("insert into public.memberships (club_id, user_id, role, status) values (%s, auth.uid(), 'organiser', 'approved')", (club,))
    ok2, rows = b.run("select role, status from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    check("joining an open club: forced to approved member, never organiser", ok and rows == [("member", "approved")])
    ok, rows = b.run("select whatsapp_link from public.club_private where club_id = %s", (club,))
    check("approved member sees WhatsApp link", ok and rows == [("https://chat.whatsapp.com/AbC123",)])
    ok, _ = b.run("insert into public.memberships (club_id, user_id) values (%s, %s)", (club, str(C)))
    check("cannot add someone else to a club", not ok)
    ok, rows = anon.run("select members from public.club_counts where club_id = %s", (club,))
    check("public member count = 2", ok and rows == [(2,)])
    ok, rows = b.run("select count(*) from public.memberships where club_id = %s", (club,))
    check("member sees only own membership row", ok and rows[0][0] == 1)
    ok, rows = a.run("select count(*) from public.memberships where club_id = %s", (club,))
    check("organiser sees all memberships of the club", ok and rows[0][0] == 2)

    # approval-mode club
    ok, rows = a.run("insert into public.clubs (town, name, category, join_mode) values ('madinat_zayed', 'Language swap', 'language', 'approve') returning id")
    club2 = rows[0][0]
    m.run("select public.moderate('club', %s, 'live')", (club2,))
    a.run("insert into public.club_private (club_id, whatsapp_link) values (%s, 'https://chat.whatsapp.com/Xyz789')", (club2,))
    ok, _ = b.run("insert into public.memberships (club_id, user_id) values (%s, auth.uid())", (club2,))
    ok2, rows = b.run("select status from public.memberships where club_id = %s and user_id = auth.uid()", (club2,))
    check("joining an approval club: pending", ok and rows == [("pending",)])
    ok, rows = b.run("select count(*) from public.club_private where club_id = %s", (club2,))
    check("pending member cannot see WhatsApp link", ok and rows[0][0] == 0)
    ok, rows = a.run("select nickname from public.club_requests(%s)", (club2,))
    check("organiser sees requester's nickname", ok and rows == [("Member",)])
    ok, rows = b.run("select count(*) from public.club_requests(%s)", (club2,))
    check("non-organiser sees no requests", ok and rows[0][0] == 0)
    ok, _ = b.run("update public.memberships set status = 'approved' where club_id = %s and user_id = auth.uid()", (club2,))
    ok2, rows = b.run("select status from public.memberships where club_id = %s and user_id = auth.uid()", (club2,))
    check("member cannot approve themselves", rows == [("pending",)])
    ok, _ = a.run("update public.memberships set status = 'approved' where club_id = %s and user_id = %s", (club2, str(B)))
    ok2, rows = b.run("select status from public.memberships where club_id = %s and user_id = auth.uid()", (club2,))
    check("organiser approves member", ok and rows == [("approved",)])
    ok, _ = a.run("update public.memberships set role = 'organiser' where club_id = %s and user_id = %s", (club2, str(B)))
    check("organiser cannot change roles (column not granted)", not ok)

    # events
    ok, rows = a.run("insert into public.events (town, title, category, starts_at, club_id, status, source) values ('madinat_zayed', 'Friday game', 'sport', now() + interval '1 day', %s, 'pending', 'official') returning status, source", (club,))
    check("organiser meetup for a live club: live at once, source=club", ok and rows == [("live", "club")])
    ok, rows = anon.run("select id from public.events where title = 'Friday game'")
    ev = rows[0][0] if rows else None
    check("live meetup visible to anon", ok and ev is not None)
    ok, rows = b.run("insert into public.events (town, title, category, starts_at, status) values ('madinat_zayed', 'Coffee', 'culture', now() + interval '2 days', 'live') returning id, status, source")
    check("resident event: pending, source=resident", ok and rows[0][1:] == ("pending", "resident"))
    ev2 = rows[0][0]
    ok, rows = anon.run("select count(*) from public.events where id = %s", (ev2,))
    check("pending event hidden from anon", ok and rows[0][0] == 0)
    ok, _ = b.run("insert into public.events (town, title, category, starts_at, club_id) values ('madinat_zayed', 'Hijack', 'sport', now() + interval '1 day', %s)", (club,))
    check("non-organiser cannot post a meetup for a club", not ok)

    # RSVPs
    ok, _ = b.run("insert into public.rsvps (event_id, user_id) values (%s, auth.uid())", (ev,))
    check("member can RSVP to a live event", ok)
    ok, _ = b.run("insert into public.rsvps (event_id, user_id) values (%s, auth.uid())", (ev2,))
    check("cannot RSVP to a pending event", not ok)
    ok, _ = b.run("insert into public.rsvps (event_id, user_id) values (%s, %s)", (ev, str(A)))
    check("cannot RSVP for someone else", not ok)
    ok, rows = anon.run("select going from public.event_counts where event_id = %s", (ev,))
    check("public going count = 1", ok and rows == [(1,)])
    ok, rows = anon.run("select count(*) from public.rsvps")
    check("anon cannot see who is going", ok and rows[0][0] == 0)
    ok, rows = a.run("select count(*) from public.rsvps")
    check("organiser cannot see who is going either", ok and rows[0][0] == 0)
    ok, _ = b.run("delete from public.rsvps where event_id = %s and user_id = auth.uid()", (ev,))
    ok2, rows = anon.run("select count(*) from public.event_counts where event_id = %s", (ev,))
    check("member can cancel RSVP", ok and rows[0][0] == 0)

    # reports
    ok, _ = b.run("insert into public.reports (target_type, target_id, reason, reporter_id) values ('event', %s, 'spam test', auth.uid())", (ev2,))
    check("signed-in user can report", ok)
    ok, _ = anon.run("insert into public.reports (target_type, target_id, reason, reporter_id) values ('event', %s, 'anon spam', null)", (ev2,))
    check("anon cannot report", not ok)
    ok, rows = b.run("select count(*) from public.reports")
    check("reporter cannot read reports", ok and rows[0][0] == 0)
    ok, rows = m.run("select count(*) from public.reports")
    check("moderator reads reports", ok and rows[0][0] == 1)

    # leaving
    ok, _ = a.run("delete from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    ok2, rows = a.run("select count(*) from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    check("organiser cannot leave (would orphan the club)", rows[0][0] == 1)
    ok, _ = b.run("delete from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    ok2, rows = b.run("select count(*) from public.memberships where club_id = %s and user_id = auth.uid()", (club,))
    check("member can leave", ok and rows[0][0] == 0)

    # venues
    ok, rows = anon.run("select count(*) from public.venues")
    check("seeded venues readable by anon", ok and rows[0][0] == 8)
    ok, _ = b.run("insert into public.venues (town, name_en, kind) values ('madinat_zayed', 'Fake', 'park')")
    check("users cannot add venues", not ok)

    print(f"\n{passed} passed, {failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
