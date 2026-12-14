"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useSession } from "./Session";
import { CalendarIcon, PeopleIcon, PersonIcon, PinIcon } from "./icons";

const TABS = [
  { href: "/", key: "week", Icon: CalendarIcon, match: (p: string) => p === "/" || p.startsWith("/events") },
  { href: "/clubs", key: "clubs", Icon: PeopleIcon, match: (p: string) => p.startsWith("/clubs") },
  { href: "/places", key: "places", Icon: PinIcon, match: (p: string) => p.startsWith("/places") },
  { href: "/you", key: "you", Icon: PersonIcon, match: (p: string) => p.startsWith("/you") || p.startsWith("/admin") },
] as const;

/** Translucent tab bar: content scrolls underneath the material. */
export default function TabBar() {
  const { t } = useSession();
  const path = usePathname();
  const reduced = useReducedMotion();
  return (
    <nav className="material-bar edge-top pb-safe fixed inset-x-0 bottom-0 z-40" aria-label="Main">
      <ul className="mx-auto grid max-w-xl grid-cols-4" style={{ height: "var(--tab-h)" }}>
        {TABS.map(({ href, key, Icon, match }) => {
          const active = match(path);
          return (
            <li key={href} className="relative">
              <Link href={href} aria-current={active ? "page" : undefined}
                className="press flex h-full flex-col items-center justify-center gap-0.5"
                style={{ color: active ? "var(--tint)" : "var(--label-2)" }}>
                {active && (
                  <motion.span layoutId="tab-pill" className="absolute inset-x-3 top-1.5 h-8 rounded-full"
                    style={{ background: "var(--tint-soft)" }}
                    transition={reduced ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.32 }} />
                )}
                <Icon className="relative text-[23px]" strokeWidth={active ? 2.3 : 1.9} />
                <span className="relative text-[10.5px] font-medium tracking-[0.01em]">{t.tabs[key]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
