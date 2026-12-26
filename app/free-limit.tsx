// Shown when this month's free checks are used up (plan step 4.2).
// Order matters: someone here may be holding a scam message right now, so what to do comes before any prices.
import type { FreeLeft } from "@/lib/check-api";

const PLANS = [
  { name: "Personal", price: "£3.99 a month", what: "Unlimited checks and every Spot the Scam drill, for you." },
  { name: "Family", price: "£6.99 a month, or £69 a year", what: "The same, for up to 6 people." },
];

export default function FreeLimit({ free, heading }: { free: FreeLeft; heading: React.RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="flex flex-col gap-7">
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">
          You&apos;ve used your {free.limit} free checks this month
        </h1>
        <p className="mt-2">We didn&apos;t check or keep this message. You get {free.limit} more on {free.resetsOn}.</p>
      </div>

      <section aria-labelledby="now-heading" className="rounded-2xl border-4 border-amber-700 bg-amber-100 p-5">
        <h2 id="now-heading" className="text-2xl font-bold">Worried about it? Do this now</h2>
        <ol className="mt-3 flex list-decimal flex-col gap-3 pl-7 marker:font-bold">
          <li className="pl-1">Don&apos;t click, call, reply or pay.</li>
          <li className="pl-1">Contact the company or person another way. Use a number or website you find yourself, not one from the message.</li>
          <li className="pl-1">
            Paid, or shared card or bank details? Call your bank now. Ring <a href="tel:159" className="font-bold underline">159</a>, or the number on the back of your card.
          </li>
          <li className="pl-1">
            Lost money? Call Report Fraud on <a href="tel:03001232040" className="whitespace-nowrap font-bold underline">0300 123 2040</a>. In Scotland, call the police on <a href="tel:101" className="font-bold underline">101</a>.
          </li>
        </ol>
      </section>

      <section aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="text-2xl font-bold">Want more checks?</h2>
        <p className="mt-1">Paid plans launch on 1 March.</p>
        <ul className="mt-3 flex flex-col gap-3">
          {PLANS.map((p) => (
            <li key={p.name} className="rounded-xl border-2 border-neutral-300 p-4">
              <p className="text-xl font-bold">{p.name}</p>
              <p className="font-semibold">{p.price}</p>
              <p className="mt-1">{p.what}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
