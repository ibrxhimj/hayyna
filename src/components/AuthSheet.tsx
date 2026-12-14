"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sheet from "./Sheet";
import { useSession } from "./Session";
import { GoogleIcon } from "./icons";
import { IS_DEMO_CLIENT, supabaseBrowser } from "@/lib/supabase/client";

// Embedded browsers where Google refuses OAuth ("disallowed_useragent").
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|LinkedInApp|Twitter/i;

export default function AuthSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useSession();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setInApp(IN_APP.test(navigator.userAgent)); }, []);

  async function google() {
    if (IS_DEMO_CLIENT) return;
    setBusy(true);
    const next = window.location.pathname + window.location.search;
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) { setError(t.auth.errorGeneric); setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (IS_DEMO_CLIENT) return;
    if (password.length < 8) { setError(t.auth.passwordShort); return; }
    setBusy(true); setError(null);
    const sb = supabaseBrowser();
    const { error } = mode === "signin"
      ? await sb.auth.signInWithPassword({ email: email.trim(), password })
      : await sb.auth.signUp({ email: email.trim(), password });
    setBusy(false);
    if (error) { setError(error.message || t.auth.errorGeneric); return; }
    router.refresh(); // the provider picks up the new viewer and continues to the profile step
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  }

  return (
    <Sheet open={open} onClose={onClose} title={t.auth.title}>
      <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.auth.why}</p>

      {inApp && (
        <div className="mb-4 rounded-2xl p-4" style={{ background: "var(--warn-soft)" }}>
          <p className="t-head mb-1" style={{ color: "var(--warn)" }}>{t.auth.inAppTitle}</p>
          <p className="t-sub mb-3">{t.auth.inAppBody}</p>
          <button type="button" className="btn btn-plain btn-small" onClick={copyLink}>
            {copied ? t.auth.copied : t.auth.copyLink}
          </button>
        </div>
      )}

      {!inApp && (
        <button type="button" onClick={google} disabled={busy} className="btn btn-block mb-4"
          style={{ background: "var(--card)", color: "var(--label)", boxShadow: "inset 0 0 0 1px var(--sep)" }}>
          <GoogleIcon /> {t.auth.google}
        </button>
      )}

      <div className="t-foot mb-4 flex items-center gap-3" style={{ color: "var(--label-3)" }}>
        <span className="h-px flex-1" style={{ background: "var(--sep)" }} /> {t.auth.or} <span className="h-px flex-1" style={{ background: "var(--sep)" }} />
      </div>

      <form onSubmit={submit} className="space-y-3">
        <div className="group">
          <label className="row">
            <span className="sr-only">{t.auth.email}</span>
            <input className="field" type="email" required autoComplete="email" inputMode="email"
              placeholder={t.auth.email} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="row">
            <span className="sr-only">{t.auth.password}</span>
            <input className="field" type="password" required minLength={8}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              placeholder={t.auth.password} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        </div>
        {error && <p className="t-foot" style={{ color: "var(--warn)" }} role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {mode === "signin" ? t.auth.signIn : t.auth.createAccount}
        </button>
        <button type="button" className="t-sub w-full py-2 font-medium" style={{ color: "var(--tint)" }}
          onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}>
          {mode === "signin" ? t.auth.noAccount : t.auth.haveAccount}
        </button>
      </form>
    </Sheet>
  );
}
