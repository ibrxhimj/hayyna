"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Sheet from "./Sheet";
import { useSession } from "./Session";
import { setTown } from "@/app/actions";
import { PILOT_TOWNS, TOWNS, type Town } from "@/lib/types";
import { CheckIcon, ChevronDownIcon, PinIcon } from "./icons";

export default function TownPicker({ town }: { town: Town }) {
  const { t } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [, start] = useTransition();

  const choose = (x: Town) => {
    setOpen(false);
    start(async () => { await setTown(x); router.refresh(); });
  };
  const others = TOWNS.filter((x) => !PILOT_TOWNS.includes(x));

  const list = (towns: Town[]) => (
    <div className="group mb-5">
      {towns.map((x) => (
        <button key={x} type="button" onClick={() => choose(x)} className="row w-full text-start">
          <span className="t-body flex-1">{t.towns[x]}</span>
          {x === town && <CheckIcon className="text-[19px]" strokeWidth={2.6} />}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className="press t-sub mt-2 inline-flex items-center gap-1.5 rounded-full py-1.5 ps-2.5 pe-3 font-semibold"
        style={{ background: "var(--tint-soft)", color: "var(--tint)" }}>
        <PinIcon className="text-[16px]" strokeWidth={2.3} />
        {t.towns[town]}
        <ChevronDownIcon className="text-[15px]" strokeWidth={2.6} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t.townPicker.title}>
        <div className="t-section mb-1.5 px-1">{t.townPicker.pilot}</div>
        {list(PILOT_TOWNS)}
        <div className="t-section mb-1.5 px-1">{t.townPicker.more}</div>
        <p className="t-foot mb-2 px-1" style={{ color: "var(--label-2)" }}>{t.townPicker.soon}</p>
        {list(others)}
      </Sheet>
    </>
  );
}
