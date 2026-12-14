import en, { type Dict } from "./en";
import ar from "./ar";

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
// To add a language: create xx.ts typed as Dict, add it here and to LOCALES. RTL languages go in RTL.
const DICTS: Record<Locale, Dict> = { en, ar };
const RTL: Locale[] = ["ar"];

export function isLocale(x: unknown): x is Locale {
  return typeof x === "string" && (LOCALES as readonly string[]).includes(x);
}
export function getDict(locale: Locale): Dict {
  return DICTS[locale] ?? en;
}
export function dirOf(locale: Locale): "rtl" | "ltr" {
  return RTL.includes(locale) ? "rtl" : "ltr";
}
/** Replace {name} placeholders. */
export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));
}
export type { Dict };
