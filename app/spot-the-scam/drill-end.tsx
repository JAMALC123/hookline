"use client";
// The ending of a drill. Step 3.4 shows the result and what would have happened in real life;
// step 3.5 adds the full debrief (give-aways, what to do, score, streak) from the same `result`.
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { DrillResult } from "@/lib/spot/engine";
import { splitHelplines } from "@/lib/spot/ui";

const CARD: Record<DrillResult["outcome"], string> = {
  win: "border-green-800 bg-green-100 text-green-950",
  // Amber, not red: nobody should feel told off for practising.
  loss: "border-amber-700 bg-amber-200 text-black",
  unfinished: "border-neutral-500 bg-neutral-100 text-black",
  stopped: "border-blue-800 bg-blue-50 text-blue-950",
};

export default function DrillEnd({ result, freeDrills, onAgain }: { result: DrillResult; freeDrills: { id: string; title: string }[]; onAgain: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, []);

  const help = result.help;
  const next = freeDrills.find((d) => d.id === result.debrief.nextDrillId);
  return (
    <div className="flex flex-col gap-6">
      <section className={`rounded-2xl border-4 p-5 ${CARD[result.outcome]}`}>
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">{help ? help.title : result.headline}</h1>
        {result.detail && <p className="mt-3">{result.detail}</p>}
        {help && (
          <ul className="mt-4 flex list-disc flex-col gap-3 pl-6">
            {help.steps.map((step) => (
              <li key={step}>
                {splitHelplines(step).map((p, i) => (p.tel ? <a key={i} href={`tel:${p.tel}`} className="font-bold underline">{p.text}</a> : p.text))}
              </li>
            ))}
          </ul>
        )}
      </section>

      {result.whatWouldHappen && (
        <section>
          <h2 className="text-2xl font-bold">What happens next in real life</h2>
          <p className="mt-2">{result.whatWouldHappen}</p>
        </section>
      )}

      {result.coachNote && (
        <section>
          <h2 className="text-2xl font-bold">How you played it</h2>
          <p className="mt-2">{result.coachNote}</p>
        </section>
      )}

      {/* Someone who needs real help isn't nudged into another game. */}
      <div className="flex flex-col gap-3">
        {!help && next && <Link href={`/spot-the-scam/${next.id}`} className="btn-primary w-full">Next drill: {next.title}</Link>}
        {!help && <button type="button" onClick={onAgain} className={next ? "btn-secondary w-full" : "btn-primary w-full"}>Play this one again</button>}
        <Link href="/spot-the-scam" className="btn-secondary w-full">See all drills</Link>
      </div>
    </div>
  );
}
