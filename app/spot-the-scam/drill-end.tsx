"use client";
// The ending of a drill and its debrief (plan step 3.5). The server decides everything shown here
// (lib/spot/debrief.ts); this file only lays it out. The full visual redesign comes later (7.7).
//
// Security note: scammer lines, player lines and the coaching note are rendered as React text only.
// The scammer's fake link is plain text here, not even a button. Only our own helplines and the sources of our
// figures (fixed addresses in lib/spot/facts.ts) can be tapped.
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReplayTurn, Sign } from "@/lib/spot/debrief";
import type { DrillResult } from "@/lib/spot/engine";
import { FACTS, type Note } from "@/lib/spot/facts";
import type { Progress } from "@/lib/spot/progress";
import { EMOJI, markQuotes, scoreText, splitHelplines, streakText } from "@/lib/spot/ui";
import type { PlayerDrill } from "./drill-player";
import Unlock from "./unlock";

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

/** One line each, so the list reads in seconds. Tap one for their words and why it matters. */
function SignRow({ sign }: { sign: Sign }) {
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 outline-none focus-visible:ring-4 focus-visible:ring-blue-400 [&::-webkit-details-marker]:hidden">
          <SignIcon spotted={sign.spotted} />
          <span className="flex-1 font-semibold leading-snug"><span className="sr-only">{sign.spotted ? "You spotted: " : "To look for: "}</span>{sign.label}</span>
          <Chevron />
        </summary>
        <div className="pb-4 pl-11">
          {sign.quote && <p className="mb-2 rounded bg-neutral-100 px-3 py-2 [overflow-wrap:anywhere]">“{sign.quote}”</p>}
          <p>{sign.why}</p>
          {sign.late && <p className="mt-2 text-neutral-700">They only did this in their last message, so we didn&apos;t count it in your score.</p>}
        </div>
      </details>
    </li>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0 text-neutral-600 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
  );
}

/** Everything that isn't needed at first glance stays folded. */
function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
        <span className="flex-1">{title}</span>
        <Chevron />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

/** How common this scam is, with who says so right under each fact, and the pattern to look for. */
function HowCommon({ note }: { note: Note }) {
  return (
    <section>
      <h2 className="text-2xl font-bold leading-tight">How common is this scam?</h2>
      {note.facts.map(({ where, text, source }) => (
        <div key={where} className="mt-4">
          <h3 className="font-bold">{where}</h3>
          <p>{text}</p>
          <p className="mt-1 text-base text-neutral-700">
            Source: <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">{source.name}</a>, {source.who}, {source.date}
          </p>
        </div>
      ))}
      <h3 className="mt-4 font-bold">How to spot the next one</h3>
      <p>{note.pattern}</p>
    </section>
  );
}

const bullets = "flex list-disc flex-col gap-3 pl-6";

function Replay({ turns, drill }: { turns: ReplayTurn[]; drill: PlayerDrill }) {
  return (
    <ol className="mt-4 flex flex-col gap-5">
      {turns.map((t, i) => (
        <li key={i} className="flex flex-col gap-3">
          {(t.you !== undefined || t.removed) && (
            <div className="ml-8 rounded-xl bg-blue-50 p-3">
              <p className="font-bold">You{t.to && drill.secondSender ? `, to ${drill.secondSender.name}` : ""}</p>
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
  openDrills: string[];
  drillCount: number;
  /** Missing once the free play is used up. */
  onAgain?: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus();
  }, []);

  const { help, debrief: d } = result;
  const score = d ? scoreText(result.outcome, result.score, d.signs.filter((s) => s.late).length) : null;
  const next = !help && d ? d.nextDrill : null;
  const nextOpen = !!next && openDrills.includes(next.id);
  // What the player caught comes first.
  const signs = [...(d?.signs ?? [])].sort((a, b) => Number(b.spotted) - Number(a.spotted));
  // One line on what happened. After a loss: what the trap would have done for real.
  const story = d?.ifReal ? [result.detail, d.ifReal[0]].filter(Boolean).join(" ") : (result.detail ?? d?.howYouPlayed);
  const more = d?.ifReal ? { title: "What would have happened next", items: d.ifReal.slice(1) } : { title: "What they would have tried next", items: d?.triedNext ?? [] };
  return (
    <div className="flex flex-col gap-8">
      <div className={d ? "grid gap-8 lg:grid-cols-2" : "mx-auto w-full max-w-2xl"}>
      <section className={`rounded-3xl border-4 p-6 ${CARD[result.outcome]}`}>
        {result.outcome === "win" && <p aria-hidden="true" className="spot-pop mb-2 text-6xl leading-none">🎉</p>}
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">{help ? help.title : result.headline}</h1>
        {story && <p className="mt-3">{story}</p>}
        {help && (
          <ul className={`mt-4 ${bullets}`}>
            {help.steps.map((step) => <li key={step}><Advice text={step} /></li>)}
          </ul>
        )}
      </section>

      {d && (
          <section className="spot-hero">
            <h2 className="font-semibold text-amber-200">The lesson</h2>
            <p className="mt-1 text-2xl font-bold leading-tight">{d.remember}</p>
            <p className="mt-3">{d.whyItWorks}</p>
          </section>
      )}
      </div>

      {d && (
        <>
          <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-x-14">
          <div className="flex flex-col gap-8">

          {d.signs.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold leading-tight">The signs</h2>
              {score && <p className="mt-1">{score} Tap {d.signs.length === 1 ? "it" : "one"} to see why it matters.</p>}
              <ul className="mt-2 divide-y-2 divide-neutral-200">{signs.map((s) => <SignRow key={s.id} sign={s} />)}</ul>
            </section>
          )}

          <section>
            <h2 className="text-2xl font-bold leading-tight">{drill.channel === "call" ? "If you get a call like this" : "If you get a message like this"}</h2>
            <ul className={`mt-3 ${bullets}`}>{d.realLife.map((t) => <li key={t}><Advice text={t} /></li>)}</ul>
          </section>

          </div>
          {FACTS[drill.id] && <HowCommon note={FACTS[drill.id]} />}
          </div>

          <div className="divide-y-2 divide-neutral-300 overflow-hidden rounded-2xl bg-white shadow-md shadow-indigo-950/10">
            <Fold title="Has this happened to you? What to do now">
              <ol className="flex list-decimal flex-col gap-3 pl-6">{d.alreadyHappened.map((t) => <li key={t}><Advice text={t} /></li>)}</ol>
            </Fold>
            {more.items.length > 0 && <Fold title={more.title}><ul className={bullets}>{more.items.map((t) => <li key={t}>{t}</li>)}</ul></Fold>}
            {d.replay.length > 0 && <Fold title="Read the chat again"><Replay turns={d.replay} drill={drill} /></Fold>}
          </div>
        </>
      )}

      {/* Someone who needs real help isn't nudged into another game. */}
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
        {next && nextOpen && (
          <>
            <Link href={`/spot-the-scam/${next.id}`} className="btn-go w-full">Next drill: {next.title}</Link>
            <p className="-mt-1 text-center">{next.why}</p>
          </>
        )}
        {next && !nextOpen && (
          <Unlock title={onAgain ? "Want to try the others?" : "That was your free drill"}>
            <div className="mt-3 flex items-center gap-4">
              <span aria-hidden="true" className="text-5xl leading-none">{EMOJI[next.id]}</span>
              <p><strong className="block text-xl">Next up: {next.title}</strong>{next.why}</p>
            </div>
          </Unlock>
        )}
        {!help && onAgain && <button type="button" onClick={onAgain} className={nextOpen ? "btn-secondary w-full" : "btn-primary w-full"}>Play this one again</button>}
        <Link href="/spot-the-scam" className={onAgain || help ? "btn-secondary w-full" : "btn-primary w-full"}>See all drills</Link>
        {progress && (
          <div className="mt-2 text-center">
            <div aria-hidden="true" className="mb-2 flex justify-center gap-1.5">
              {Array.from({ length: drillCount }, (_, i) => <span key={i} className={`h-3 w-6 rounded-full ${i < progress.beaten.length ? "bg-violet-700" : "bg-indigo-200"}`} />)}
            </div>
            <p>{streakText(progress, drillCount)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
