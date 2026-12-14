import PageHeader from "@/components/PageHeader";
import TownPicker from "@/components/TownPicker";
import { VenueRow } from "@/components/cards";
import { ShieldIcon } from "@/components/icons";
import { getI18n } from "@/lib/prefs";
import { getVenues } from "@/lib/data";
import { fmt } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PlacesPage() {
  const { t, locale, town } = await getI18n();
  const venues = await getVenues(town);
  return (
    <>
      <PageHeader title={t.places.title}>
        <TownPicker town={town} />
      </PageHeader>
      <div className="mx-auto max-w-xl space-y-4 px-4">
        <div className="flex items-start gap-3 rounded-[14px] px-4 py-3" style={{ background: "var(--tint-soft)" }}>
          <ShieldIcon className="mt-0.5 shrink-0 text-[20px]" />
          <p className="t-sub" style={{ color: "var(--label)" }}>{t.places.rule}</p>
        </div>
        {venues.length === 0 ? (
          <div className="group px-5 py-8 text-center"><p className="t-head">{fmt(t.places.empty, { town: t.towns[town] })}</p></div>
        ) : (
          <section>
            <h2 className="t-section mb-1.5 px-1">{fmt(t.places.subtitle, { town: t.towns[town] })}</h2>
            <div className="group">{venues.map((v) => <VenueRow key={v.id} v={v} t={t} locale={locale} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}
