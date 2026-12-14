import Link from "next/link";
import type { Club, EventItem, Venue } from "@/lib/types";
import type { Dict, Locale } from "@/lib/i18n";
import { fmt } from "@/lib/i18n";
import { dateRange, timeLabel } from "@/lib/format";
import { CategoryTile, ChevronIcon, PeopleIcon, PinIcon, StarIcon } from "./icons";

export function venueName(v: Venue | null, locale: Locale): string | null {
  if (!v) return null;
  return locale === "ar" && v.name_ar ? v.name_ar : v.name_en;
}
export function eventTitle(e: EventItem, locale: Locale) {
  return locale === "ar" && e.title_ar ? e.title_ar : e.title;
}
export function goingText(n: number, t: Dict) {
  return n === 1 ? t.event.going1 : fmt(t.event.going, { n });
}
export function membersText(n: number, t: Dict) {
  return n === 1 ? t.clubs.member1 : fmt(t.clubs.members, { n });
}

/** One event in a day-grouped list: time, category tile, title, where, how many going. */
export function EventRow({ e, locale, mine }: { e: EventItem; t: Dict; locale: Locale; mine?: boolean }) {
  const where = venueName(e.venue, locale) ?? e.place_text;
  return (
    <Link href={`/events/${e.id}`} className="row has-icon">
      <CategoryTile c={e.category} />
      <div className="min-w-0 flex-1">
        <div className="t-head truncate"><bdi>{eventTitle(e, locale)}</bdi></div>
        <div className="t-foot truncate" style={{ color: "var(--label-2)" }}>
          <span className="tabular font-semibold" style={{ color: "var(--label)" }}>{timeLabel(e.starts_at, locale)}</span>
          {where && <> · <bdi>{where}</bdi></>}
          {e.club_name && <> · <bdi>{e.club_name}</bdi></>}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {e.going > 0 && (
          <span className="t-foot tabular rounded-full px-2 py-0.5 font-semibold"
            style={mine ? { background: "var(--tint)", color: "var(--on-tint)" } : { background: "var(--fill)", color: "var(--label-2)" }}>
            {e.going}
          </span>
        )}
        <span style={{ color: "var(--label-3)" }}><ChevronIcon className="text-[16px] rtl:rotate-180" strokeWidth={2.4} /></span>
      </div>
    </Link>
  );
}

/** A big regional event (festival): date range and an "Official" badge. */
export function RegionRow({ e, t, locale }: { e: EventItem; t: Dict; locale: Locale }) {
  return (
    <Link href={`/events/${e.id}`} className="row has-icon">
      <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white"
        style={{ background: "linear-gradient(135deg,#d97706,#b45309)" }}>
        <StarIcon className="text-[17px]" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="t-head line-clamp-2"><bdi>{eventTitle(e, locale)}</bdi></div>
        <div className="t-foot truncate" style={{ color: "var(--label-2)" }}>
          {dateRange(e.starts_at, e.ends_at, locale)} · {t.towns[e.town]}
        </div>
      </div>
      <span className="badge" style={{ background: "var(--fill)", color: "var(--label-2)" }}>{t.week.official}</span>
      <span className="shrink-0" style={{ color: "var(--label-3)" }}><ChevronIcon className="text-[16px] rtl:rotate-180" strokeWidth={2.4} /></span>
    </Link>
  );
}

export function ClubCard({ c, t }: { c: Club; t: Dict }) {
  return (
    <Link href={`/clubs/${c.id}`} className="row has-icon">
      <CategoryTile c={c.category} size={44} />
      <div className="min-w-0 flex-1">
        <div className="t-head truncate"><bdi>{c.name}</bdi></div>
        <div className="t-foot flex flex-wrap items-center gap-x-1.5" style={{ color: "var(--label-2)" }}>
          <span className="inline-flex items-center gap-1 tabular"><PeopleIcon className="text-[13px]" /> {membersText(c.members, t)}</span>
          {c.languages.length > 0 && <span>· {c.languages.slice(0, 3).map((l) => t.languages[l as keyof Dict["languages"]] ?? l).join(", ")}</span>}
        </div>
        {c.existing_group && (
          <span className="badge mt-1" style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>{t.clubs.existing}</span>
        )}
      </div>
      <span className="shrink-0" style={{ color: "var(--label-3)" }}><ChevronIcon className="text-[16px] rtl:rotate-180" strokeWidth={2.4} /></span>
    </Link>
  );
}

export function VenueRow({ v, t, locale }: { v: Venue; t: Dict; locale: Locale }) {
  const perk = locale === "ar" ? v.perk_ar ?? v.perk_en : v.perk_en;
  const kind = t.places.kinds[v.kind as keyof Dict["places"]["kinds"]] ?? t.places.kinds.other;
  const maps = v.map_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${v.name_en}, ${t.towns[v.town]}, UAE`)}`;
  return (
    <a href={maps} target="_blank" rel="noopener noreferrer" className="row has-icon">
      <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] text-white"
        style={{ background: v.is_partner ? "var(--tint)" : "#8e8e93" }}>
        <PinIcon className="text-[17px]" strokeWidth={2.2} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="t-head">{venueName(v, locale)}</div>
        <div className="t-foot" style={{ color: "var(--label-2)" }}>{kind}</div>
        {v.is_partner && perk && <div className="t-foot mt-0.5 font-medium" style={{ color: "var(--tint)" }}>{perk}</div>}
      </div>
      {v.is_partner && <span className="badge" style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>{t.places.partner}</span>}
    </a>
  );
}
