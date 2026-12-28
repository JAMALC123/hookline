"use client";
// The checked message with its warning signs marked, and what each one means (docs/check-page.md).
//
// Security notes (for review):
// - The message is untrusted. Every piece is rendered as React text: no HTML, and no links, so a scammer's
//   link or number can be seen but not tapped.
// - Nothing moves: the person reading this may be panicking.
import { useState } from "react";
import { shorten, type Family, type Marked, type Sign } from "@/lib/highlight";

/** Colour only groups the signs. The number and the words carry the meaning, so nobody has to tell colours apart. */
const LOOK: Record<Family, { mark: string; tag: string; edge: string }> = {
  pressure: { mark: "bg-rose-200 decoration-rose-700", tag: "bg-rose-800", edge: "border-rose-800" },
  money: { mark: "bg-orange-200 decoration-orange-700", tag: "bg-orange-800", edge: "border-orange-800" },
  contact: { mark: "bg-violet-200 decoration-violet-700", tag: "bg-violet-800", edge: "border-violet-800" },
  identity: { mark: "bg-sky-200 decoration-sky-700", tag: "bg-sky-800", edge: "border-sky-800" },
  other: { mark: "bg-stone-200 decoration-stone-600", tag: "bg-stone-700", edge: "border-stone-700" },
};

export default function MarkedMessage({ marked, fromScreenshot }: { marked: Marked; fromScreenshot: boolean }) {
  const [whole, setWhole] = useState(false);
  const short = shorten(marked.pieces);
  const isCut = short.some((p, i) => p !== marked.pieces[i]);
  const pieces = whole ? marked.pieces : short;

  return (
    <section aria-labelledby="flags-heading" className="@container">
      <h2 id="flags-heading" className="text-2xl font-bold">Red flags</h2>
      <div className="mt-4 grid gap-6 @2xl:grid-cols-2 @2xl:items-start">
        <figure className="overflow-hidden rounded-[2rem] border-[10px] border-indigo-950 bg-indigo-950 shadow-xl shadow-indigo-950/20">
          <figcaption className="px-4 pb-2.5 text-center font-semibold text-indigo-100">
            {fromScreenshot ? "What we read from your screenshot" : "The message you checked"}
          </figcaption>
          <div className="rounded-b-[1.4rem] bg-indigo-100 px-3 py-5">
            <p className="rounded-3xl rounded-bl-md bg-white px-4 py-4 text-lg leading-[2.1] whitespace-pre-wrap text-indigo-950 [overflow-wrap:anywhere]">
              {pieces.map((p, i) => (
                <span key={i}>
                  {p.sign ? (
                    <mark className={`rounded box-decoration-clone px-1 py-0.5 text-inherit underline decoration-[3px] underline-offset-[5px] ${LOOK[p.sign.kind.family].mark}`}>{p.text}</mark>
                  ) : (
                    p.text
                  )}
                  {p.ends.map((s) => <Tag key={s.number} sign={s} />)}
                </span>
              ))}
            </p>
            {isCut && (
              <button type="button" className="btn-secondary mt-4 w-full" aria-expanded={whole} onClick={() => setWhole(!whole)}>
                {whole ? "Show the short version" : "Show the whole message"}
              </button>
            )}
          </div>
        </figure>

        <ol className="flex flex-col gap-5">
          {marked.signs.map((s, i) => (
            <Meaning key={i} sign={s} explain={marked.signs.findIndex((o) => o.kind.label === s.kind.label) === i} />
          ))}
        </ol>
      </div>
    </section>
  );
}

/** The small label straight after the marked words. */
function Tag({ sign }: { sign: Sign }) {
  return (
    <span className={`mx-1 inline-block rounded-full px-2.5 py-0.5 align-middle text-[0.85rem] leading-snug font-bold text-white select-none ${LOOK[sign.kind.family].tag}`}>
      {sign.number} {sign.kind.label}
    </span>
  );
}

function Meaning({ sign, explain }: { sign: Sign; explain: boolean }) {
  const look = LOOK[sign.kind.family];
  return (
    <li className={`border-l-[6px] pl-4 ${look.edge}`}>
      <p className="flex items-center gap-2.5 text-xl font-bold">
        {sign.number && <span className={`grid size-8 shrink-0 place-items-center rounded-full text-base text-white ${look.tag}`}>{sign.number}</span>}
        {sign.kind.label}
      </p>
      <p className="mt-1 font-semibold [overflow-wrap:anywhere]">{sign.flag}</p>
      {/* Plain text on purpose: evidence may hold the scammer's link or number. */}
      {(sign.source === "lookup" || !sign.number) && (
        <p className="mt-1 [overflow-wrap:anywhere]">{sign.source === "lookup" ? `What we found: ${sign.evidence}` : `In the message: “${sign.evidence}”`}</p>
      )}
      {explain && sign.kind.why && <p className="mt-1 text-neutral-700">{sign.kind.why}</p>}
    </li>
  );
}
