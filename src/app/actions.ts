"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { IS_DEMO, supabaseServer } from "@/lib/supabase/server";
import { isLocale } from "@/lib/i18n";
import { CATEGORIES, CLUB_LANGUAGES, isTown } from "@/lib/types";
import { uaeToIso } from "@/lib/format";

export type ActionResult<T = unknown> = { ok: true; data?: T } | { ok: false; error: "demo" | "auth" | "profile" | "invalid" | "failed" };

const YEAR = 60 * 60 * 24 * 365;
const WA = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/;

async function requireUser() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  return { sb, user };
}

// ---------------------------------------------------------------- preferences (cookies; work in demo too)

export async function setTown(town: string): Promise<void> {
  if (!isTown(town)) return;
  (await cookies()).set("town", town, { maxAge: YEAR, path: "/", sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function setLanguage(lang: string): Promise<void> {
  if (!isLocale(lang)) return;
  (await cookies()).set("lang", lang, { maxAge: YEAR, path: "/", sameSite: "lax" });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- profile

export async function saveProfile(input: {
  nickname: string; town: string; is_resident: boolean; languages: string[]; is_adult: boolean; agreed_rules: boolean;
}): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const nickname = input.nickname.trim();
  if (nickname.length < 2 || nickname.length > 30 || !isTown(input.town) || !input.is_adult || !input.agreed_rules) {
    return { ok: false, error: "invalid" };
  }
  const languages = input.languages.filter((l) => (CLUB_LANGUAGES as readonly string[]).includes(l));
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.from("profiles").update({
    nickname, town: input.town, is_resident: input.is_resident, languages, is_adult: true, agreed_rules: true,
  }).eq("id", user.id);
  if (error) return { ok: false, error: "failed" };
  (await cookies()).set("town", input.town, { maxAge: YEAR, path: "/", sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut(): Promise<void> {
  if (IS_DEMO) return;
  const sb = await supabaseServer();
  await sb.auth.signOut();
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------- RSVP and membership

export async function toggleRsvp(eventId: string, going: boolean): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = going
    ? await sb.from("rsvps").insert({ event_id: eventId, user_id: user.id })
    : await sb.from("rsvps").delete().eq("event_id", eventId).eq("user_id", user.id);
  if (error && error.code !== "23505") return { ok: false, error: error.code === "42501" ? "profile" : "failed" };
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/");
  return { ok: true };
}

export async function joinClub(clubId: string): Promise<ActionResult<{ status: string }>> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.from("memberships").insert({ club_id: clubId, user_id: user.id });
  if (error && error.code !== "23505") return { ok: false, error: error.code === "42501" ? "profile" : "failed" };
  const { data } = await sb.from("memberships").select("status").eq("club_id", clubId).eq("user_id", user.id).maybeSingle();
  revalidatePath(`/clubs/${clubId}`);
  return { ok: true, data: { status: data?.status ?? "pending" } };
}

export async function leaveClub(clubId: string): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.from("memberships").delete().eq("club_id", clubId).eq("user_id", user.id);
  if (error) return { ok: false, error: "failed" };
  revalidatePath(`/clubs/${clubId}`);
  return { ok: true };
}

export async function approveMember(clubId: string, userId: string): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.from("memberships").update({ status: "approved" }).eq("club_id", clubId).eq("user_id", userId);
  if (error) return { ok: false, error: "failed" };
  revalidatePath(`/clubs/${clubId}`);
  return { ok: true };
}

// ---------------------------------------------------------------- create

export async function createClub(input: {
  name: string; category: string; town: string; description: string; languages: string[];
  join_mode: string; existing_group: boolean; whatsapp_link: string;
}): Promise<ActionResult<{ id: string }>> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const name = input.name.trim();
  const description = input.description.trim();
  const wa = input.whatsapp_link.trim();
  if (name.length < 3 || name.length > 60 || description.length > 600 || !isTown(input.town)
      || !(CATEGORIES as readonly string[]).includes(input.category) || !["open", "approve"].includes(input.join_mode)
      || (wa && !WA.test(wa))) {
    return { ok: false, error: "invalid" };
  }
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { data, error } = await sb.from("clubs").insert({
    name, category: input.category, town: input.town, description,
    languages: input.languages.filter((l) => (CLUB_LANGUAGES as readonly string[]).includes(l)),
    join_mode: input.join_mode, existing_group: input.existing_group,
  }).select("id").single();
  if (error || !data) return { ok: false, error: error?.code === "42501" ? "profile" : "failed" };
  if (wa) await sb.from("club_private").insert({ club_id: data.id, whatsapp_link: wa });
  revalidatePath("/you");
  return { ok: true, data: { id: data.id } };
}

export async function createEvent(input: {
  title: string; category: string; town: string; date: string; time: string; venue_id: string;
  details: string; club_id: string | null;
}): Promise<ActionResult<{ id: string }>> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const title = input.title.trim();
  if (title.length < 3 || title.length > 80 || !isTown(input.town) || !input.venue_id
      || !(CATEGORIES as readonly string[]).includes(input.category)
      || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !/^\d{2}:\d{2}$/.test(input.time)) {
    return { ok: false, error: "invalid" };
  }
  const starts_at = uaeToIso(input.date, input.time);
  if (new Date(starts_at).getTime() < Date.now() - 3600000) return { ok: false, error: "invalid" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { data, error } = await sb.from("events").insert({
    title, category: input.category, town: input.town, starts_at, venue_id: input.venue_id,
    details: input.details.trim().slice(0, 600), club_id: input.club_id || null,
  }).select("id").single();
  if (error || !data) return { ok: false, error: error?.code === "42501" ? "profile" : "failed" };
  revalidatePath("/");
  if (input.club_id) revalidatePath(`/clubs/${input.club_id}`);
  return { ok: true, data: { id: data.id } };
}

// ---------------------------------------------------------------- reports and moderation

export async function report(targetType: "club" | "event", targetId: string, reason: string): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const r = reason.trim();
  if (r.length < 3 || r.length > 300) return { ok: false, error: "invalid" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.from("reports").insert({ target_type: targetType, target_id: targetId, reason: r, reporter_id: user.id });
  return error ? { ok: false, error: "failed" } : { ok: true };
}

export async function moderate(kind: "club" | "event" | "report", id: string, status: string): Promise<ActionResult> {
  if (IS_DEMO) return { ok: false, error: "demo" };
  const { sb, user } = await requireUser();
  if (!user) return { ok: false, error: "auth" };
  const { error } = await sb.rpc("moderate", { kind, target: id, new_status: status });
  if (error) return { ok: false, error: "failed" };
  revalidatePath("/admin");
  revalidatePath("/", "layout");
  return { ok: true };
}
