import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import TownPicker from "@/components/TownPicker";
import { ClubCard } from "@/components/cards";
import { PlusIcon } from "@/components/icons";
import { getI18n } from "@/lib/prefs";
import { getClubs } from "@/lib/data";
import { fmt } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function ClubsPage() {
  const { t, town } = await getI18n();
  const clubs = await getClubs(town);
  return (
    <>
      <PageHeader title={t.clubs.title}>
        <TownPicker town={town} />
      </PageHeader>
      <div className="mx-auto max-w-xl space-y-5 px-4">
        {clubs.length === 0 ? (
          <div className="group px-5 py-8 text-center">
            <p className="t-head mb-1">{fmt(t.clubs.empty, { town: t.towns[town] })}</p>
            <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.clubs.emptyHint}</p>
          </div>
        ) : (
          <section>
            <h2 className="t-section mb-1.5 px-1">{fmt(t.clubs.subtitle, { town: t.towns[town] })}</h2>
            <div className="group">{clubs.map((c) => <ClubCard key={c.id} c={c} t={t} />)}</div>
          </section>
        )}
        <Link href="/clubs/new" className="btn btn-primary btn-block">
          <PlusIcon strokeWidth={2.6} /> {t.clubs.start}
        </Link>
      </div>
    </>
  );
}
