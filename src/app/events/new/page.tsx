import PageHeader from "@/components/PageHeader";
import { NewEventForm } from "@/components/forms";
import { getClub, getVenues } from "@/lib/data";
import { getI18n } from "@/lib/prefs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Post an event" };

export default async function NewEventPage({ searchParams }: { searchParams: Promise<{ club?: string }> }) {
  const { club: clubParam } = await searchParams;
  const { t, town: prefTown } = await getI18n();
  const club = clubParam ? await getClub(clubParam) : null;
  const town = club?.town ?? prefTown;
  const venues = await getVenues(town);
  return (
    <>
      <PageHeader title={club ? t.newEvent.title : t.newEvent.titleStandalone} back={club ? `/clubs/${club.id}` : "/"}
        subtitle={club ? club.name : t.towns[town]} />
      <div className="mx-auto max-w-xl px-4"><NewEventForm town={town} venues={venues} clubId={club?.id ?? null} /></div>
    </>
  );
}
