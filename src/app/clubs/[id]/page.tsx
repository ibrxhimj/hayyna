import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { ApproveMember, JoinButton, LeaveButton, ReportButton, ShareRow } from "@/components/actions-ui";
import { EventRow, membersText } from "@/components/cards";
import { CategoryTile, LockIcon, PlusIcon, WhatsAppIcon } from "@/components/icons";
import { getClub, getClubEvents, getJoinRequests, getMembership, getMyRsvps, getViewer, getWhatsApp } from "@/lib/data";
import { getI18n } from "@/lib/prefs";
import { dayLabel } from "@/lib/format";
import type { Dict } from "@/lib/i18n";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const c = await getClub(id);
  if (!c) return {};
  const { t } = await getI18n();
  const title = `${c.name} · ${t.towns[c.town]}`;
  const description = `${membersText(c.members, t)} · ${t.categories[c.category]} · Tap to join`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary", title, description } };
}

export default async function ClubPage({ params }: Params) {
  const { id } = await params;
  const [club, viewer, { t, locale }] = await Promise.all([getClub(id), getViewer(), getI18n()]);
  if (!club) notFound();
  const [membership, events] = await Promise.all([getMembership(club.id, viewer.userId), getClubEvents(club.id)]);
  const isOrganiser = membership?.role === "organiser";
  const isMember = membership?.status === "approved";
  const [whatsapp, requests, mine] = await Promise.all([
    isMember ? getWhatsApp(club.id) : Promise.resolve(null),
    isOrganiser ? getJoinRequests(club.id) : Promise.resolve([]),
    getMyRsvps(viewer.userId, events.map((e) => e.id)),
  ]);
  const langs = club.languages.map((l) => t.languages[l as keyof Dict["languages"]] ?? l).join(" · ");

  return (
    <>
      <PageHeader title={club.name} back="/clubs" subtitle={`${t.towns[club.town]} · ${t.categories[club.category]}`}>
        <div className="mt-4 flex items-center gap-4">
          <CategoryTile c={club.category} size={64} />
          <div className="min-w-0">
            <div className="t-head tabular">{membersText(club.members, t)}</div>
            <div className="t-foot" style={{ color: "var(--label-2)" }}>{club.join_mode === "open" ? t.clubs.openToAll : t.clubs.byApproval}</div>
            {club.existing_group && (
              <span className="badge mt-1" style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>{t.clubs.existing}</span>
            )}
          </div>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-xl space-y-5 px-4">
        {club.status === "pending" && (
          <p className="t-sub rounded-[14px] px-4 py-3" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>{t.club.pendingReview}</p>
        )}

        {isOrganiser ? (
          <div className="t-sub rounded-[14px] px-4 py-3 font-medium" style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>{t.club.organiser}</div>
        ) : club.status === "live" && (
          <JoinButton clubId={club.id} joinMode={club.join_mode}
            initial={membership ? (membership.status === "approved" ? "approved" : "pending") : "none"} />
        )}

        {isMember && whatsapp && (
          <div>
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-block" style={{ background: "#25d366", color: "#fff" }}>
              <WhatsAppIcon className="text-[20px]" /> {t.club.whatsapp}
            </a>
            <p className="t-foot mt-1.5 flex items-center justify-center gap-1" style={{ color: "var(--label-2)" }}>
              <LockIcon className="text-[12px]" /> {t.club.whatsappHint}
            </p>
          </div>
        )}

        {(club.description || langs) && (
          <div className="group">
            {club.description && <p dir="auto" className="t-body whitespace-pre-line px-4 py-3 text-start">{club.description}</p>}
            {langs && (
              <div className="row"><span className="t-sub" style={{ color: "var(--label-2)" }}>{t.club.languages}</span><span className="t-sub ms-auto">{langs}</span></div>
            )}
          </div>
        )}

        <section>
          <div className="mb-1.5 flex items-center justify-between px-1">
            <h2 className="t-section">{t.club.upcoming}</h2>
            {isOrganiser && club.status === "live" && (
              <Link href={`/events/new?club=${club.id}`} className="t-sub inline-flex items-center gap-1 font-semibold" style={{ color: "var(--tint)" }}>
                <PlusIcon strokeWidth={2.6} /> {t.club.postMeetup}
              </Link>
            )}
          </div>
          {events.length === 0 ? (
            <div className="group px-4 py-4"><p className="t-sub" style={{ color: "var(--label-2)" }}>{t.club.noUpcoming}</p></div>
          ) : (
            <div className="group">
              {events.map((e) => (
                <div key={e.id}>
                  <div className="t-foot px-4 pt-2.5 font-semibold" style={{ color: "var(--label-2)" }}>{dayLabel(e.starts_at, locale, t)}</div>
                  <EventRow e={{ ...e, club_name: null }} t={t} locale={locale} mine={mine.has(e.id)} />
                </div>
              ))}
            </div>
          )}
        </section>

        {isOrganiser && requests.length > 0 && (
          <section>
            <h2 className="t-section mb-1.5 px-1">{t.club.requests}</h2>
            <div className="group">{requests.map((r) => <ApproveMember key={r.user_id} clubId={club.id} userId={r.user_id} nickname={r.nickname} />)}</div>
          </section>
        )}

        <ShareRow title={club.name} text={`${t.towns[club.town]} · ${membersText(club.members, t)}`} path={`/clubs/${club.id}`} />
        {isMember && !isOrganiser && <div className="group"><LeaveButton clubId={club.id} /></div>}
        <ReportButton type="club" id={club.id} />
      </div>
    </>
  );
}
