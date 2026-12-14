import PageHeader from "@/components/PageHeader";
import { NewClubForm } from "@/components/forms";
import { getI18n } from "@/lib/prefs";

export const dynamic = "force-dynamic";
export const metadata = { title: "List or start a club" };

export default async function NewClubPage() {
  const { t, town } = await getI18n();
  return (
    <>
      <PageHeader title={t.newClub.title} back="/clubs" />
      <div className="mx-auto max-w-xl px-4"><NewClubForm defaultTown={town} /></div>
    </>
  );
}
