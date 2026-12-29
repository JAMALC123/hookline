// The two plans side by side, with what's in each. Nothing can be bought until payments exist (Phase 8), so whoever shows
// these says when the plans open (PLANS_LAUNCH).
import { PLANS } from "@/lib/plans";

export default function PlanCards() {
  return (
    <ul className="mt-6 grid gap-5 md:grid-cols-2">
      {PLANS.map((p) => (
        <li key={p.name} className="check-card">
          <h3 className="text-2xl font-extrabold">{p.name}</h3>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2"><span className="text-5xl font-extrabold tracking-tight min-[380px]:text-6xl">{p.big}</span><span className="whitespace-nowrap text-xl font-semibold">a month</span></p>
          <p className="mt-1 font-semibold text-violet-800">{p.small}</p>
          <ul className="mt-5 flex flex-col gap-3 border-t-2 border-indigo-100 pt-5">
            {p.points.map((t) => (
              <li key={t} className="flex gap-3">
                <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-violet-700" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l5 5L19.5 7" /></svg>
                {t}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
