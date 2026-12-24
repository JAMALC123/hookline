// The Spot the Scam menu (plan step 3.4): pick a drill. Static page, no AI.
import type { Metadata } from "next";
import Link from "next/link";
import { canPlayPaid } from "@/lib/spot/access";
import { allDrills, type Drill } from "@/lib/spot/scenario";
import { CHANNEL_LABEL, DIFFICULTY_LABEL, EMOJI, TEASER } from "@/lib/spot/ui";
import Shell from "./shell";

export const metadata: Metadata = {
  title: "Spot the Scam: practise with Hookline",
  description: "Chat with a practice scammer on a practice phone, and learn the signs before it happens for real.",
};

/** Free drills first, then the rest, in file order. */
function menuOrder(): { open: Drill[]; locked: Drill[] } {
  const paidOpen = canPlayPaid();
  const drills = [...allDrills().values()];
  const free = drills.filter((d) => d.free);
  const paid = drills.filter((d) => !d.free);
  return paidOpen ? { open: [...free, ...paid], locked: [] } : { open: free, locked: paid };
}

export default function SpotTheScamMenu() {
  const { open, locked } = menuOrder();
  return (
    <Shell>
      <h1 className="text-3xl font-bold leading-tight">Spot the Scam</h1>
      <p className="mt-2">A scammer messages your practice phone. Talk to them and see if you can spot the tricks. It&apos;s all pretend, so it&apos;s fine to get it wrong here.</p>

      <h2 className="mt-8 text-2xl font-bold">{locked.length ? "Play free" : "Pick a drill"}</h2>
      <ul className="mt-3 flex flex-col gap-4">
        {open.map((d) => (
          <li key={d.id}>
            <Link
              href={`/spot-the-scam/${d.id}`}
              className="flex items-center gap-3 rounded-2xl border-2 border-blue-800 p-4 outline-none hover:bg-blue-50 focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2"
            >
              <span aria-hidden="true" className="shrink-0 text-4xl leading-none">{EMOJI[d.id]}</span>
              <span className="flex-1">
                <span className="block text-xl font-bold text-blue-900">{d.title}</span>
                <span className="mt-1 block">{TEASER[d.id]}</span>
                <span className="mt-1 block text-neutral-700">
                  {CHANNEL_LABEL[d.channel]} · {DIFFICULTY_LABEL[d.difficulty]}
                </span>
              </span>
              <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0 text-blue-800">
                <path d="M10 5l9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>

      {locked.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-10">
          <h2 id="more-heading" className="text-2xl font-bold">{locked.length} more drills</h2>
          <p className="mt-1">These come with the paid plans, which launch on 1 March.</p>
          <ul className="mt-3 divide-y-2 divide-neutral-200 rounded-2xl border-2 border-neutral-300">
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
                <span className="sr-only">Locked</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Shell>
  );
}
