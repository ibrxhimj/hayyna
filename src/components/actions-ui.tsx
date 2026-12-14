"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSession } from "./Session";
import Sheet from "./Sheet";
import { approveMember, joinClub, leaveClub, moderate, report, setLanguage, signOut, toggleRsvp } from "@/app/actions";
import { fmt, LOCALES, type Locale } from "@/lib/i18n";
import { CheckIcon, FlagIcon, ShareIcon, WhatsAppIcon } from "./icons";

const buzz = () => { try { navigator.vibrate?.(8); } catch {} };

/** RSVP: optimistic, and the visual change, count and haptic land on the same frame. */
export function RsvpButton({ eventId, initialGoing, initialCount, disabled }: {
  eventId: string; initialGoing: boolean; initialCount: number; disabled?: boolean;
}) {
  const { t, gate, toast } = useSession();
  const [going, setGoing] = useState(initialGoing);
  const [count, setCount] = useState(initialCount);
  const [pending, start] = useTransition();
  const reduced = useReducedMotion();

  const press = () => gate(() => {
    const next = !going;
    setGoing(next); setCount((c) => c + (next ? 1 : -1)); buzz();
    start(async () => {
      const r = await toggleRsvp(eventId, next);
      if (!r.ok) { setGoing(!next); setCount((c) => c + (next ? -1 : 1)); toast(t.common.error); }
    });
  });

  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={press} disabled={disabled || pending}
        className={`btn flex-1 ${going ? "btn-tinted" : "btn-primary"}`} aria-pressed={going}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={String(going)} className="inline-flex items-center gap-1.5"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ type: "spring", bounce: 0, visualDuration: 0.22 }}>
            {going ? (<><CheckIcon strokeWidth={2.8} /> {t.event.youreGoing}</>) : t.event.rsvp}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="t-sub tabular min-w-[4.5rem] text-center font-semibold" style={{ color: "var(--label-2)" }} aria-live="polite">
        {count === 1 ? t.event.going1 : fmt(t.event.going, { n: count })}
      </span>
    </div>
  );
}

export function JoinButton({ clubId, joinMode, initial }: {
  clubId: string; joinMode: "open" | "approve"; initial: "none" | "pending" | "approved";
}) {
  const { t, gate, toast } = useSession();
  const [state, setState] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();

  if (state === "approved") {
    return (
      <span className="btn btn-tinted btn-block" aria-live="polite"><CheckIcon strokeWidth={2.8} /> {t.club.joined}</span>
    );
  }
  if (state === "pending") return <span className="btn btn-plain btn-block" aria-live="polite">{t.club.requested}</span>;
  return (
    <button type="button" className="btn btn-primary btn-block" disabled={pending}
      onClick={() => gate(() => {
        setState(joinMode === "open" ? "approved" : "pending"); buzz();
        start(async () => {
          const r = await joinClub(clubId);
          if (!r.ok) { setState("none"); toast(t.common.error); return; }
          setState(r.data?.status === "approved" ? "approved" : "pending");
          router.refresh();
        });
      })}>
      {joinMode === "open" ? t.club.join : t.club.askToJoin}
    </button>
  );
}

export function LeaveButton({ clubId }: { clubId: string }) {
  const { t, toast } = useSession();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="row w-full justify-center t-body" style={{ color: "var(--warn)" }} disabled={pending}
      onClick={() => start(async () => { const r = await leaveClub(clubId); if (!r.ok) toast(t.common.error); else router.refresh(); })}>
      {t.club.leave}
    </button>
  );
}

export function ApproveMember({ clubId, userId, nickname }: { clubId: string; userId: string; nickname: string | null }) {
  const { t, toast } = useSession();
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="row">
      <span className="t-body flex-1 truncate">{nickname ?? "—"}</span>
      {done ? <CheckIcon className="text-[20px]" strokeWidth={2.6} /> : (
        <button type="button" className="btn btn-tinted btn-small" disabled={pending}
          onClick={() => start(async () => { const r = await approveMember(clubId, userId); if (r.ok) { setDone(true); buzz(); } else toast(t.common.error); })}>
          {t.club.approve}
        </button>
      )}
    </div>
  );
}

/** WhatsApp first (that's where people already talk), native share sheet second. */
export function ShareRow({ title, text, path }: { title: string; text: string; path: string }) {
  const { t, toast } = useSession();
  const url = () => `${window.location.origin}${path}`;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" className="btn btn-plain" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${text}\n${url()}`)}`, "_blank")}>
        <WhatsAppIcon className="text-[19px]" /> {t.share.whatsapp}
      </button>
      <button type="button" className="btn btn-plain" onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ title, text, url: url() });
          else { await navigator.clipboard.writeText(url()); toast(t.share.copied); }
        } catch {}
      }}>
        <ShareIcon className="text-[19px]" /> {t.share.button}
      </button>
    </div>
  );
}

export function ReportButton({ type, id }: { type: "club" | "event"; id: string }) {
  const { t, gate, toast } = useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  return (
    <>
      <button type="button" className="t-foot press mx-auto flex items-center gap-1.5 py-3" style={{ color: "var(--label-2)" }}
        onClick={() => gate(() => setOpen(true))}>
        <FlagIcon className="text-[14px]" /> {t.report.button}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.report.title}>
        <div className="t-section mb-1.5 px-1">{t.report.reason}</div>
        <div className="group mb-4">
          <label className="row"><textarea className="field" rows={4} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        </div>
        <button type="button" className="btn btn-primary btn-block" disabled={reason.trim().length < 3 || pending}
          onClick={() => start(async () => {
            const r = await report(type, id, reason);
            if (r.ok) { setOpen(false); setReason(""); toast(t.report.thanks); } else toast(t.common.error);
          })}>
          {t.report.send}
        </button>
      </Sheet>
    </>
  );
}

export function ModerateButtons({ kind, id }: { kind: "club" | "event" | "report"; id: string }) {
  const { t, toast } = useSession();
  const router = useRouter();
  const [pending, start] = useTransition();
  const act = (status: string) => start(async () => {
    const r = await moderate(kind, id, status);
    if (r.ok) { buzz(); router.refresh(); } else toast(t.common.error);
  });
  if (kind === "report") {
    return <button type="button" className="btn btn-tinted btn-small" disabled={pending} onClick={() => act("resolved")}>{t.admin.resolve}</button>;
  }
  return (
    <div className="flex gap-2">
      <button type="button" className="btn btn-primary btn-small" disabled={pending} onClick={() => act("live")}>{t.admin.approve}</button>
      <button type="button" className="btn btn-plain btn-small" disabled={pending} onClick={() => act("hidden")}>{t.admin.hide}</button>
    </div>
  );
}

const LOCALE_NAMES: Record<Locale, string> = { en: "English", ar: "العربية" };

export function LanguagePicker({ current }: { current: Locale }) {
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <div className="grid gap-1 rounded-[12px] p-1" style={{ background: "var(--fill)", gridTemplateColumns: `repeat(${LOCALES.length}, 1fr)` }} role="radiogroup">
      {LOCALES.map((l) => (
        <button key={l} type="button" role="radio" aria-checked={current === l} lang={l}
          className="press t-sub rounded-[9px] py-2 font-semibold"
          style={current === l ? { background: "var(--tint)", color: "var(--on-tint)", boxShadow: "0 1px 3px rgba(0,0,0,.12)" } : { color: "var(--label-2)" }}
          onClick={() => start(async () => { await setLanguage(l); router.refresh(); })}>
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

export function SignOutButton() {
  const { t } = useSession();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button type="button" className="row w-full justify-center t-body" style={{ color: "var(--warn)" }} disabled={pending}
      onClick={() => start(async () => { await signOut(); router.refresh(); })}>
      {t.you.signOut}
    </button>
  );
}

export function SignInButton() {
  const { t, openAuth, demo, toast } = useSession();
  return (
    <button type="button" className="btn btn-primary btn-block" onClick={() => (demo ? toast(t.demo.blocked) : openAuth())}>
      {t.you.signIn}
    </button>
  );
}

export function EditProfileButton() {
  const { t, openProfile } = useSession();
  return <button type="button" className="row w-full t-body" style={{ color: "var(--tint)" }} onClick={openProfile}>{t.you.editProfile}</button>;
}
