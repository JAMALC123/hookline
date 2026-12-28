// Shown when there's no free check left (plan step 4.2): either sign up for one, or this month's are used.
// Order matters: someone here may be holding a scam message right now, so what to do comes before any prices.
import Link from "next/link";
import type { FreeLeft } from "@/lib/check-api";

const PLANS = [
  { name: "Personal", price: "£3.99 a month", what: "Unlimited checks and every Spot the Scam drill, for you." },
  { name: "Family", price: "£6.99 a month, or £69 a year", what: "The same, for up to 6 people." },
];

/** Here and not in check-form.tsx, so the screen that shows verdicts holds no links at all (npm run check:ui). */
export function SignUpButton() {
  return <Link href="/account" className="btn-primary w-full">Sign up free</Link>;
}

export default function FreeLimit({ free, heading }: { free: FreeLeft; heading: React.RefObject<HTMLHeadingElement | null> }) {
  const more = free.withAccount;
  return (
    <div data-calm className="flex flex-col gap-7">
      <div>
        <h1 ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">
          {more ? "Sign up free to check this one" : `You've used your free ${free.limit === 1 ? "check" : "checks"} this month`}
        </h1>
        {more ? (
          <>
            <p className="mt-2 font-semibold">Until it&apos;s checked, don&apos;t click, call, reply or pay.</p>
            <p className="mb-4 mt-2">
              A free account gives you {more} free {more === 1 ? "check" : "checks"} a month. All we need is your email address. There&apos;s no password and nothing to pay.
            </p>
            <SignUpButton />
            <p className="mt-4 text-neutral-700">We didn&apos;t check or keep this message, so paste it again after you sign up. Already have an account? The same button signs you in.</p>
          </>
        ) : (
          <p className="mt-2">We didn&apos;t check or keep this message. You get {free.limit} more on {free.resetsOn}.</p>
        )}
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
        <p className="mt-4">
          Paid, clicked or shared something? <Link href="/scammed" className="font-bold underline underline-offset-4">Get free step-by-step help</Link>. It never uses up a check.
        </p>
      </section>

      {!more && (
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
      )}
    </div>
  );
}
