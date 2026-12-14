import PageHeader from "@/components/PageHeader";
import { getI18n } from "@/lib/prefs";

export const metadata = { title: "Privacy" };

export default async function PrivacyPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.privacy.title} back="/you" />
      <div className="mx-auto max-w-xl px-4">
        <ul className="group">
          {t.privacy.items.map((item, i) => (
            <li key={i} className="row items-start"><span className="t-body">{item}</span></li>
          ))}
        </ul>
      </div>
    </>
  );
}
