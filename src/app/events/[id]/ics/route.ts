import { getEvent } from "@/lib/data";

// "Add to calendar": a one-event .ics file. Opens in Apple Calendar, Google Calendar and Outlook.
const stamp = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(id);
  if (!e) return new Response("Not found", { status: 404 });
  const start = new Date(e.starts_at);
  const end = e.ends_at ? new Date(e.ends_at) : new Date(start.getTime() + 2 * 3600000);
  const url = new URL(`/events/${e.id}`, request.url).toString();
  const where = e.venue?.name_en ?? e.place_text ?? "";
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hayyna//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${e.id}@hayyna`, `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(start.toISOString())}`, `DTEND:${stamp(end.toISOString())}`,
    `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(where)}`, `DESCRIPTION:${esc(`${e.details}\n${url}`.trim())}`, `URL:${url}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="hayyna-${e.id}.ics"` },
  });
}
