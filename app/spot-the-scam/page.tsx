// The Spot the Scam menu (plan step 3.4): pick a drill. No AI. Only the list waits for the cookie that says the free drill is finished.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { PLANS_LAUNCH } from "@/lib/plans";
import { canPlayPaid } from "@/lib/spot/access";
import { playedFree } from "@/lib/spot/free-play";
import { allDrills, type Drill } from "@/lib/spot/scenario";
import { CHANNEL_LABEL, DIFFICULTY_LABEL, EMOJI, TEASER } from "@/lib/spot/ui";
import Shell from "./shell";
import Unlock from "./unlock";

export const metadata: Metadata = {
  title: "Spot the Scam: practise with Hookline",
  description: "Chat with a practice scammer on a practice phone, and learn the signs before a scammer finds you.",
};

/** The free drill first, then the rest, in file order. */
function menuOrder(): { open: Drill[]; locked: Drill[] } {
  const paidOpen = canPlayPaid();
  const drills = [...allDrills().values()];
  const free = drills.filter((d) => d.free);
  const paid = drills.filter((d) => !d.free);
  return paidOpen ? { open: [...free, ...paid], locked: [] } : { open: free, locked: paid };
}

export default function SpotTheScamMenu() {
  return (
    <Shell>
      <div className="spot-hero">
        <h1 className="text-3xl font-bold leading-tight">Spot the Scam</h1>
        <p className="mt-2 text-xl font-semibold text-amber-200">Go head to head with an AI scammer.</p>
        <p className="mt-1">It messages your practice phone and reacts to everything you type. Learn the tricks here, before someone tries them on you.</p>
      </div>

      {/* Most visitors haven't played yet, so that list shows while the cookie is read. */}
      <Suspense fallback={<Drills played={false} />}>
        <DrillsForPlayer />
      </Suspense>
    </Shell>
  );
}

async function DrillsForPlayer() {
  return <Drills played={!canPlayPaid() && playedFree((await cookies()).toString())} />;
}

function Drills({ played }: { played: boolean }) {
  const menu = menuOrder();
  const open = played ? [] : menu.open;
  const locked = played ? [...menu.open, ...menu.locked] : menu.locked;
  return (
    <>
      {played && (
        <div className="mt-8">
          <Unlock title="You've finished your free drill" />
        </div>
      )}

      {open.length > 0 && (
        <>
          <h2 className="mt-8 text-2xl font-bold">{locked.length ? "Your free drill" : "Pick a drill"}</h2>
      <ul className="mt-3 flex flex-col gap-4">
        {open.map((d) => (
          <li key={d.id}>
            <Link
              href={`/spot-the-scam/${d.id}`}
              className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-md shadow-indigo-950/10 outline-none hover:bg-indigo-50 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
            >
              <span aria-hidden="true" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-4xl leading-none">{EMOJI[d.id]}</span>
              <span className="flex-1">
                <span className="block text-xl font-bold text-indigo-900">{d.title}</span>
                <span className="mt-1 block">{TEASER[d.id]}</span>
                <span className="mt-1 block text-neutral-700">
                  {CHANNEL_LABEL[d.channel]} · {DIFFICULTY_LABEL[d.difficulty]}
                </span>
              </span>
              <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0 text-violet-700">
                <path d="M10 5l9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
        </>
      )}

      {locked.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-10">
          <h2 id="more-heading" className="text-2xl font-bold">{played ? `All ${locked.length} drills` : `${locked.length} more drills`}</h2>
          {!played && <p className="mt-1">These come with the paid plans, which launch on {PLANS_LAUNCH}.</p>}
          <ul className="mt-3 divide-y-2 divide-neutral-200 rounded-2xl bg-white shadow-md shadow-indigo-950/10">
            {locked.map((d) => (
              <li key={d.id} className="flex items-center gap-4 p-4">
                <span aria-hidden="true" className="shrink-0 text-3xl leading-none">{EMOJI[d.id]}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{d.title}</span>
                  <span className="block text-neutral-700">{TEASER[d.id]}</span>
                </span>
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 text-neutral-600">
                  <rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
                </svg>
                <span className="sr-only">{d.free ? "Finished" : "Locked"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
