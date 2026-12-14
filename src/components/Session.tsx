"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Dict, Locale } from "@/lib/i18n";
import type { Profile } from "@/lib/types";
import AuthSheet from "./AuthSheet";
import OnboardingSheet from "./OnboardingSheet";

type Viewer = { signedIn: boolean; ready: boolean; isModerator: boolean; profile: Profile | null };
type Ctx = {
  t: Dict;
  locale: Locale;
  demo: boolean;
  viewer: Viewer;
  /** Run `fn` only once the person is signed in with a complete profile; otherwise ask for what's missing. */
  gate: (fn: () => void) => void;
  toast: (message: string) => void;
  openAuth: () => void;
  openProfile: () => void;
};

const SessionCtx = createContext<Ctx | null>(null);
export const useSession = () => {
  const c = useContext(SessionCtx);
  if (!c) throw new Error("useSession outside provider");
  return c;
};

export default function SessionProvider({
  t, locale, demo, viewer, children,
}: { t: Dict; locale: Locale; demo: boolean; viewer: Viewer; children: ReactNode }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = useReducedMotion();

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const gate = useCallback((fn: () => void) => {
    if (demo) { toast(t.demo.blocked); return; }
    if (!viewer.signedIn) { pending.current = fn; setAuthOpen(true); return; }
    if (!viewer.ready) { pending.current = fn; setProfileOpen(true); return; }
    fn();
  }, [demo, viewer.signedIn, viewer.ready, toast, t.demo.blocked]);

  // After signing in (the page refreshes with a new viewer): finish the profile, then resume the action.
  useEffect(() => {
    if (viewer.signedIn && !viewer.ready && pending.current) { setAuthOpen(false); setProfileOpen(true); }
    if (viewer.signedIn && viewer.ready && pending.current) {
      const fn = pending.current; pending.current = null; setAuthOpen(false); setProfileOpen(false); fn();
    }
  }, [viewer.signedIn, viewer.ready]);

  return (
    <SessionCtx.Provider value={{
      t, locale, demo, viewer, gate, toast,
      openAuth: () => setAuthOpen(true), openProfile: () => setProfileOpen(true),
    }}>
      {children}
      <AuthSheet open={authOpen} onClose={() => setAuthOpen(false)} />
      <OnboardingSheet open={profileOpen} onClose={() => setProfileOpen(false)} />
      <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),0.75rem)] z-[60] flex justify-center px-4">
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              key={toastMsg}
              role="status"
              className="material-bar t-sub max-w-md rounded-full px-4 py-2.5 text-center font-medium shadow-lg"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.96 }}
              transition={{ type: "spring", bounce: 0, visualDuration: 0.3 }}
            >
              {toastMsg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </SessionCtx.Provider>
  );
}
