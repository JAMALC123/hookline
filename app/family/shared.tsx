// Pieces used on more than one of the family hub's pages.
import Link from "next/link";
import { THEY_NEVER_SEE, THEY_SEE } from "@/lib/family";

export function BackToFamily() {
  return (
    <Link href="/family" className="-my-2 inline-flex min-h-12 items-center gap-2 self-start rounded-lg py-2 text-lg font-bold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
      Back to your family
    </Link>
  );
}

export function Tick({ off }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`mt-0.5 h-6 w-6 shrink-0 ${off ? "text-indigo-900" : "text-violet-700"}`} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={off ? "M6 6l12 12M18 6L6 18" : "M5 12.5l5 5L19.5 7"} />
    </svg>
  );
}

/** What a family shares, in the same words everywhere: before joining, on the hub and before buying. */
export function WhatTheySee({ level: H = "h3" }: { level?: "h2" | "h3" }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {([["Your family sees", THEY_SEE, false], ["Your family never sees", THEY_NEVER_SEE, true]] as const).map(([title, items, off]) => (
        <div key={title}>
          <H className="text-xl font-bold">{title}</H>
          <ul className="mt-3 flex flex-col gap-3">
            {items.map((t) => <li key={t} className="flex gap-3"><Tick off={off} />{t}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}
