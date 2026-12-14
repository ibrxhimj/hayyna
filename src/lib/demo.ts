import type { Club, EventItem, Venue } from "./types";

// DEMO DATA. Used only when no Supabase keys are set, and the app shows a banner saying so.
// Venues and the festival are real public places and events; clubs and meetups are invented samples.
// Never copy demo clubs into the real database: every real club must come from a real organiser.

function inDays(days: number, hour: number, minute = 0): string {
  const d = new Date();
  const uae = new Date(d.getTime() + 4 * 3600000);
  const y = uae.getUTCFullYear(), m = uae.getUTCMonth(), day = uae.getUTCDate();
  return new Date(Date.UTC(y, m, day + days, hour - 4, minute)).toISOString();
}

export const DEMO_VENUES: Venue[] = [
  { id: "v1", town: "madinat_zayed", name_en: "Abu Dhabi Community Centre, Madinat Zayed", name_ar: "مركز أبوظبي المجتمعي، مدينة زايد", kind: "centre", is_partner: false, perk_en: null, perk_ar: null, map_url: null },
  { id: "v2", town: "madinat_zayed", name_en: "Madinat Zayed Cycling Track", name_ar: "مسار مدينة زايد للدراجات الهوائية", kind: "track", is_partner: false, perk_en: null, perk_ar: null, map_url: null },
  { id: "v3", town: "madinat_zayed", name_en: "Madinat Zayed Community Centre", name_ar: "مركز مدينة زايد المجتمعي", kind: "centre", is_partner: false, perk_en: null, perk_ar: null, map_url: null },
  { id: "v4", town: "madinat_zayed", name_en: "Sample partner café", name_ar: "مقهى شريك (مثال)", kind: "cafe", is_partner: true, perk_en: "Free karak for Hayyna meetups", perk_ar: "كرك مجاني للقاءات حيّنا", map_url: null },
  { id: "v5", town: "al_dhannah", name_en: "Ruwais Central Park", name_ar: "حديقة الرويس المركزية", kind: "park", is_partner: false, perk_en: null, perk_ar: null, map_url: null },
  { id: "v6", town: "al_dhannah", name_en: "Al Dhannah Community Harbour", name_ar: "ميناء الظنة المجتمعي", kind: "harbour", is_partner: false, perk_en: null, perk_ar: null, map_url: null },
];

export const DEMO_CLUBS: Club[] = [
  { id: "c1", town: "madinat_zayed", name: "Friday cricket (sample)", category: "sport", description: "Tape-ball cricket every Friday afternoon. All levels welcome, bring water.", languages: ["en", "ur", "hi"], join_mode: "open", existing_group: true, status: "live", members: 38 },
  { id: "c2", town: "madinat_zayed", name: "Evening riders (sample)", category: "outdoors", description: "Easy-pace rides on the cycling track after sunset. Lights required.", languages: ["en", "ar"], join_mode: "open", existing_group: true, status: "live", members: 21 },
  { id: "c3", town: "madinat_zayed", name: "Arabic–English exchange (sample)", category: "language", description: "Half the hour in Arabic, half in English. Beginners very welcome.", languages: ["ar", "en"], join_mode: "approve", existing_group: false, status: "live", members: 12 },
  { id: "c4", town: "al_dhannah", name: "Harbour walkers (sample)", category: "fitness", description: "Morning walks along the harbour, then tea.", languages: ["en", "ml"], join_mode: "open", existing_group: true, status: "live", members: 9 },
];

const v = (id: string) => DEMO_VENUES.find((x) => x.id === id) ?? null;

export const DEMO_EVENTS: EventItem[] = [
  { id: "e1", town: "madinat_zayed", title: "Friday game", title_ar: null, details: "Teams picked on the day.", category: "sport", starts_at: inDays(1, 16), ends_at: null, venue: v("v1"), place_text: null, club_id: "c1", club_name: "Friday cricket (sample)", source: "club", link: null, status: "live", going: 14 },
  { id: "e2", town: "madinat_zayed", title: "Sunset ride, 15 km", title_ar: null, details: "", category: "outdoors", starts_at: inDays(2, 18), ends_at: null, venue: v("v2"), place_text: null, club_id: "c2", club_name: "Evening riders (sample)", source: "club", link: null, status: "live", going: 9 },
  { id: "e3", town: "madinat_zayed", title: "Newcomers' coffee", title_ar: null, details: "New to Madinat Zayed? Come and meet people.", category: "culture", starts_at: inDays(0, 19, 30), ends_at: null, venue: v("v4"), place_text: null, club_id: null, club_name: null, source: "resident", link: null, status: "live", going: 6 },
  { id: "e4", town: "madinat_zayed", title: "Language hour", title_ar: null, details: "", category: "language", starts_at: inDays(3, 19), ends_at: null, venue: v("v3"), place_text: null, club_id: "c3", club_name: "Arabic–English exchange (sample)", source: "club", link: null, status: "live", going: 7 },
  { id: "e5", town: "al_dhannah", title: "Harbour walk", title_ar: null, details: "", category: "fitness", starts_at: inDays(1, 7), ends_at: null, venue: v("v6"), place_text: null, club_id: "c4", club_name: "Harbour walkers (sample)", source: "club", link: null, status: "live", going: 5 },
  { id: "o1", town: "liwa", title: "Liwa International Festival", title_ar: "مهرجان ليوا الدولي", details: "", category: "culture", starts_at: "2026-12-11T12:00:00.000Z", ends_at: "2027-01-02T19:59:00.000Z", venue: null, place_text: "Tal Moreeb, Liwa", club_id: null, club_name: null, source: "official", link: "https://visitabudhabi.ae/en/campaign/liwa-international-festival-2026", status: "live", going: 0 },
];
