import "server-only";
import { IS_DEMO, supabaseServer } from "./supabase/server";
import { DEMO_CLUBS, DEMO_EVENTS, DEMO_VENUES } from "./demo";
import type { Club, EventItem, Membership, Profile, Town, Venue } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

const HOUR = 3600000;
const EVENT_SELECT = "*, venue:venues(*), club:clubs(name)";

function toEvent(r: any, going = 0): EventItem {
  return {
    id: r.id, town: r.town, title: r.title, title_ar: r.title_ar, details: r.details ?? "", category: r.category,
    starts_at: r.starts_at, ends_at: r.ends_at, venue: r.venue ?? null, place_text: r.place_text,
    club_id: r.club_id, club_name: r.club?.name ?? null, source: r.source, link: r.link, status: r.status, going,
  };
}

async function withCounts(rows: any[]): Promise<EventItem[]> {
  if (!rows.length) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from("event_counts").select("event_id, going").in("event_id", rows.map((r) => r.id));
  const m = new Map((data ?? []).map((c: any) => [c.event_id, c.going]));
  return rows.map((r) => toEvent(r, m.get(r.id) ?? 0));
}

async function clubCounts(ids: string[]): Promise<Map<string, number>> {
  if (!ids.length) return new Map();
  const sb = await supabaseServer();
  const { data } = await sb.from("club_counts").select("club_id, members").in("club_id", ids);
  return new Map((data ?? []).map((c: any) => [c.club_id, c.members]));
}

// ---------------------------------------------------------------- viewer

export async function getViewer(): Promise<{ userId: string | null; email: string | null; profile: Profile | null }> {
  if (IS_DEMO) return { userId: null, email: null, profile: null };
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { userId: null, email: null, profile: null };
  const { data } = await sb.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { userId: user.id, email: user.email ?? null, profile: (data as Profile) ?? null };
}

// ---------------------------------------------------------------- events

export async function getWeek(town: Town): Promise<{ local: EventItem[]; region: EventItem[] }> {
  const now = Date.now();
  const from = new Date(now - 3 * HOUR).toISOString();
  const to = new Date(now + 7 * 24 * HOUR).toISOString();
  const regionTo = new Date(now + 60 * 24 * HOUR).toISOString();
  if (IS_DEMO) {
    const local = DEMO_EVENTS.filter((e) => e.town === town && e.source !== "official" && e.starts_at >= from && e.starts_at <= to)
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    const region = DEMO_EVENTS.filter((e) => e.source === "official" && (e.ends_at ?? e.starts_at) >= new Date(now).toISOString() && e.starts_at <= regionTo);
    return { local, region };
  }
  const sb = await supabaseServer();
  const [l, r] = await Promise.all([
    sb.from("events").select(EVENT_SELECT).eq("town", town).eq("status", "live").neq("source", "official")
      .gte("starts_at", from).lte("starts_at", to).order("starts_at").limit(60),
    sb.from("events").select(EVENT_SELECT).eq("status", "live").eq("source", "official")
      .lte("starts_at", regionTo).or(`ends_at.gte.${new Date(now).toISOString()},starts_at.gte.${new Date(now).toISOString()}`)
      .order("starts_at").limit(6),
  ]);
  return { local: await withCounts(l.data ?? []), region: await withCounts(r.data ?? []) };
}

export async function getEvent(id: string): Promise<EventItem | null> {
  if (IS_DEMO) return DEMO_EVENTS.find((e) => e.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  return (await withCounts([data]))[0];
}

export async function getClubEvents(clubId: string): Promise<EventItem[]> {
  const from = new Date(Date.now() - 3 * HOUR).toISOString();
  if (IS_DEMO) return DEMO_EVENTS.filter((e) => e.club_id === clubId && e.starts_at >= from);
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).eq("club_id", clubId).neq("status", "hidden")
    .gte("starts_at", from).order("starts_at").limit(20);
  return withCounts(data ?? []);
}

export async function getMyRsvps(userId: string | null, eventIds: string[]): Promise<Set<string>> {
  if (IS_DEMO || !userId || !eventIds.length) return new Set();
  const sb = await supabaseServer();
  const { data } = await sb.from("rsvps").select("event_id").eq("user_id", userId).in("event_id", eventIds);
  return new Set((data ?? []).map((r: any) => r.event_id));
}

export async function getMyEvents(userId: string): Promise<EventItem[]> {
  if (IS_DEMO) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from("rsvps").select(`event:events(${EVENT_SELECT})`).eq("user_id", userId);
  const now = new Date(Date.now() - 3 * HOUR).toISOString();
  const rows = (data ?? []).map((r: any) => r.event).filter((e: any) => e && e.starts_at >= now)
    .sort((a: any, b: any) => a.starts_at.localeCompare(b.starts_at));
  return withCounts(rows);
}

// ---------------------------------------------------------------- clubs

export async function getClubs(town: Town): Promise<Club[]> {
  if (IS_DEMO) return DEMO_CLUBS.filter((c) => c.town === town);
  const sb = await supabaseServer();
  const { data } = await sb.from("clubs").select("*").eq("town", town).eq("status", "live").order("created_at").limit(100);
  const counts = await clubCounts((data ?? []).map((c: any) => c.id));
  return (data ?? []).map((c: any) => ({ ...c, members: counts.get(c.id) ?? 0 }))
    .sort((a: Club, b: Club) => b.members - a.members);
}

export async function getClub(id: string): Promise<Club | null> {
  if (IS_DEMO) return DEMO_CLUBS.find((c) => c.id === id) ?? null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("clubs").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  const counts = await clubCounts([id]);
  return { ...(data as Club), members: counts.get(id) ?? 0 };
}

export async function getMembership(clubId: string, userId: string | null): Promise<Membership> {
  if (IS_DEMO || !userId) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("memberships").select("status, role").eq("club_id", clubId).eq("user_id", userId).maybeSingle();
  return (data as Membership) ?? null;
}

export async function getWhatsApp(clubId: string): Promise<string | null> {
  if (IS_DEMO) return null;
  const sb = await supabaseServer();
  const { data } = await sb.from("club_private").select("whatsapp_link").eq("club_id", clubId).maybeSingle();
  return (data as any)?.whatsapp_link ?? null;
}

export async function getJoinRequests(clubId: string): Promise<{ user_id: string; nickname: string | null }[]> {
  if (IS_DEMO) return [];
  const sb = await supabaseServer();
  const { data } = await sb.rpc("club_requests", { cid: clubId });
  return (data as any[]) ?? [];
}

export async function getMyClubs(userId: string): Promise<(Club & { myStatus: string; myRole: string })[]> {
  if (IS_DEMO) return [];
  const sb = await supabaseServer();
  const { data } = await sb.from("memberships").select("status, role, club:clubs(*)").eq("user_id", userId);
  const rows = (data ?? []).filter((r: any) => r.club);
  const counts = await clubCounts(rows.map((r: any) => r.club.id));
  return rows.map((r: any) => ({ ...r.club, members: counts.get(r.club.id) ?? 0, myStatus: r.status, myRole: r.role }));
}

// ---------------------------------------------------------------- venues

export async function getVenues(town: Town): Promise<Venue[]> {
  if (IS_DEMO) return DEMO_VENUES.filter((v) => v.town === town);
  const sb = await supabaseServer();
  const { data } = await sb.from("venues").select("*").eq("town", town).order("is_partner", { ascending: false }).order("name_en");
  return (data as Venue[]) ?? [];
}

// ---------------------------------------------------------------- moderation

export async function getModerationQueue() {
  if (IS_DEMO) return { clubs: [], events: [], reports: [] };
  const sb = await supabaseServer();
  const [c, e, r] = await Promise.all([
    sb.from("clubs").select("*").eq("status", "pending").order("created_at"),
    sb.from("events").select(EVENT_SELECT).eq("status", "pending").order("created_at"),
    sb.from("reports").select("*").eq("status", "open").order("created_at"),
  ]);
  return {
    clubs: (c.data ?? []) as Club[],
    events: (e.data ?? []).map((x: any) => toEvent(x)),
    reports: (r.data ?? []) as { id: string; target_type: string; target_id: string; reason: string; created_at: string }[],
  };
}
