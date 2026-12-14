"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { animate, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from "motion/react";

/**
 * Bottom sheet that behaves like a physical object:
 * - opens with a critically damped spring (no bounce: nothing was thrown);
 * - follows the finger 1:1 when dragged by its grabber, rubber-bands when pulled up past the top;
 * - on release, projects momentum (Apple's deceleration formula) to decide close vs. return,
 *   and hands the finger's velocity to the spring, so there is no seam between drag and animation;
 * - can be grabbed mid-animation (Motion springs start from the current on-screen value);
 * - enters and exits along the same path (from and to the bottom edge);
 * - with reduced motion: a plain cross-fade.
 */

const SPRING_OPEN = { type: "spring" as const, bounce: 0, visualDuration: 0.36 };
const SPRING_RETURN = { type: "spring" as const, bounce: 0.18, visualDuration: 0.3 }; // momentum preceded it

function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

export default function Sheet({
  open, onClose, title, children, labelledBy,
}: { open: boolean; onClose: () => void; title?: string; children: ReactNode; labelledBy?: string }) {
  const [mounted, setMounted] = useState(open);
  const panel = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const height = useRef(800);
  const reduced = useReducedMotion();
  const drag = useDragControls();
  const closing = useRef(false);
  // Scrim follows the sheet: fully dim when up, clear when down.
  const scrimOpacity = useTransform(y, (v) => Math.max(0, 1 - v / Math.max(height.current, 1)));

  useEffect(() => {
    if (open) { closing.current = false; setMounted(true); }
  }, [open]);

  // Enter: start below the screen and spring up from wherever it is.
  useLayoutEffect(() => {
    if (!mounted || !open || !panel.current) return;
    height.current = panel.current.offsetHeight;
    if (reduced) { y.set(0); return; }
    y.set(height.current);
    const a = animate(y, 0, SPRING_OPEN);
    return () => a.stop();
  }, [mounted, open, reduced, y]);

  const dismiss = useCallback((velocity = 0) => {
    if (closing.current) return;
    closing.current = true;
    if (reduced) { setMounted(false); onClose(); return; }
    animate(y, height.current, { ...SPRING_OPEN, velocity }).then(() => { setMounted(false); onClose(); });
  }, [onClose, reduced, y]);

  // External close (parent sets open=false): exit along the same path.
  useEffect(() => {
    if (!open && mounted && !closing.current) dismiss();
  }, [open, mounted, dismiss]);

  useEffect(() => {
    if (!mounted) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") dismiss(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [mounted, dismiss]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50" role="presentation">
      <motion.div
        className="absolute inset-0"
        style={{ background: "var(--scrim)", opacity: reduced ? 1 : scrimOpacity }}
        initial={reduced ? { opacity: 0 } : false}
        animate={reduced ? { opacity: 1 } : undefined}
        onClick={() => dismiss()}
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={labelledBy ? undefined : title}
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] w-full max-w-xl flex-col outline-none"
        style={{
          y, background: "var(--sheet)", borderTopLeftRadius: 22, borderTopRightRadius: 22,
          boxShadow: "var(--shadow-sheet)",
        }}
        initial={reduced ? { opacity: 0 } : false}
        animate={reduced ? { opacity: 1 } : undefined}
        drag={reduced ? false : "y"}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.06, bottom: 1 }}
        dragMomentum={false}
        onDragEnd={(_, info) => {
          const projected = y.get() + project(info.velocity.y);
          if (projected > height.current * 0.4) dismiss(info.velocity.y);
          else animate(y, 0, { ...SPRING_RETURN, velocity: info.velocity.y });
        }}
      >
        {/* Grabber + title: the drag handle region, so inner content can scroll freely. */}
        <div
          className="shrink-0 cursor-grab touch-none select-none px-5 pb-2 pt-2 active:cursor-grabbing"
          onPointerDown={(e) => drag.start(e)}
        >
          <div className="mx-auto mb-2 h-[5px] w-9 rounded-full" style={{ background: "var(--fill-2)" }} />
          {title && (
            <div className="flex items-center justify-between gap-3">
              <h2 className="t-title3">{title}</h2>
              <button
                type="button"
                onClick={() => dismiss()}
                className="press inline-flex h-8 w-8 items-center justify-center rounded-full text-[15px]"
                style={{ background: "var(--fill)", color: "var(--label-2)" }}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
          )}
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-1">
          {children}
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
