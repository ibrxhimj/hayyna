import PageHeader from "@/components/PageHeader";
import { getI18n } from "@/lib/prefs";

export const metadata = { title: "Community guidelines" };

export default async function GuidelinesPage() {
  const { t } = await getI18n();
  return (
    <>
      <PageHeader title={t.guidelines.title} back="/you" />
      <div className="mx-auto max-w-xl px-4">
        <ol className="group">
          {t.guidelines.items.map((item, i) => (
            <li key={i} className="row items-start">
              <span className="t-head tabular w-6 shrink-0" style={{ color: "var(--tint)" }}>{i + 1}</span>
              <span className="t-body">{item}</span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
