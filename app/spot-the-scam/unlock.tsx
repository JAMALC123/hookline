// Shown once the free drill is finished, and on the page of any locked drill. Nothing can be bought until payments exist (Phase 8).
import { PLANS, PLANS_LAUNCH } from "@/lib/plans";

export default function Unlock({ title, children, as: Heading = "h2" }: { title: string; children?: React.ReactNode; as?: "h1" | "h2" }) {
  return (
    <section className="rounded-3xl bg-white p-6 text-indigo-950 shadow-md shadow-indigo-950/10">
      <Heading className="text-2xl font-bold leading-tight">{title}</Heading>
      {children}
      <p className="mt-3">The paid plans open every drill, and you can play them again. They launch on {PLANS_LAUNCH}, so there&apos;s nothing to pay today.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {PLANS.map((p) => (
          <li key={p.name} className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-xl font-bold text-indigo-900">{p.name}</p>
            <p className="font-semibold">{p.price}</p>
            <p className="mt-1">{p.what}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
