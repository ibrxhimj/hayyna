import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { ReportButton, RsvpButton, ShareRow } from "@/components/actions-ui";
import { eventTitle, goingText, venueName } from "@/components/cards";
import { CalendarIcon, CategoryTile, ChevronIcon, PeopleIcon, PinIcon } from "@/components/icons";
import { getEvent, getMyRsvps, getViewer } from "@/lib/data";
import { getI18n } from "@/lib/prefs";
import { dateRange, dayLabel, fullWhen, timeLabel } from "@/lib/format";

export const dynamic = "force-dynamic";
type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const e = await getEvent(id);
  if (!e) return {};
  const { t, locale } = await getI18n();
  const title = `${eventTitle(e, locale)} · ${t.towns[e.town]}`;
  const when = e.source === "official"
    ? dateRange(e.starts_at, e.ends_at, locale)
    : `${dayLabel(e.starts_at, locale, t)} · ${timeLabel(e.starts_at, locale)}`;
  const description = e.source === "official" ? when : `${when} · ${goingText(e.going, t)} · Tap to RSVP`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary", title, description } };
}

export default async function EventPage({ params }: Params) {
  const { id } = await params;
  const [e, viewer, { t, locale }] = await Promise.all([getEvent(id), getViewer(), getI18n()]);
  if (!e) notFound();
  const mine = await getMyRsvps(viewer.userId, [e.id]);
  const title = eventTitle(e, locale);
  const where = venueName(e.venue, locale) ?? e.place_text;
  const ended = new Date(e.ends_at ?? e.starts_at).getTime() < Date.now() - 3 * 3600000;
  const official = e.source === "official";
  const mapsUrl = e.venue?.map_url
    ?? (where ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${e.venue?.name_en ?? where}, ${t.towns[e.town]}, UAE`)}` : null);

  return (
    <>
      <PageHeader title={title} back="/" subtitle={t.towns[e.town]} />
      <div className="mx-auto max-w-xl space-y-5 px-4">
        {e.status === "pending" && (
          <p className="t-sub rounded-[14px] px-4 py-3" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>{t.event.pendingReview}</p>
        )}

        <div className="group">
          <div className="row has-icon">
            <span className="text-[22px]" style={{ color: "var(--tint)" }}><CalendarIcon /></span>
            <div className="flex-1">
              <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.event.when}</div>
              <div className="t-body">{official ? dateRange(e.starts_at, e.ends_at, locale) : fullWhen(e.starts_at, locale)}</div>
            </div>
          </div>
          {where && (
            <a href={mapsUrl ?? undefined} target="_blank" rel="noopener noreferrer" className="row has-icon">
              <span className="text-[22px]" style={{ color: "var(--tint)" }}><PinIcon /></span>
              <div className="flex-1">
                <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.event.where}</div>
                <div className="t-body">{where}</div>
                {mapsUrl && <div className="t-foot font-medium" style={{ color: "var(--tint)" }}>{t.event.map}</div>}
              </div>
            </a>
          )}
          {e.club_id && e.club_name ? (
            <Link href={`/clubs/${e.club_id}`} className="row has-icon">
              <CategoryTile c={e.category} size={24} />
              <div className="flex-1">
                <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.event.by}</div>
                <div className="t-body"><bdi>{e.club_name}</bdi></div>
              </div>
              <span style={{ color: "var(--label-3)" }}><ChevronIcon className="text-[16px] rtl:rotate-180" strokeWidth={2.4} /></span>
            </Link>
          ) : (
            <div className="row has-icon">
              <span className="text-[22px]" style={{ color: "var(--tint)" }}><PeopleIcon /></span>
              <div className="flex-1">
                <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.event.by}</div>
                <div className="t-body">{official ? t.week.official : t.categories[e.category]}</div>
              </div>
            </div>
          )}
        </div>

        {e.details && <div className="group"><p dir="auto" className="t-body whitespace-pre-line px-4 py-3 text-start">{e.details}</p></div>}

        {official ? (
          e.link && <a href={e.link} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-block">{t.event.officialLink}</a>
        ) : ended ? (
          <p className="t-sub text-center" style={{ color: "var(--label-2)" }}>{t.event.past}</p>
        ) : (
          <div className="material-bar edge-top sticky z-20 -mx-4 px-4 py-3"
            style={{ bottom: "calc(var(--tab-h) + env(safe-area-inset-bottom))" }}>
            <RsvpButton eventId={e.id} initialGoing={mine.has(e.id)} initialCount={e.going} disabled={e.status !== "live"} />
          </div>
        )}

        <ShareRow title={title} text={`${official ? dateRange(e.starts_at, e.ends_at, locale) : fullWhen(e.starts_at, locale)}${where ? ` · ${where}` : ""}`} path={`/events/${e.id}`} />
        {!official && !ended && (
          <a href={`/events/${e.id}/ics`} className="btn btn-plain btn-block"><CalendarIcon /> {t.event.addCalendar}</a>
        )}
        {!official && <ReportButton type="event" id={e.id} />}
      </div>
    </>
  );
}
