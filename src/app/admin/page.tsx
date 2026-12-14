import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { ModerateButtons } from "@/components/actions-ui";
import { getModerationQueue, getViewer } from "@/lib/data";
import { getI18n } from "@/lib/prefs";
import { fullWhen } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Moderation", robots: { index: false } };

export default async function AdminPage() {
  const [{ t, locale }, viewer] = await Promise.all([getI18n(), getViewer()]);
  if (!viewer.profile?.is_moderator) {
    return (
      <>
        <PageHeader title={t.admin.title} back="/you" />
        <div className="mx-auto max-w-xl px-4"><div className="group px-4 py-6 text-center t-sub">{t.admin.notAllowed}</div></div>
      </>
    );
  }
  const q = await getModerationQueue();
  const empty = <div className="group px-4 py-3"><p className="t-sub" style={{ color: "var(--label-2)" }}>{t.admin.none}</p></div>;

  return (
    <>
      <PageHeader title={t.admin.title} back="/you" />
      <div className="mx-auto max-w-xl space-y-6 px-4">
        <section>
          <h2 className="t-section mb-1.5 px-1">{t.admin.pendingClubs} · {q.clubs.length}</h2>
          {q.clubs.length === 0 ? empty : (
            <div className="group">
              {q.clubs.map((c) => (
                <div key={c.id} className="row flex-col items-stretch gap-2 py-3">
                  <Link href={`/clubs/${c.id}`} className="t-head" style={{ color: "var(--tint)" }}>{c.name}</Link>
                  <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.towns[c.town]} · {t.categories[c.category]}{c.existing_group ? ` · ${t.clubs.existing}` : ""}</div>
                  {c.description && <p className="t-sub">{c.description}</p>}
                  <ModerateButtons kind="club" id={c.id} />
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="t-section mb-1.5 px-1">{t.admin.pendingEvents} · {q.events.length}</h2>
          {q.events.length === 0 ? empty : (
            <div className="group">
              {q.events.map((e) => (
                <div key={e.id} className="row flex-col items-stretch gap-2 py-3">
                  <Link href={`/events/${e.id}`} className="t-head" style={{ color: "var(--tint)" }}>{e.title}</Link>
                  <div className="t-foot" style={{ color: "var(--label-2)" }}>{t.towns[e.town]} · {fullWhen(e.starts_at, locale)} · {e.venue?.name_en ?? e.place_text ?? ""}</div>
                  {e.details && <p className="t-sub">{e.details}</p>}
                  <ModerateButtons kind="event" id={e.id} />
                </div>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="t-section mb-1.5 px-1">{t.admin.reports} · {q.reports.length}</h2>
          {q.reports.length === 0 ? empty : (
            <div className="group">
              {q.reports.map((r) => (
                <div key={r.id} className="row flex-col items-stretch gap-2 py-3">
                  <Link href={`/${r.target_type === "club" ? "clubs" : "events"}/${r.target_id}`} className="t-foot font-semibold" style={{ color: "var(--tint)" }}>
                    {r.target_type} · {r.target_id.slice(0, 8)}
                  </Link>
                  <p className="t-sub">{r.reason}</p>
                  <div className="flex flex-wrap gap-2">
                    <ModerateButtons kind={r.target_type as "club" | "event"} id={r.target_id} />
                    <ModerateButtons kind="report" id={r.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
