// The worst-day plan (plan step 4.3): pick what happened. Free, no account, and it never uses up a check.
import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/worst-day";
import Frame from "../account/frame";
import { CallBank } from "./parts";

export const metadata: Metadata = {
  title: "Been scammed? What to do now",
  description: "Free step-by-step help straight after a scam. Who to call, what to say, and how to ask for your money back.",
};

export default function ScammedPage() {
  return (
    <Frame>
      <h1 className="text-3xl font-bold leading-tight">Been scammed? Here&apos;s what to do now</h1>
      <p className="mt-2">It isn&apos;t your fault, and there&apos;s help. If money or bank details are involved, start with your bank.</p>
      <CallBank />

      <h2 className="mt-9 text-2xl font-bold">What happened?</h2>
      <p className="mt-1">Pick the closest one. We&apos;ll take you through it step by step.</p>
      <ul className="mt-4 flex flex-col gap-3">
        {GUIDES.map((g) => (
          <li key={g.id}>
            <Link href={`/scammed/${g.id}`} className="flex items-center gap-3 rounded-xl border-2 border-neutral-400 p-4 outline-none hover:bg-blue-50 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2">
              <span className="flex-1">
                <span className="block text-xl font-bold leading-snug text-blue-900">{g.title}</span>
                <span className="mt-1 block">{g.who}</span>
              </span>
              <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0 text-blue-900">
                <path d="M10 5l9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </Frame>
  );
}
