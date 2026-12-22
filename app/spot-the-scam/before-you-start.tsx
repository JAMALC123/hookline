"use client";
// The page before a drill: sets the scene, says how it works, and for "Hi Mum" asks who is messaging.
import { useEffect, useRef, useState } from "react";
import type { FamilySetup } from "@/lib/spot/scenario";
import { CHANNEL_LABEL } from "@/lib/spot/ui";
import type { PlayerDrill } from "./drill-player";

export default function BeforeYouStart({ drill, family, starting, error, onStart }: {
  drill: PlayerDrill;
  family?: { relation: FamilySetup["relation"]; names: FamilySetup["callMe"][] }[];
  starting: boolean;
  error?: string;
  onStart: (setup?: FamilySetup) => void;
}) {
  const [relation, setRelation] = useState<FamilySetup["relation"] | null>(null);
  const [callMe, setCallMe] = useState<FamilySetup["callMe"] | null>(null);
  const [missing, setMissing] = useState(false);
  const errorBox = useRef<HTMLDivElement>(null);
  const problem = missing ? "Pick who is messaging and what they call you first." : error;

  useEffect(() => {
    if (problem) errorBox.current?.focus();
  }, [problem]);

  const names = family?.find((f) => f.relation === relation)?.names ?? [];

  function pickRelation(r: FamilySetup["relation"]) {
    setRelation(r);
    // "Mum" doesn't fit a grandson: clear it, and let the player pick again.
    if (callMe && !family?.find((f) => f.relation === r)?.names.includes(callMe)) setCallMe(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (starting) return;
    if (!family) return onStart();
    if (!relation || !callMe) return setMissing(true);
    setMissing(false);
    onStart({ relation, callMe });
  }

  const call = drill.channel === "call";
  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div>
        <p className="font-semibold text-neutral-700">Spot the Scam · {CHANNEL_LABEL[drill.channel]}</p>
        <h1 className="text-3xl font-bold leading-tight">{drill.title}</h1>
        <p className="mt-3">{call ? "Your practice phone is about to ring." : "A message is about to arrive on your practice phone."} An AI plays the scammer. Hookline doesn&apos;t save the chat.</p>
        {drill.intro && <p className="mt-3 rounded-xl bg-blue-50 p-4 font-semibold">{drill.intro}</p>}
      </div>

      {problem && (
        <div ref={errorBox} tabIndex={-1} role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950 outline-none">
          {problem}
        </div>
      )}

      {family && (
        <>
          <Choice name="relation" legend="Who should the message pretend to be from?" options={family.map((f) => f.relation)} label={(r) => `My ${r}`} value={relation} onPick={pickRelation} />
          {relation && <Choice name="callMe" legend={`What does your ${relation} call you?`} options={names} label={(n) => n} value={callMe} onPick={setCallMe} />}
        </>
      )}

      <div>
        <h2 className="text-xl font-bold">How to play</h2>
        <ul className="mt-2 flex list-disc flex-col gap-2 pl-6">
          <li>{call ? "Type what you'd say." : "Reply the way you really would."} You can also say what you&apos;d do, like &ldquo;I&apos;d ring my bank&rdquo;.</li>
          <li>Only press a link or button if you would in real life.</li>
          <li>{call ? "You can hang up at any time." : "You can block the number at any time."}</li>
          <li><strong>Never type real card numbers, passwords or codes.</strong> Nobody needs them here.</li>
        </ul>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={starting}>
        {starting ? "Getting your phone ready…" : "Start"}
      </button>
      <p className="-mt-3 text-center text-neutral-700">Up to {drill.maxTurns} replies, about {drill.maxMinutes} minutes.</p>
    </form>
  );
}

function Choice<T extends string>({ name, legend, options, label, value, onPick }: {
  name: string;
  legend: string;
  options: T[];
  label: (o: T) => string;
  value: T | null;
  onPick: (o: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-xl font-bold">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {options.map((o) => (
          <label key={o} className="flex min-h-14 cursor-pointer items-center rounded-xl border-2 border-neutral-500 px-5 font-semibold has-checked:border-blue-800 has-checked:bg-blue-800 has-checked:text-white has-focus-visible:ring-4 has-focus-visible:ring-blue-400 has-focus-visible:ring-offset-2">
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onPick(o)} className="sr-only" />
            {label(o)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
