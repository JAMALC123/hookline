"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ErrorBox } from "../../account/error-box";
import { Tick } from "../shared";
import { useAct } from "../act";

type Props = { knows: boolean; someoneKnows: boolean; alone: boolean; other: string; me: string };
const LAST = 4;

export default function Steps({ knows, someoneKnows, alone, other, me }: Props) {
  const [step, setStep] = useState(0);
  const { act, busy, error } = useAct();
  const heading = useRef<HTMLHeadingElement>(null);
  const go = (n: number) => setStep(n);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
    if (step) window.scrollTo({ top: 0 });
  }, [step]);

  async function done(body: Record<string, unknown>) {
    if (await act(body, true)) window.location.replace("/family");
  }

  const h1 = (text: string) => <h1 ref={heading} tabIndex={-1} className="outline-none">{text}</h1>;
  return (
    <div className="flex flex-col gap-6">
      <p className="font-bold text-violet-800">Safe word, step {step + 1} of {LAST + 1}</p>

      {step === 0 && (
        <>
          {h1("A word that proves it's really you")}
          <p className="text-xl">Scammers can copy someone&apos;s voice from a few seconds of a video online. Then they ring in a panic and ask for money.</p>
          <p className="text-xl font-bold">They can&apos;t copy a word that only your family knows.</p>
        </>
      )}

      {step === 1 && (
        <>
          {h1("Choose it together, out loud")}
          <p className="text-xl">Do it face to face. If you can&apos;t, ring them yourself on the number you already have.</p>
          <ul className="flex flex-col gap-4 text-lg">
            <li className="flex gap-3"><Tick /><span>Pick <strong>two or three ordinary words</strong> that don&apos;t belong together, like “marmalade tractor”. Make up your own, not that one.</span></li>
            <li className="flex gap-3"><Tick /><span>Make it something you&apos;ll all <strong>remember easily</strong>.</span></li>
            <li className="flex gap-3"><Tick off /><span>No pets, birthdays, streets or teams. Those are easy to find online.</span></li>
            <li className="flex gap-3"><Tick off /><span>Not one of your passwords.</span></li>
          </ul>
          <p className="rounded-2xl bg-indigo-50 p-4 text-lg font-semibold">Don&apos;t text it, email it or type it anywhere. We&apos;ll never ask you for it.</p>
        </>
      )}

      {step === 2 && (
        <>
          {h1("What to say")}
          <p className="text-lg">It can feel odd to bring up. Here&apos;s one way, in your own words:</p>
          <div className="flex flex-col gap-3 rounded-3xl bg-indigo-100 p-4 text-lg">
            <Said>“{other === me ? "Hi" : `Hi ${other}`}, have you heard scammers can copy people&apos;s voices now? They ring up sounding like one of us and ask for money.”</Said>
            <Said>“I&apos;d like us to have a secret word. If I ever ring you in trouble, ask me for it.”</Said>
            <Said>“If I can&apos;t say it, hang up and ring me on my normal number. I&apos;ll never be cross that you checked.”</Said>
            <Said>“Shall we pick one now?”</Said>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          {h1("When to use it")}
          <p className="text-lg">Someone who sounds like family rings and wants money, a code or a secret kept:</p>
          <ol className="flex list-decimal flex-col gap-4 pl-7 text-xl marker:font-bold">
            <li className="pl-1"><strong>Ask, “What&apos;s our word?”</strong> Let them say it. Don&apos;t give a hint.</li>
            <li className="pl-1"><strong>No word? Hang up.</strong> Even if they&apos;re crying, or say there&apos;s no time.</li>
            <li className="pl-1"><strong>Ring them yourself</strong>, on the number you already have.</li>
          </ol>
          <p className="text-lg">If they do know the word but something still feels wrong, ring back anyway.</p>
          <p className="rounded-2xl bg-indigo-50 p-4 text-lg font-semibold">Used it on a call, or let it slip? Choose a new one.</p>
        </>
      )}

      {step === LAST && (
        <>
          {h1("Try it once")}
          <p className="text-xl">Ring each other now. One of you pretends to be in trouble. The other asks for the word.</p>
          {alone && <p className="rounded-2xl bg-indigo-50 p-4 text-lg font-semibold">You&apos;re the only one in your house so far. You can still agree a word with anyone. When they join, they can tick it off too.</p>}
          <p className="text-lg">When you know it by heart, press the button. Your family sees that you know it. Each of you does this for yourself.</p>
          {error && <ErrorBox>{error}</ErrorBox>}
          {!knows && <button type="button" className="btn-go w-full" disabled={busy} onClick={() => done({ op: "word", knows: true })}>I know our safe word</button>}
          <Link href="/family/card" className={`${knows ? "btn-go" : "btn-secondary"} w-full`}>Print a card for the fridge</Link>
          {knows && <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => done({ op: "word", knows: false })}>I&apos;ve forgotten it</button>}
          {someoneKnows && (
            <div>
              <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => done({ op: "new_word" })}>We&apos;ve chosen a new word</button>
              <p className="mt-2">This clears everyone&apos;s tick, so you can each say when you know the new one.</p>
            </div>
          )}
        </>
      )}

      <div className="flex flex-col gap-3">
        {step < LAST && <button type="button" className="btn-go w-full" onClick={() => go(step + 1)}>Next</button>}
        {step > 0 && <button type="button" className="btn-secondary w-full" onClick={() => go(step - 1)}>Back a step</button>}
      </div>
    </div>
  );
}

const Said = ({ children }: { children: React.ReactNode }) => <p className="self-start rounded-3xl rounded-bl-md bg-white px-4 py-3">{children}</p>;
