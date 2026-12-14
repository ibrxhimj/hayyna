-- Hayyna: schema, row-level security and moderation.
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe defaults: everything new is
-- 'pending' until a moderator approves it, except meetups posted by the organiser of an approved club.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- reference values
create or replace function public.valid_town(t text) returns boolean
language sql immutable as $$
  select t in ('madinat_zayed', 'al_dhannah', 'liwa', 'ghayathi', 'mirfa', 'sila', 'delma')
$$;

create or replace function public.valid_category(c text) returns boolean
language sql immutable as $$
  select c in ('sport', 'fitness', 'outdoors', 'family', 'culture', 'language', 'games', 'food',
               'volunteering', 'other')
$$;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  nickname     text check (nickname is null or char_length(nickname) between 2 and 30),
  town         text check (town is null or public.valid_town(town)),
  is_resident  boolean not null default true,
  languages    text[] not null default '{}',
  is_adult     boolean not null default false,
  agreed_rules boolean not null default false,
  is_moderator boolean not null default false,
  created_at   timestamptz not null default now()
);

create table public.venues (
  id          uuid primary key default gen_random_uuid(),
  town        text not null check (public.valid_town(town)),
  name_en     text not null,
  name_ar     text,
  kind        text not null check (kind in ('centre', 'pitch', 'park', 'track', 'harbour', 'beach', 'cafe', 'court', 'gym', 'mall', 'other')),
  is_partner  boolean not null default false,
  perk_en     text,
  perk_ar     text,
  map_url     text,
  source_url  text,
  verified_at date,
  created_at  timestamptz not null default now()
);

create table public.clubs (
  id             uuid primary key default gen_random_uuid(),
  town           text not null check (public.valid_town(town)),
  name           text not null check (char_length(name) between 3 and 60),
  category       text not null check (public.valid_category(category)),
  description    text not null default '' check (char_length(description) <= 600),
  languages      text[] not null default '{}',
  join_mode      text not null default 'open' check (join_mode in ('open', 'approve')),
  existing_group boolean not null default false,
  status         text not null default 'pending' check (status in ('pending', 'live', 'hidden')),
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);

-- The club's WhatsApp group link lives apart, so row-level security can show it to approved members only.
create table public.club_private (
  club_id       uuid primary key references public.clubs (id) on delete cascade,
  whatsapp_link text check (whatsapp_link is null or whatsapp_link ~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]+$')
);

create table public.memberships (
  club_id    uuid not null references public.clubs (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text not null default 'member' check (role in ('organiser', 'member')),
  status     text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now(),
  primary key (club_id, user_id)
);

create table public.events (
  id         uuid primary key default gen_random_uuid(),
  town       text not null check (public.valid_town(town)),
  title      text not null check (char_length(title) between 3 and 80),
  title_ar   text,
  details    text not null default '' check (char_length(details) <= 600),
  category   text not null check (public.valid_category(category)),
  starts_at  timestamptz not null,
  ends_at    timestamptz,
  venue_id   uuid references public.venues (id) on delete set null,
  place_text text,
  club_id    uuid references public.clubs (id) on delete cascade,
  source     text not null default 'resident' check (source in ('resident', 'club', 'official')),
  link       text,
  status     text not null default 'pending' check (status in ('pending', 'live', 'hidden')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);

create table public.rsvps (
  event_id   uuid not null references public.events (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('club', 'event')),
  target_id   uuid not null,
  reason      text not null check (char_length(reason) between 3 and 300),
  reporter_id uuid references public.profiles (id) on delete set null,
  status      text not null default 'open' check (status in ('open', 'resolved')),
  created_at  timestamptz not null default now()
);

create index events_town_time on public.events (town, starts_at) where status = 'live';
create index events_club on public.events (club_id);
create index clubs_town on public.clubs (town) where status = 'live';
create index venues_town on public.venues (town);

-- ---------------------------------------------------------------- helpers (security definer avoids RLS recursion)
create or replace function public.is_moderator() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_moderator from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.is_organiser(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                 where club_id = cid and user_id = auth.uid() and role = 'organiser' and status = 'approved')
$$;

create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                 where club_id = cid and user_id = auth.uid() and status = 'approved')
$$;

create or replace function public.profile_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and nickname is not null and is_adult and agreed_rules)
$$;

-- ---------------------------------------------------------------- triggers
-- A profile row for every new account.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- New clubs: always pending, creator becomes the approved organiser.
create or replace function public.club_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_by := auth.uid();
  if not public.is_moderator() then new.status := 'pending'; end if;
  return new;
end $$;
create trigger clubs_before_insert before insert on public.clubs
  for each row execute function public.club_before_insert();

create or replace function public.club_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.created_by is not null then
    insert into public.memberships (club_id, user_id, role, status)
    values (new.id, new.created_by, 'organiser', 'approved') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger clubs_after_insert after insert on public.clubs
  for each row execute function public.club_after_insert();

-- Joining: role is always 'member'; open clubs approve at once, others wait for the organiser.
create or replace function public.membership_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare mode text;
begin
  -- Rows inserted by club_after_insert (the organiser) arrive from inside another trigger: keep them as given.
  if pg_trigger_depth() > 1 or auth.uid() is null then return new; end if;
  if new.user_id = auth.uid() and not public.is_organiser(new.club_id) then
    select join_mode into mode from public.clubs where id = new.club_id;
    new.role := 'member';
    new.status := case when mode = 'open' then 'approved' else 'pending' end;
  end if;
  return new;
end $$;
create trigger memberships_before_insert before insert on public.memberships
  for each row execute function public.membership_before_insert();

-- Events: source and status are decided here, never by the client.
-- A meetup by the organiser of a live club goes live at once; anything else waits for a moderator.
create or replace function public.event_before_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare club_status text;
begin
  new.created_by := auth.uid();
  if public.is_moderator() then return new; end if;
  if new.club_id is not null then
    select status into club_status from public.clubs where id = new.club_id;
    new.source := 'club';
    new.status := case when club_status = 'live' and public.is_organiser(new.club_id) then 'live' else 'pending' end;
  else
    new.source := 'resident';
    new.status := 'pending';
  end if;
  return new;
end $$;
create trigger events_before_insert before insert on public.events
  for each row execute function public.event_before_insert();

-- ---------------------------------------------------------------- moderation (one function, moderators only)
create or replace function public.moderate(kind text, target uuid, new_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'not allowed'; end if;
  if kind = 'club' and new_status in ('live', 'hidden', 'pending') then
    update public.clubs set status = new_status where id = target;
  elsif kind = 'event' and new_status in ('live', 'hidden', 'pending') then
    update public.events set status = new_status where id = target;
  elsif kind = 'report' and new_status in ('open', 'resolved') then
    update public.reports set status = new_status where id = target;
  else
    raise exception 'bad request';
  end if;
end $$;

-- ---------------------------------------------------------------- public counts (numbers only, never who)
create view public.event_counts as
  select event_id, count(*)::int as going from public.rsvps group by event_id;
create view public.club_counts as
  select club_id, count(*)::int as members from public.memberships where status = 'approved' group by club_id;
comment on view public.event_counts is 'Deliberately runs with owner rights: exposes counts, not identities.';
comment on view public.club_counts is 'Deliberately runs with owner rights: exposes counts, not identities.';

-- ---------------------------------------------------------------- row-level security
alter table public.profiles     enable row level security;
alter table public.venues       enable row level security;
alter table public.clubs        enable row level security;
alter table public.club_private enable row level security;
alter table public.memberships  enable row level security;
alter table public.events       enable row level security;
alter table public.rsvps        enable row level security;
alter table public.reports      enable row level security;

-- profiles: only yourself (and moderators). Nicknames are never shown publicly.
create policy profiles_read on public.profiles for select using (id = auth.uid() or public.is_moderator());
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated, anon;
grant update (nickname, town, is_resident, languages, is_adult, agreed_rules) on public.profiles to authenticated;

-- venues: everyone reads; moderators write.
create policy venues_read on public.venues for select using (true);
create policy venues_write on public.venues for all using (public.is_moderator()) with check (public.is_moderator());

-- clubs
create policy clubs_read on public.clubs for select
  using (status = 'live' or created_by = auth.uid() or public.is_moderator());
create policy clubs_insert on public.clubs for insert to authenticated
  with check (public.profile_ready());
create policy clubs_update on public.clubs for update to authenticated
  using (public.is_organiser(id)) with check (public.is_organiser(id));
revoke update on public.clubs from authenticated, anon;
grant update (name, category, description, languages, join_mode, existing_group) on public.clubs to authenticated;

-- club_private: approved members, organisers, moderators.
create policy club_private_read on public.club_private for select
  using (public.is_member(club_id) or public.is_moderator());
create policy club_private_write on public.club_private for insert to authenticated
  with check (public.is_organiser(club_id));
create policy club_private_update on public.club_private for update to authenticated
  using (public.is_organiser(club_id)) with check (public.is_organiser(club_id));

-- memberships
create policy memberships_read on public.memberships for select
  using (user_id = auth.uid() or public.is_organiser(club_id) or public.is_moderator());
create policy memberships_join on public.memberships for insert to authenticated
  with check (user_id = auth.uid() and public.profile_ready()
              and exists (select 1 from public.clubs c where c.id = club_id and c.status = 'live'));
create policy memberships_leave on public.memberships for delete
  using ((user_id = auth.uid() and role = 'member') or (public.is_organiser(club_id) and role = 'member'));
create policy memberships_approve on public.memberships for update to authenticated
  using (public.is_organiser(club_id)) with check (public.is_organiser(club_id));
revoke update on public.memberships from authenticated, anon;
grant update (status) on public.memberships to authenticated;

-- events
create policy events_read on public.events for select
  using (status = 'live' or created_by = auth.uid()
         or (club_id is not null and public.is_organiser(club_id)) or public.is_moderator());
create policy events_insert on public.events for insert to authenticated
  with check (public.profile_ready() and (club_id is null or public.is_organiser(club_id)));

-- rsvps: your own only; counts come from event_counts.
create policy rsvps_read on public.rsvps for select using (user_id = auth.uid() or public.is_moderator());
create policy rsvps_add on public.rsvps for insert to authenticated
  with check (user_id = auth.uid() and public.profile_ready()
              and exists (select 1 from public.events e where e.id = event_id and e.status = 'live'));
create policy rsvps_remove on public.rsvps for delete using (user_id = auth.uid());

-- reports: anyone signed in can report; moderators read.
create policy reports_add on public.reports for insert to authenticated with check (reporter_id = auth.uid());
create policy reports_read on public.reports for select using (public.is_moderator());

grant select on public.event_counts, public.club_counts to anon, authenticated;
grant execute on function public.moderate(text, uuid, text) to authenticated;

-- ---------------------------------------------------------------- organiser view of join requests
-- Organisers need a requester's nickname to approve them; profiles stay private otherwise.
create or replace function public.club_requests(cid uuid)
returns table (user_id uuid, nickname text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.nickname, m.created_at
  from public.memberships m join public.profiles p on p.id = m.user_id
  where m.club_id = cid and m.status = 'pending' and public.is_organiser(cid)
  order by m.created_at
$$;
grant execute on function public.club_requests(uuid) to authenticated;
