"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Sheet from "./Sheet";
import { useSession } from "./Session";
import { saveProfile } from "@/app/actions";
import { CLUB_LANGUAGES, PILOT_TOWNS, TOWNS, type Town } from "@/lib/types";
import { CheckIcon } from "./icons";

export default function OnboardingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, viewer } = useSession();
  const router = useRouter();
  const p = viewer.profile;
  const [nickname, setNickname] = useState(p?.nickname ?? "");
  const [town, setTown] = useState<Town>((p?.town as Town) ?? "madinat_zayed");
  const [resident, setResident] = useState(p?.is_resident ?? true);
  const [langs, setLangs] = useState<string[]>(p?.languages ?? []);
  const [adult, setAdult] = useState(p?.is_adult ?? false);
  const [rules, setRules] = useState(p?.agreed_rules ?? false);
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const valid = nickname.trim().length >= 2 && nickname.trim().length <= 30 && adult && rules;
  const toggleLang = (l: string) => setLangs((x) => (x.includes(l) ? x.filter((y) => y !== l) : [...x, l]));

  function save() {
    if (!valid) return;
    start(async () => {
      const r = await saveProfile({ nickname, town, is_resident: resident, languages: langs, is_adult: adult, agreed_rules: rules });
      if (!r.ok) { setError(true); return; }
      onClose();
      router.refresh(); // provider resumes the action that started this
    });
  }

  const orderedTowns = [...PILOT_TOWNS, ...TOWNS.filter((x) => !PILOT_TOWNS.includes(x))];

  return (
    <Sheet open={open} onClose={onClose} title={t.onboarding.title}>
      <p className="t-sub mb-5" style={{ color: "var(--label-2)" }}>{t.onboarding.body}</p>

      <div className="t-section mb-1.5 px-1">{t.onboarding.nickname}</div>
      <div className="group mb-1">
        <label className="row">
          <input className="field" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={30}
            placeholder={t.onboarding.nickname} autoComplete="nickname" />
        </label>
      </div>
      <p className="t-foot mb-5 px-1" style={{ color: "var(--label-2)" }}>{t.onboarding.nicknameHint}</p>

      <div className="t-section mb-1.5 px-1">{t.onboarding.liveOrVisit}</div>
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-[12px] p-1" style={{ background: "var(--fill)" }} role="radiogroup">
        {[true, false].map((v) => (
          <button key={String(v)} type="button" role="radio" aria-checked={resident === v} onClick={() => setResident(v)}
            className="press t-sub rounded-[9px] py-2 font-semibold"
            style={resident === v ? { background: "var(--tint)", color: "var(--on-tint)", boxShadow: "0 1px 3px rgba(0,0,0,.12)" } : { color: "var(--label-2)" }}>
            {v ? t.onboarding.live : t.onboarding.visit}
          </button>
        ))}
      </div>

      <div className="t-section mb-1.5 px-1">{t.onboarding.town}</div>
      <div className="mb-5 flex flex-wrap gap-2">
        {orderedTowns.map((x) => (
          <button key={x} type="button" className="chip" aria-pressed={town === x} onClick={() => setTown(x)}>{t.towns[x]}</button>
        ))}
      </div>

      <div className="t-section mb-1.5 px-1">{t.onboarding.languages}</div>
      <div className="mb-5 flex flex-wrap gap-2">
        {CLUB_LANGUAGES.map((l) => (
          <button key={l} type="button" className="chip" aria-pressed={langs.includes(l)} onClick={() => toggleLang(l)}>{t.languages[l]}</button>
        ))}
      </div>

      <div className="group mb-5">
        {[
          { v: adult, set: setAdult, label: t.onboarding.adult },
          { v: rules, set: setRules, label: t.onboarding.rules },
        ].map((c, i) => (
          <button key={i} type="button" role="checkbox" aria-checked={c.v} onClick={() => c.set(!c.v)} className="row w-full text-start">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[14px] transition-colors"
              style={c.v ? { background: "var(--tint)", color: "var(--on-tint)" } : { boxShadow: "inset 0 0 0 1.5px var(--label-3)" }}>
              {c.v && <CheckIcon strokeWidth={3} />}
            </span>
            <span className="t-body flex-1">{c.label}</span>
          </button>
        ))}
      </div>
      <p className="t-foot -mt-3 mb-5 px-1">
        <Link href="/guidelines" className="font-medium" style={{ color: "var(--tint)" }} onClick={onClose}>{t.onboarding.readRules}</Link>
      </p>

      {error && <p className="t-foot mb-3" style={{ color: "var(--warn)" }} role="alert">{t.common.error}</p>}
      <button type="button" className="btn btn-primary btn-block" disabled={!valid || pending} onClick={save}>{t.onboarding.save}</button>
    </Sheet>
  );
}
