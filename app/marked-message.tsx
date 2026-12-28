"use client";
// The checked message with its warning signs marked, and what each one means (docs/check-page.md).
//
// Security notes (for review):
// - The message is untrusted. Every piece is rendered as React text: no HTML, and no links. Tapping a marked link or
//   phone number only moves the page to our note about it.
import { useState } from "react";
import { shorten, type Colour, type Marked, type Sign } from "@/lib/highlight";
import Handset, { BUBBLE } from "./handset";

/** Each kind of sign has its own colour. The number and the words say the same, so nobody has to rely on colour. */
const LOOK: Record<Colour, { mark: string; tag: string; note: string }> = {
  blue: { mark: "[--tint:var(--color-sky-200)] decoration-sky-700", tag: "bg-sky-800", note: "border-sky-800 focus:bg-sky-100" },
  teal: { mark: "[--tint:var(--color-teal-200)] decoration-teal-700", tag: "bg-teal-800", note: "border-teal-800 focus:bg-teal-100" },
  orange: { mark: "[--tint:var(--color-orange-200)] decoration-orange-700", tag: "bg-orange-700", note: "border-orange-700 focus:bg-orange-100" },
  violet: { mark: "[--tint:var(--color-violet-200)] decoration-violet-700", tag: "bg-violet-800", note: "border-violet-800 focus:bg-violet-100" },
  red: { mark: "[--tint:var(--color-red-200)] decoration-red-700", tag: "bg-red-800", note: "border-red-800 focus:bg-red-100" },
  grey: { mark: "[--tint:var(--color-stone-200)] decoration-stone-700", tag: "bg-stone-700", note: "border-stone-700 focus:bg-stone-100" },
};

const noteId = (s: Sign) => `sign-note-${s.number}`;
const lineId = (s: Sign) => `sign-line-${s.number}`;

/** Moves to a note or back to its line. Focus goes too, which lights it up and tells screen readers where they are. */
function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.focus({ preventScroll: true });
  const { top, bottom } = el.getBoundingClientRect();
  if (top >= 0 && bottom <= window.innerHeight) return; // already in view, as on a laptop: don't move the page
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
}

/** The marks appear one after another, in reading order. All done within two seconds. */
const inTurn = (s: Sign) => ({ animationDelay: `${200 + ((s.number ?? 1) - 1) * 250}ms` });

export default function MarkedMessage({ marked, fromScreenshot }: { marked: Marked; fromScreenshot: boolean }) {
  const [whole, setWhole] = useState(false);
  const short = shorten(marked.pieces);
  const isCut = short.some((p, i) => p !== marked.pieces[i]);
  const pieces = whole ? marked.pieces : short;

  return (
    <section aria-labelledby="flags-heading" className="@container">
      <h2 id="flags-heading" className="text-2xl font-bold">Red flags</h2>
      <p className="mt-1">Tap a highlight to see what it means.</p>
      <div className="mt-4 grid gap-6 @2xl:grid-cols-2 @2xl:items-start">
        <Handset caption={fromScreenshot ? "What we read from your screenshot" : "The message you checked"}>
          <p className={`${BUBBLE} leading-[2.1]`}>
            {pieces.map((p, i) => {
              const { sign } = p;
              return (
                <span key={i}>
                  {sign ? (
                    // The number beside it is the real button, for keyboards and screen readers. This makes the words tappable too.
                    <mark
                      onClick={() => goTo(noteId(sign))}
                      style={inTurn(sign)}
                      className={`sign-mark cursor-pointer rounded box-decoration-clone px-1 py-0.5 text-inherit underline decoration-[3px] underline-offset-[5px] ${LOOK[sign.colour].mark}`}
                    >
                      {p.text}
                    </mark>
                  ) : (
                    p.text
                  )}
                  {p.ends.map((s) => (
                    <button
                      key={s.number}
                      id={lineId(s)}
                      type="button"
                      onClick={() => goTo(noteId(s))}
                      aria-label={`${s.number}: ${s.kind.label}. See what it means`}
                      style={inTurn(s)}
                      className={`sign-number mx-1 inline-grid size-7 cursor-pointer place-items-center rounded-full align-middle text-[0.9rem] leading-none font-bold text-white outline-none select-none focus:ring-4 focus:ring-blue-400 ${LOOK[s.colour].tag}`}
                    >
                      {s.number}
                    </button>
                  ))}
                </span>
              );
            })}
          </p>
          {isCut && (
            <button type="button" className="btn-secondary mt-4 w-full" aria-expanded={whole} onClick={() => setWhole(!whole)}>
              {whole ? "Show the short version" : "Show the whole message"}
            </button>
          )}
        </Handset>

        <ol className="flex flex-col gap-3">
          {marked.signs.map((s, i) => (
            <Meaning key={i} sign={s} explain={marked.signs.findIndex((o) => o.kind.label === s.kind.label) === i} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function Meaning({ sign, explain }: { sign: Sign; explain: boolean }) {
  const look = LOOK[sign.colour];
  return (
    <li {...(sign.number && { id: noteId(sign), tabIndex: -1 })} className={`rounded-r-2xl border-l-[6px] py-2 pr-3 pl-4 outline-none ${look.note}`}>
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
      {sign.number && (
        <button type="button" onClick={() => goTo(lineId(sign))} className="min-h-11 cursor-pointer font-semibold text-blue-900 underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
          Back to the message<span className="sr-only">, sign {sign.number}</span>
        </button>
      )}
    </li>
  );
}
