import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import TownPicker from "@/components/TownPicker";
import { EventRow, RegionRow } from "@/components/cards";
import { PlusIcon } from "@/components/icons";
import { getI18n } from "@/lib/prefs";
import { getMyRsvps, getViewer, getWeek } from "@/lib/data";
import { dayGroupKey, dayLabel } from "@/lib/format";
import { fmt } from "@/lib/i18n";
import type { EventItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ThisWeek() {
  const { t, locale, town, townChosen } = await getI18n();
  const [{ local, region }, viewer] = await Promise.all([getWeek(town), getViewer()]);
  const mine = await getMyRsvps(viewer.userId, local.map((e) => e.id));

  // Group by UAE calendar day.
  const groups = new Map<string, EventItem[]>();
  for (const e of local) {
    const k = dayGroupKey(e.starts_at);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }

  return (
    <>
      <PageHeader
        title={t.week.title}
        trailing={
          <Link href="/events/new" className="press inline-flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background: "var(--tint-soft)", color: "var(--tint)" }} aria-label={t.week.postEvent}>
            <PlusIcon className="text-[18px]" strokeWidth={2.6} />
          </Link>
        }
      >
        <TownPicker town={town} />
        {!townChosen && (
          <p className="t-foot mt-2" style={{ color: "var(--label-2)" }}>{fmt(t.week.townHint, { town: t.towns[town] })}</p>
        )}
      </PageHeader>

      <div className="mx-auto max-w-xl space-y-6 px-4">
        {local.length === 0 ? (
          <div className="group px-5 py-8 text-center">
            <p className="t-head mb-1">{fmt(t.week.empty, { town: t.towns[town] })}</p>
            <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.week.emptyHint}</p>
            <Link href="/clubs/new" className="btn btn-primary">{t.clubs.start}</Link>
          </div>
        ) : (
          [...groups.entries()].map(([k, items]) => (
            <section key={k} aria-label={dayLabel(items[0].starts_at, locale, t)}>
              <h2 className="t-title3 mb-2 px-1">{dayLabel(items[0].starts_at, locale, t)}</h2>
              <div className="group">
                {items.map((e) => <EventRow key={e.id} e={e} t={t} locale={locale} mine={mine.has(e.id)} />)}
              </div>
            </section>
          ))
        )}

        {region.length > 0 && (
          <section aria-label={t.week.acrossRegion}>
            <h2 className="t-section mb-1.5 px-1">{t.week.acrossRegion}</h2>
            <div className="group">
              {region.map((e) => <RegionRow key={e.id} e={e} t={t} locale={locale} />)}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
