"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "./Session";
import { createClub, createEvent } from "@/app/actions";
import { CATEGORIES, CLUB_LANGUAGES, PILOT_TOWNS, TOWNS, type Category, type Town, type Venue } from "@/lib/types";
import { CategoryTile, CheckIcon } from "./icons";
import { venueName } from "./cards";

const WA = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/;

function Section({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mb-5">
      <div className="t-section mb-1.5 px-1">{label}</div>
      {children}
      {hint && <p className="t-foot mt-1.5 px-1" style={{ color: "var(--label-2)" }}>{hint}</p>}
    </div>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1 rounded-[12px] p-1" style={{ background: "var(--fill)", gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="radiogroup">
      {options.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className="press t-sub rounded-[9px] py-2 font-semibold"
          style={value === o.v ? { background: "var(--tint)", color: "var(--on-tint)", boxShadow: "0 1px 3px rgba(0,0,0,.12)" } : { color: "var(--label-2)" }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CategoryChips({ value, onChange }: { value: Category; onChange: (c: Category) => void }) {
  const { t } = useSession();
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((c) => (
        <button key={c} type="button" className="chip" aria-pressed={value === c} onClick={() => onChange(c)}>
          <CategoryTile c={c} size={18} /> {t.categories[c]}
        </button>
      ))}
    </div>
  );
}

export function NewClubForm({ defaultTown }: { defaultTown: Town }) {
  const { t, gate, toast } = useSession();
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("sport");
  const [town, setTown] = useState<Town>(defaultTown);
  const [description, setDescription] = useState("");
  const [langs, setLangs] = useState<string[]>([]);
  const [existing, setExisting] = useState(true);
  const [joinMode, setJoinMode] = useState<"open" | "approve">("open");
  const [wa, setWa] = useState("");
  const [sentId, setSentId] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const waBad = wa.trim() !== "" && !WA.test(wa.trim());
  const valid = name.trim().length >= 3 && !waBad;

  if (sentId) {
    return (
      <div className="group px-5 py-8 text-center">
        <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full text-[24px]" style={{ background: "var(--tint)", color: "var(--on-tint)" }}>
          <CheckIcon strokeWidth={3} />
        </span>
        <p className="t-title3 mb-1">{t.newClub.sent}</p>
        <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.newClub.sentBody}</p>
        <Link href={`/clubs/${sentId}`} className="btn btn-tinted">{name}</Link>
      </div>
    );
  }

  const submit = () => gate(() => start(async () => {
    const r = await createClub({ name, category, town, description, languages: langs, join_mode: joinMode, existing_group: existing, whatsapp_link: wa });
    if (r.ok && r.data) { setSentId(r.data.id); router.refresh(); } else toast(t.common.error);
  }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <p className="t-sub mb-5 px-1" style={{ color: "var(--label-2)" }}>{t.newClub.intro}</p>
      <Section label={t.newClub.name}>
        <div className="group"><label className="row"><input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder={t.newClub.namePh} required /></label></div>
      </Section>
      <div className="group mb-5">
        <button type="button" role="switch" aria-checked={existing} onClick={() => setExisting(!existing)} className="row w-full text-start">
          <span className="t-body flex-1">{t.newClub.existing}</span>
          <span className="relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200" style={{ background: existing ? "#34c759" : "var(--fill-2)" }}>
            <span className="absolute top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition-[inset-inline-start] duration-200"
              style={{ insetInlineStart: existing ? 22 : 2 }} />
          </span>
        </button>
      </div>
      <Section label={t.newClub.category}><CategoryChips value={category} onChange={setCategory} /></Section>
      <Section label={t.newClub.town}>
        <div className="flex flex-wrap gap-2">
          {[...PILOT_TOWNS, ...TOWNS.filter((x) => !PILOT_TOWNS.includes(x))].map((x) => (
            <button key={x} type="button" className="chip" aria-pressed={town === x} onClick={() => setTown(x)}>{t.towns[x]}</button>
          ))}
        </div>
      </Section>
      <Section label={t.newClub.description}>
        <div className="group"><label className="row"><textarea className="field" rows={4} maxLength={600} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t.newClub.descriptionPh} /></label></div>
      </Section>
      <Section label={t.newClub.languages}>
        <div className="flex flex-wrap gap-2">
          {CLUB_LANGUAGES.map((l) => (
            <button key={l} type="button" className="chip" aria-pressed={langs.includes(l)}
              onClick={() => setLangs((x) => (x.includes(l) ? x.filter((y) => y !== l) : [...x, l]))}>{t.languages[l]}</button>
          ))}
        </div>
      </Section>
      <Section label={t.newClub.joinMode}>
        <Segmented value={joinMode} onChange={setJoinMode} options={[{ v: "open", label: t.newClub.open }, { v: "approve", label: t.newClub.approve }]} />
      </Section>
      <Section label={t.newClub.whatsapp} hint={t.newClub.whatsappHint}>
        <div className="group" style={waBad ? { boxShadow: "inset 0 0 0 1.5px var(--warn)" } : undefined}>
          <label className="row"><input className="field" dir="ltr" inputMode="url" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="https://chat.whatsapp.com/…" /></label>
        </div>
      </Section>
      <button type="submit" className="btn btn-primary btn-block" disabled={!valid || pending}>{t.newClub.submit}</button>
    </form>
  );
}

export function NewEventForm({ town, venues, clubId }: { town: Town; venues: Venue[]; clubId: string | null }) {
  const { t, locale, gate, toast } = useSession();
  const router = useRouter();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date());
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("sport");
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("17:00");
  const [venueId, setVenueId] = useState("");
  const [details, setDetails] = useState("");
  const [pending, start] = useTransition();
  const valid = title.trim().length >= 3 && !!venueId && !!date && !!time;

  const submit = () => gate(() => start(async () => {
    const r = await createEvent({ title, category, town, date, time, venue_id: venueId, details, club_id: clubId });
    if (r.ok && r.data) router.push(`/events/${r.data.id}`); else toast(t.common.error);
  }));

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <p className="t-sub mb-5 px-1" style={{ color: "var(--label-2)" }}>{t.newEvent.intro}{!clubId && ` ${t.newEvent.reviewNote}`}</p>
      <Section label={t.newEvent.name}>
        <div className="group"><label className="row"><input className="field" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder={t.newEvent.namePh} required /></label></div>
      </Section>
      <div className="mb-5 grid grid-cols-2 gap-3">
        <Section label={t.newEvent.date}>
          <div className="group"><label className="row"><input className="field tabular" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required /></label></div>
        </Section>
        <Section label={t.newEvent.time}>
          <div className="group"><label className="row"><input className="field tabular" type="time" value={time} onChange={(e) => setTime(e.target.value)} required /></label></div>
        </Section>
      </div>
      <Section label={t.newEvent.venue} hint={t.places.rule}>
        <div className="group">
          {venues.length === 0 && <p className="t-sub px-4 py-3" style={{ color: "var(--label-2)" }}>{t.places.empty.replace("{town}", t.towns[town])}</p>}
          {venues.map((v) => (
            <button key={v.id} type="button" role="radio" aria-checked={venueId === v.id} onClick={() => setVenueId(v.id)} className="row w-full text-start">
              <span className="t-body flex-1">{venueName(v, locale)}</span>
              {venueId === v.id && <span style={{ color: "var(--tint)" }}><CheckIcon className="text-[19px]" strokeWidth={2.6} /></span>}
            </button>
          ))}
        </div>
      </Section>
      <Section label={t.newEvent.category}><CategoryChips value={category} onChange={setCategory} /></Section>
      <Section label={t.newEvent.details}>
        <div className="group"><label className="row"><textarea className="field" rows={3} maxLength={600} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={t.newEvent.detailsPh} /></label></div>
      </Section>
      <button type="submit" className="btn btn-primary btn-block" disabled={!valid || pending}>{t.newEvent.submit}</button>
    </form>
  );
}
