import type { Locale } from "./i18n";
import type { Dict } from "./i18n";

const TZ = "Asia/Dubai";
const tag = (l: Locale) => (l === "ar" ? "ar-AE-u-nu-latn" : "en-GB");

function dayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function dayLabel(iso: string, locale: Locale, t: Dict, now = new Date()): string {
  const d = new Date(iso);
  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 86400000));
  const k = dayKey(d);
  if (k === today) return t.week.today;
  if (k === tomorrow) return t.week.tomorrow;
  return new Intl.DateTimeFormat(tag(locale), { timeZone: TZ, weekday: "long", day: "numeric", month: "short" }).format(d);
}

export function timeLabel(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(tag(locale), { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(iso));
}

export function dateRange(startIso: string, endIso: string | null, locale: Locale): string {
  const f = new Intl.DateTimeFormat(tag(locale), { timeZone: TZ, day: "numeric", month: "short" });
  const s = f.format(new Date(startIso));
  return endIso ? `${s} – ${f.format(new Date(endIso))}` : s;
}

export function fullWhen(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(tag(locale), {
    timeZone: TZ, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(new Date(iso));
}

export function dayGroupKey(iso: string): string {
  return dayKey(new Date(iso));
}

/** Combine a local date (YYYY-MM-DD) and time (HH:MM) in UAE time into an ISO string. */
export function uaeToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+04:00`).toISOString();
}
