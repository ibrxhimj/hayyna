export const TOWNS = ["madinat_zayed", "al_dhannah", "liwa", "ghayathi", "mirfa", "sila", "delma"] as const;
export type Town = (typeof TOWNS)[number];
export const PILOT_TOWNS: Town[] = ["madinat_zayed", "al_dhannah"];

export const CATEGORIES = [
  "sport", "fitness", "outdoors", "family", "culture", "language", "games", "food", "volunteering", "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CLUB_LANGUAGES = ["en", "ar", "hi", "ur", "ml", "bn", "ta", "tl"] as const;
export type ClubLanguage = (typeof CLUB_LANGUAGES)[number];

export type Status = "pending" | "live" | "hidden";

export interface Venue {
  id: string;
  town: Town;
  name_en: string;
  name_ar: string | null;
  kind: string;
  is_partner: boolean;
  perk_en: string | null;
  perk_ar: string | null;
  map_url: string | null;
}

export interface EventItem {
  id: string;
  town: Town;
  title: string;
  title_ar: string | null;
  details: string;
  category: Category;
  starts_at: string;
  ends_at: string | null;
  venue: Venue | null;
  place_text: string | null;
  club_id: string | null;
  club_name: string | null;
  source: "resident" | "club" | "official";
  link: string | null;
  status: Status;
  going: number;
}

export interface Club {
  id: string;
  town: Town;
  name: string;
  category: Category;
  description: string;
  languages: string[];
  join_mode: "open" | "approve";
  existing_group: boolean;
  status: Status;
  members: number;
}

export interface Profile {
  id: string;
  nickname: string | null;
  town: Town | null;
  is_resident: boolean;
  languages: string[];
  is_adult: boolean;
  agreed_rules: boolean;
  is_moderator: boolean;
}

export type Membership = { status: "pending" | "approved"; role: "organiser" | "member" } | null;

export function isTown(t: unknown): t is Town {
  return typeof t === "string" && (TOWNS as readonly string[]).includes(t);
}

export function profileReady(p: Profile | null): boolean {
  return !!p && !!p.nickname && p.is_adult && p.agreed_rules;
}
