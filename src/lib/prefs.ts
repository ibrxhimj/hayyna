import "server-only";
import { cookies } from "next/headers";
import { isLocale, type Locale, getDict, dirOf } from "./i18n";
import { isTown, type Town } from "./types";

export async function getPrefs(): Promise<{ locale: Locale; town: Town; townChosen: boolean }> {
  const c = await cookies();
  const l = c.get("lang")?.value;
  const t = c.get("town")?.value;
  return { locale: isLocale(l) ? l : "en", town: isTown(t) ? t : "madinat_zayed", townChosen: isTown(t) };
}

export async function getI18n() {
  const p = await getPrefs();
  return { ...p, t: getDict(p.locale), dir: dirOf(p.locale) };
}
