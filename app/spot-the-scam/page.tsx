// The Spot the Scam menu (plan step 3.4): pick a drill. No AI. Only the last details wait for the cookie that says the free drill is finished.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { PLANS_LAUNCH } from "@/lib/plans";
import { canPlayPaid } from "@/lib/spot/access";
import { playedFree } from "@/lib/spot/free-play";
import { allDrills, type Drill } from "@/lib/spot/scenario";
import { CHANNEL_LABEL, DIFFICULTY_LABEL, EMOJI, TEASER } from "@/lib/spot/ui";
import { FootBar, SiteHeader } from "../site";
import Unlock from "./unlock";

export const metadata: Metadata = {
  title: "Spot the Scam: practise with Hookline",
  description: "Chat with a practice scammer on a practice phone, and learn the signs before a scammer finds you.",
};

/** The free drill first, then the rest, in file order. */
function menuOrder(paidOpen: boolean): { open: Drill[]; locked: Drill[] } {
  const drills = [...allDrills().values()];
  const free = drills.filter((d) => d.free);
  const paid = drills.filter((d) => !d.free);
  return paidOpen ? { open: [...free, ...paid], locked: [] } : { open: free, locked: paid };
}

export default function SpotTheScamMenu() {
  // Most visitors haven't played yet, so that page shows while the cookie is read.
  return (
    <>
      <SiteHeader />
      <main className="flex-1 text-indigo-950 bg-linear-to-b from-violet-100 to-white pb-16">
        <Suspense fallback={<Menu played={false} paid={false} />}>
          <MenuForPlayer />
        </Suspense>
      </main>
      <footer><FootBar /></footer>
    </>
  );
}

async function MenuForPlayer() {
  const paid = await canPlayPaid();
  return <Menu paid={paid} played={!paid && playedFree((await cookies()).toString())} />;
}

function Menu({ played, paid }: { played: boolean; paid: boolean }) {
  const menu = menuOrder(paid);
  const [first, ...open] = played ? [] : menu.open;
  const locked = played ? [...menu.open, ...menu.locked] : menu.locked;
  return (
    <>
      <div className="menu-hero">
        <div className="home-wrap grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <h1>Spot the Scam</h1>
            <p className="mt-5 text-2xl font-bold">Go head to head with an AI scammer.</p>
            <p className="mt-2 max-w-lg text-xl">It messages your practice phone and reacts to everything you type. Learn the tricks here, before someone tries them on you.</p>
          </div>
          {first ? <FirstDrill drill={first} free={locked.length > 0} /> : <Unlock title="You've finished your free drill" />}
        </div>
      </div>

      {open.length > 0 && (
        <section aria-labelledby="open-heading" className="home-wrap pt-12">
          <h2 id="open-heading" className="home-h2">Pick a drill</h2>
          <ul className={GRID}>
            {open.map((d) => (
              <li key={d.id}>
                <Link href={`/spot-the-scam/${d.id}`} className={`${CARD} hover:bg-indigo-50 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2`}>
                  <DrillWords drill={d} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {locked.length > 0 && (
        <section aria-labelledby="more-heading" className="home-wrap pt-12">
          <h2 id="more-heading" className="home-h2">{played ? `All ${locked.length} drills` : `${locked.length} more drills`}</h2>
          {!played && <p className="home-lead">These come with the paid plans, which launch on {PLANS_LAUNCH}.</p>}
          <ul className={GRID}>
            {locked.map((d) => (
              <li key={d.id} className={CARD}>
                <DrillWords drill={d} />
                <Padlock />
                <span className="sr-only">{d.free ? "Finished" : "Locked"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

const GRID = "mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3";
const CARD = "flex h-full items-start gap-4 rounded-3xl bg-white p-5 text-indigo-950 shadow-md shadow-indigo-950/10 outline-none";

/** The one to play now, large, with the only yellow button on the page. */
function FirstDrill({ drill, free }: { drill: Drill; free: boolean }) {
  return (
    <section aria-labelledby="first-heading" className="check-card">
      <p className="font-bold text-violet-800">{free ? "Your free drill" : "Start here"}</p>
      <div className="mt-3 flex items-center gap-5">
        <span aria-hidden="true" className="text-6xl leading-none">{EMOJI[drill.id]}</span>
        <h2 id="first-heading" className="text-3xl font-extrabold leading-tight">{drill.title}</h2>
      </div>
      <p className="mt-4 text-xl">{TEASER[drill.id]}</p>
      <p className="mt-1 text-neutral-700">{CHANNEL_LABEL[drill.channel]} · {DIFFICULTY_LABEL[drill.difficulty]}</p>
      <Link href={`/spot-the-scam/${drill.id}`} className="btn-go mt-6 w-full">Play now</Link>
    </section>
  );
}

function DrillWords({ drill }: { drill: Drill }) {
  return (
    <>
      <span aria-hidden="true" className="shrink-0 text-4xl leading-none">{EMOJI[drill.id]}</span>
      <span className="flex-1">
        <span className="block text-xl font-bold leading-snug">{drill.title}</span>
        <span className="mt-1 block">{TEASER[drill.id]}</span>
        <span className="mt-1 block text-neutral-700">{CHANNEL_LABEL[drill.channel]} · {DIFFICULTY_LABEL[drill.difficulty]}</span>
      </span>
    </>
  );
}

function Padlock() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0 text-neutral-600">
      <rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}
