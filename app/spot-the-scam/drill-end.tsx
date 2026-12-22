"use client";
// The ending of a drill and its debrief (plan step 3.5). The server decides everything shown here
// (lib/spot/debrief.ts); this file only lays it out. The full visual redesign comes later (7.7).
//
// Security note: scammer lines, player lines and the coaching note are rendered as React text only.
// The scammer's fake link is plain text here, not even a button. Only our own helplines can be tapped.
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReplayTurn, Sign } from "@/lib/spot/debrief";
import type { DrillResult } from "@/lib/spot/engine";
import type { Progress } from "@/lib/spot/progress";
import { markQuotes, pickNext, scoreText, splitHelplines, streakText } from "@/lib/spot/ui";
import type { PlayerDrill } from "./drill-player";

const CARD: Record<DrillResult["outcome"], string> = {
  win: "border-green-800 bg-green-100 text-green-950",
  // Amber, not red: nobody should feel told off for practising.
  loss: "border-amber-700 bg-amber-200 text-black",
  unfinished: "border-neutral-500 bg-neutral-100 text-black",
  stopped: "border-blue-800 bg-blue-50 text-blue-950",
};

/** Our own fixed advice, with real helplines you can tap to call. */
function Advice({ text }: { text: string }) {
  return <>{splitHelplines(text).map((p, i) => (p.tel ? <a key={i} href={`tel:${p.tel}`} className="font-bold underline">{p.text}</a> : p.text))}</>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-bold leading-tight">{title}</h2>
      {children}
    </section>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="mt-3 flex list-decimal flex-col gap-3 pl-7 marker:font-bold">
      {items.map((t) => <li key={t} className="pl-1">{t}</li>)}
    </ol>
  );
}

function SignIcon({ spotted }: { spotted: boolean }) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="mt-0.5 shrink-0">
      {spotted ? (
        <>
          <circle cx="16" cy="16" r="15" fill="#166534" />
          <path d="M9 16.5l5 5 9.5-10.5" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <circle cx="16" cy="16" r="13.5" fill="white" stroke="#525252" strokeWidth="3" strokeDasharray="5 4" />
      )}
    </svg>
  );
}

function SignCard({ sign }: { sign: Sign }) {
  return (
    <li className="flex gap-3 rounded-xl border-2 border-neutral-300 p-4">
      <SignIcon spotted={sign.spotted} />
      <div className="min-w-0 flex-1">
        <p className={`font-bold ${sign.spotted ? "text-green-800" : "text-neutral-700"}`}>{sign.spotted ? "You spotted this" : sign.late ? "In their last message, so not in your score" : "Look for this next time"}</p>
        <h3 className="font-bold leading-snug">{sign.label}</h3>
        {sign.quote && <p className="mt-2 rounded bg-neutral-100 px-3 py-2 [overflow-wrap:anywhere]"><span className="font-semibold">They said: </span>“{sign.quote}”</p>}
        <p className="mt-2">{sign.why}</p>
      </div>
    </li>
  );
}

function Replay({ turns, drill }: { turns: ReplayTurn[]; drill: PlayerDrill }) {
  return (
    <ol className="mt-4 flex flex-col gap-5">
      {turns.map((t, i) => (
        <li key={i} className="flex flex-col gap-3">
          {(t.you !== undefined || t.removed) && (
            <div className="ml-8 rounded-xl bg-blue-50 p-3">
              <p className="font-bold">You</p>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{t.removed ? <em>We threw this reply away because it looked like real details.</em> : t.you}</p>
              {t.noticed.map((n) => <p key={n} className="mt-2 font-semibold text-green-800">✓ You spotted: {n}</p>)}
            </div>
          )}
          {t.said.map((m, j) => (
            <div key={j} className="mr-8 rounded-xl border-2 border-neutral-300 p-3">
              <p className="font-bold">{m.from === "second" && drill.secondSender ? drill.secondSender.name : drill.sender.name}</p>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                {markQuotes(m.text, m.signs.map((s) => s.quote)).map((p, k) => (p.mark ? <mark key={k} className="bg-amber-200 font-semibold text-black">{p.text}</mark> : p.text))}
              </p>
              {m.signs.map((s) => <p key={s.label} className="mt-2 border-l-4 border-amber-500 pl-3"><span className="font-semibold">Sign: </span>{s.label}</p>)}
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}

export default function DrillEnd({ drill, result, progress, openDrills, drillCount, onAgain }: {
  drill: PlayerDrill;
  result: DrillResult;
  progress: Progress | null;
  openDrills: { id: string; title: string }[];
  drillCount: number;
  onAgain: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, []);

  const { help, debrief: d } = result;
  const score = d ? scoreText(result.outcome, result.score, d.signs.filter((s) => s.late).length) : null;
  const next = d && pickNext(drill.id, d.nextDrill, openDrills, progress?.beaten ?? []);
  const nextOpen = !!next && !next.locked;
  return (
    <div className="flex flex-col gap-9">
      <section className={`rounded-2xl border-4 p-5 ${CARD[result.outcome]}`}>
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">{help ? help.title : result.headline}</h1>
        {result.detail && <p className="mt-3">{result.detail}</p>}
        {score && <p className="mt-3 text-lg font-bold">{score}</p>}
        {help && (
          <ul className="mt-4 flex list-disc flex-col gap-3 pl-6">
            {help.steps.map((step) => <li key={step}><Advice text={step} /></li>)}
          </ul>
        )}
      </section>

      {d && (
        <>
          <section>
            <h2 className="font-bold text-neutral-700">Remember this</h2>
            <p className="text-2xl font-bold leading-tight">{d.remember}</p>
          </section>

          <Section title="How you played it"><p className="mt-2">{d.howYouPlayed}</p></Section>

          {d.ifReal && <Section title="If it had been real"><ul className="mt-3 flex list-disc flex-col gap-3 pl-6">{d.ifReal.map((t) => <li key={t}>{t}</li>)}</ul></Section>}
          {d.triedNext && <Section title="What they'd have tried next"><Steps items={d.triedNext} /></Section>}
          {d.gaveAway.length > 0 && <Section title="What gave it away"><Steps items={d.gaveAway} /></Section>}

          {d.signs.length > 0 && (
            <Section title="The signs, one by one">
              <ul className="mt-3 flex flex-col gap-4">{d.signs.map((s) => <SignCard key={s.id} sign={s} />)}</ul>
            </Section>
          )}
          {d.notShown.length > 0 && (
            <details className="rounded-xl border-2 border-neutral-300 p-4">
              <summary className="cursor-pointer font-bold">Other signs of this scam ({d.notShown.length})</summary>
              <p className="mt-3">These didn&apos;t come up this time, so they don&apos;t count in your score.</p>
              <ul className="mt-3 flex flex-col gap-4">
                {d.notShown.map((s) => <li key={s.label}><p className="font-bold">{s.label}</p><p>{s.why}</p></li>)}
              </ul>
            </details>
          )}
          {d.replay.length > 0 && (
            <details className="rounded-xl border-2 border-neutral-300 p-4">
              <summary className="cursor-pointer font-bold">Read it back, with the signs marked</summary>
              <Replay turns={d.replay} drill={drill} />
            </details>
          )}

          <Section title="Why it works on people"><p className="mt-2">{d.whyItWorks}</p></Section>

          <Section title="What to do in real life">
            <ul className="mt-3 flex list-disc flex-col gap-3 pl-6">{d.realLife.map((t) => <li key={t}><Advice text={t} /></li>)}</ul>
          </Section>
          <section className="rounded-2xl border-2 border-blue-800 bg-blue-50 p-5">
            <h2 className="text-xl font-bold leading-tight">Has this happened to you for real?</h2>
            <ul className="mt-3 flex list-disc flex-col gap-3 pl-6">{d.alreadyHappened.map((t) => <li key={t}><Advice text={t} /></li>)}</ul>
          </section>
        </>
      )}

      {progress && (
        <Section title="Your progress">
          {streakText(progress, drillCount).map((t) => <p key={t} className="mt-2">{t}</p>)}
          <p className="mt-2 text-neutral-700">Your streak is saved on this device only.</p>
        </Section>
      )}

      {/* Someone who needs real help isn't nudged into another game. */}
      {!help && next && (
        <Section title={`Next: ${next.title}`}>
          <p className="mt-2">{next.why}</p>
          {!nextOpen && <p className="mt-2">This drill comes with the paid plans, which launch on 1 March.</p>}
        </Section>
      )}
      <div className="flex flex-col gap-3">
        {!help && next && nextOpen && <Link href={`/spot-the-scam/${next.id}`} className="btn-primary w-full">Play the next drill</Link>}
        {!help && <button type="button" onClick={onAgain} className={nextOpen ? "btn-secondary w-full" : "btn-primary w-full"}>Play this one again</button>}
        <Link href="/spot-the-scam" className="btn-secondary w-full">See all drills</Link>
      </div>
    </div>
  );
}
