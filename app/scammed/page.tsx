// The worst-day plan (plan step 4.3): pick what happened. Free, no account, and it never uses up a check.
import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES } from "@/lib/worst-day";
import { Calm } from "../site";
import { CallBank } from "./parts";

export const metadata: Metadata = {
  title: "Been scammed? What to do now",
  description: "Free step-by-step help straight after a scam. Who to call, what to say, and how to ask for your money back.",
};

export default function ScammedPage() {
  return (
    <Calm
      top={
        <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
      <h1>Been scammed? Here&apos;s what to do now</h1>
      <p className="mt-4 text-xl">It isn&apos;t your fault, and there&apos;s help. If money or bank details are involved, start with your bank.</p>
          </div>
          <CallBank />
        </div>
      }
    >
      <h2 className="mt-10 text-3xl font-bold">What happened?</h2>
      <p className="mt-1">Pick the closest one. We&apos;ll take you through it step by step.</p>
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {GUIDES.map((g) => (
          <li key={g.id}>
            <Link href={`/scammed/${g.id}`} className="flex h-full items-center gap-3 rounded-2xl border-2 border-indigo-300 p-5 outline-none hover:bg-indigo-50 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2">
              <span className="flex-1">
                <span className="block text-xl font-bold leading-snug text-indigo-900">{g.title}</span>
                <span className="mt-1 block">{g.who}</span>
              </span>
              <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0 text-indigo-900">
                <path d="M10 5l9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </Calm>
  );
}
