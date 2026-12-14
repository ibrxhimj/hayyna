import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { EditProfileButton, LanguagePicker, SignInButton, SignOutButton } from "@/components/actions-ui";
import { ClubCard, EventRow } from "@/components/cards";
import { ChevronIcon, GlobeIcon, LockIcon, ShieldIcon } from "@/components/icons";
import { getMyClubs, getMyEvents, getViewer } from "@/lib/data";
import { getI18n } from "@/lib/prefs";

export const dynamic = "force-dynamic";
export const metadata = { title: "You" };

function LinkRow({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link href={href} className="row has-icon">
      <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[17px] text-white" style={{ background: "#8e8e93" }}>{icon}</span>
      <span className="t-body flex-1">{label}</span>
      <span style={{ color: "var(--label-3)" }}><ChevronIcon className="text-[16px] rtl:rotate-180" strokeWidth={2.4} /></span>
    </Link>
  );
}

export default async function YouPage() {
  const [{ t, locale }, viewer] = await Promise.all([getI18n(), getViewer()]);
  const p = viewer.profile;
  const [clubs, events] = viewer.userId ? await Promise.all([getMyClubs(viewer.userId), getMyEvents(viewer.userId)]) : [[], []];

  return (
    <>
      <PageHeader title={t.you.title} />
      <div className="mx-auto max-w-xl space-y-6 px-4">
        {!viewer.userId ? (
          <div className="group px-5 py-6 text-center">
            <p className="t-title3 mb-1">{t.you.signedOutTitle}</p>
            <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.you.signedOutBody}</p>
            <SignInButton />
          </div>
        ) : (
          <>
            <div className="group">
              <div className="row">
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[20px] font-semibold"
                  style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>
                  {(p?.nickname ?? "?").slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="t-head truncate">{p?.nickname ?? "—"}</div>
                  <div className="t-foot" style={{ color: "var(--label-2)" }}>
                    {p?.town ? t.towns[p.town] : "—"} · {p?.is_resident ? t.you.resident : t.you.visitor}
                  </div>
                </div>
              </div>
              <EditProfileButton />
            </div>

            <section>
              <h2 className="t-section mb-1.5 px-1">{t.you.myEvents}</h2>
              {events.length === 0
                ? <div className="group px-4 py-3"><p className="t-sub" style={{ color: "var(--label-2)" }}>{t.you.nothing}</p></div>
                : <div className="group">{events.map((e) => <EventRow key={e.id} e={e} t={t} locale={locale} mine />)}</div>}
            </section>

            <section>
              <h2 className="t-section mb-1.5 px-1">{t.you.myClubs}</h2>
              {clubs.length === 0
                ? <div className="group px-4 py-3"><p className="t-sub" style={{ color: "var(--label-2)" }}>{t.you.nothing}</p></div>
                : <div className="group">{clubs.map((c) => <ClubCard key={c.id} c={c} t={t} />)}</div>}
            </section>
          </>
        )}

        <section>
          <h2 className="t-section mb-1.5 flex items-center gap-1.5 px-1"><GlobeIcon className="text-[13px]" /> {t.you.language}</h2>
          <LanguagePicker current={locale} />
        </section>

        <div className="group">
          <LinkRow href="/guidelines" icon={<ShieldIcon />} label={t.you.guidelines} />
          <LinkRow href="/privacy" icon={<LockIcon />} label={t.you.privacy} />
          {p?.is_moderator && <LinkRow href="/admin" icon={<ShieldIcon />} label={t.you.moderation} />}
        </div>

        {viewer.userId && <div className="group"><SignOutButton /></div>}
      </div>
    </>
  );
}
