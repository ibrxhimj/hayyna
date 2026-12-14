import type { Category } from "@/lib/types";

type P = { className?: string; strokeWidth?: number };
const base = (p: P) => ({
  width: "1em", height: "1em", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: p.strokeWidth ?? 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
  className: p.className, "aria-hidden": true,
});

export const CalendarIcon = (p: P) => (<svg {...base(p)}><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>);
export const PeopleIcon = (p: P) => (<svg {...base(p)}><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19c.6-3.2 2.9-5 5.5-5s4.9 1.8 5.5 5" /><circle cx="17" cy="9.5" r="2.4" /><path d="M16 14.2c2.3.1 4 1.6 4.5 4.3" /></svg>);
export const PinIcon = (p: P) => (<svg {...base(p)}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" /><circle cx="12" cy="10" r="2.4" /></svg>);
export const PersonIcon = (p: P) => (<svg {...base(p)}><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" /></svg>);
export const PlusIcon = (p: P) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>);
export const CheckIcon = (p: P) => (<svg {...base(p)}><path d="m5 12.5 4.2 4.2L19 7" /></svg>);
export const ChevronIcon = (p: P) => (<svg {...base(p)}><path d="m9.5 5.5 6.5 6.5-6.5 6.5" /></svg>);
export const ChevronDownIcon = (p: P) => (<svg {...base(p)}><path d="m6 9.5 6 6 6-6" /></svg>);
export const ShareIcon = (p: P) => (<svg {...base(p)}><path d="M12 3.5v11M8 7l4-3.5L16 7" /><path d="M6.5 11H5.5A1.5 1.5 0 0 0 4 12.5v6A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5h-1" /></svg>);
export const FlagIcon = (p: P) => (<svg {...base(p)}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>);
export const GlobeIcon = (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5s1.1-6.1 3.5-8.5Z" /></svg>);
export const ShieldIcon = (p: P) => (<svg {...base(p)}><path d="M12 3.5 5 6.5v5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9v-5l-7-3Z" /><path d="m9 12 2 2 4-4" /></svg>);
export const LockIcon = (p: P) => (<svg {...base(p)}><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>);
export const ClockIcon = (p: P) => (<svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>);
export const StarIcon = (p: P) => (<svg {...base(p)}><path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6L12 4Z" /></svg>);
export const XIcon = (p: P) => (<svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const WhatsAppIcon = (p: P) => (
  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" className={p.className} aria-hidden>
    <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.2 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.1 11.1 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
  </svg>
);
export const GoogleIcon = ({ className }: { className?: string }) => (
  <svg width="1.1em" height="1.1em" viewBox="0 0 24 24" className={className} aria-hidden>
    <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
  </svg>
);

// Category glyphs and colours: one colour per category, used on rounded tiles.
export const CATEGORY_COLOR: Record<Category, string> = {
  sport: "#ff9500", fitness: "#ff3b30", outdoors: "#34c759", family: "#ff2d55", culture: "#af52de",
  language: "#007aff", games: "#5856d6", food: "#d4a017", volunteering: "#30b0c7", other: "#8e8e93",
};

export function CategoryGlyph({ c, className }: { c: Category; className?: string }) {
  const p = { className, strokeWidth: 2.2 };
  switch (c) {
    case "sport": return (<svg {...base(p)}><circle cx="12" cy="12" r="8" /><path d="M4.5 9.5c3 1 5 3.5 5.5 6.5M19.5 14.5c-3-1-5-3.5-5.5-6.5" /></svg>);
    case "fitness": return (<svg {...base(p)}><path d="M3 12h4l2-4 3 8 2-4h7" /></svg>);
    case "outdoors": return (<svg {...base(p)}><path d="m3 19 6.5-11 4 6.5 2-3L21 19H3Z" /></svg>);
    case "family": return (<svg {...base(p)}><circle cx="8" cy="7.5" r="2.5" /><circle cx="16" cy="9" r="2" /><path d="M4 19c.4-3.4 2-5.5 4-5.5s3.6 2.1 4 5.5M13 19c.3-2.6 1.4-4 3-4s2.7 1.4 3 4" /></svg>);
    case "culture": return <StarIcon {...p} />;
    case "language": return (<svg {...base(p)}><path d="M4 5.5h11a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 15 14.5H9l-4 3v-3H4A1.5 1.5 0 0 1 2.5 13V7A1.5 1.5 0 0 1 4 5.5Z" /><path d="M19 9h1.5A1.5 1.5 0 0 1 22 10.5v5a1.5 1.5 0 0 1-1.5 1.5H20v2.5L17 17h-4" /></svg>);
    case "games": return (<svg {...base(p)}><rect x="4" y="4" width="16" height="16" rx="3.5" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /><circle cx="15" cy="9" r="1" fill="currentColor" /><circle cx="9" cy="15" r="1" fill="currentColor" /></svg>);
    case "food": return (<svg {...base(p)}><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z" /><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v2.5M11 3.5v2.5M14 3.5v2.5" /></svg>);
    case "volunteering": return (<svg {...base(p)}><path d="M12 19.5s-7-4.2-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.3c0 5-7 9.2-7 9.2Z" /></svg>);
    default: return (<svg {...base(p)}><circle cx="6" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="18" cy="12" r="1.3" fill="currentColor" /></svg>);
  }
}

export function CategoryTile({ c, size = 30 }: { c: Category; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center text-white"
      style={{ width: size, height: size, borderRadius: size * 0.26, background: CATEGORY_COLOR[c], fontSize: size * 0.58 }}
    >
      <CategoryGlyph c={c} />
    </span>
  );
}
