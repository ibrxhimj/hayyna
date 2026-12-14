"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ChevronIcon } from "./icons";
import { useSession } from "./Session";

/**
 * Large title that scrolls away, replaced by a compact translucent bar.
 * The bar (and its edge fade) appears only once content actually passes underneath it.
 */
export default function PageHeader({
  title, subtitle, back, trailing, children,
}: { title: string; subtitle?: ReactNode; back?: string; trailing?: ReactNode; children?: ReactNode }) {
  const sentinel = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const reduced = useReducedMotion();
  const { t } = useSession();

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { rootMargin: "-44px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
      <div className="sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <motion.div
          className={`absolute inset-0 ${compact ? "material-bar edge-bottom" : ""}`}
          initial={false}
          animate={{ opacity: compact ? 1 : 0 }}
          transition={{ duration: reduced ? 0 : 0.18 }}
        />
        <div className="relative mx-auto flex h-11 max-w-xl items-center justify-between px-4">
          <div className="min-w-[4.5rem]">
            {back && (
              <Link href={back} className="press -ms-1.5 inline-flex items-center gap-0.5 font-normal" style={{ color: "var(--tint)" }}>
                <ChevronIcon className="rotate-180 text-[22px] rtl:rotate-0" strokeWidth={2.4} />
                <span className="t-body">{t.common.back}</span>
              </Link>
            )}
          </div>
          <motion.span
            className="t-head truncate px-2"
            initial={false}
            animate={{ opacity: compact ? 1 : 0, y: compact || reduced ? 0 : 4 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
            aria-hidden={!compact}
          >
            <bdi>{title}</bdi>
          </motion.span>
          <div className="flex min-w-[4.5rem] justify-end">{trailing}</div>
        </div>
      </div>
      <header className="mx-auto max-w-xl px-4 pb-3">
        <h1 className="t-large"><bdi>{title}</bdi></h1>
        {subtitle && <div className="t-sub mt-1" style={{ color: "var(--label-2)" }}>{subtitle}</div>}
        {children}
        <div ref={sentinel} className="h-px" />
      </header>
    </>
  );
}
