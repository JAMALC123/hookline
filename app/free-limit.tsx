// Shown when there's no free check left (plan step 4.2): either sign up for one, or this month's are used.
// Order matters: someone here may be holding a scam message right now, so what to do comes before any prices.
import Link from "next/link";
import type { FreeLeft } from "@/lib/check-api";
import { PLANS, PLANS_LAUNCH } from "@/lib/plans";

/** Here and not in check-form.tsx, so the screen that shows verdicts holds no links at all (npm run check:ui). */
export function SignUpButton() {
  return <Link href="/account" className="btn-primary w-full">Sign up free</Link>;
}

/** A result and this screen share the main page's address, so this is a button, not a link. */
export function BackToMain({ onBack }: { onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} className="-my-2 inline-flex min-h-12 cursor-pointer items-center gap-2 self-start rounded-lg py-2 text-lg font-bold underline underline-offset-4 outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
      Back to the main page
    </button>
  );
}

type Props = { free: FreeLeft; heading: React.RefObject<HTMLHeadingElement | null>; onBack: () => void };

export default function FreeLimit(props: Props) {
  return props.free.withAccount ? <SignUpFirst {...props} more={props.free.withAccount} /> : <AllUsed {...props} />;
}

function SignUpFirst({ heading, onBack, more }: Props & { more: number }) {
  return (
    <div data-calm className="flex flex-col gap-7">
      <BackToMain onBack={onBack} />
      <div>
        <h1 ref={heading} tabIndex={-1} className="outline-none">Sign up free to check this one</h1>
        <p className="mt-2 font-semibold">Until it&apos;s checked, don&apos;t click, call, reply or pay.</p>
        <p className="mb-4 mt-2">
          A free account gives you {more} free {more === 1 ? "check" : "checks"} a month. All we need is your email address. There&apos;s no password and nothing to pay.
        </p>
        <SignUpButton />
        <p className="mt-4 text-neutral-700">We didn&apos;t check or keep this message, so paste it again after you sign up. Already have an account? The same button signs you in.</p>
      </div>
      <DoThisNow />
    </div>
  );
}

/** The plans come first (Jamal, 28 Dec), but one line of help stays above them. It never uses fear to sell. */
function AllUsed({ free, heading, onBack }: Props) {
  return (
    <div data-plans className="relative z-10 flex flex-col gap-8">
      <BackToMain onBack={onBack} />
      <div>
        <h1 ref={heading} tabIndex={-1} className="outline-none">You&apos;ve used your free {free.limit === 1 ? "check" : "checks"}</h1>
        <p className="mt-4 text-xl">We didn&apos;t check or keep this message. You get {free.limit} more on {free.resetsOn}.</p>
        <p className="mt-2 text-xl font-bold">
          Worried about it? Don&apos;t click, call, reply or pay. <a href="#now" className="underline underline-offset-4">See what to do</a>
        </p>
      </div>

      <section aria-labelledby="plans-heading">
        <h2 id="plans-heading" className="home-h2">Check every message, any time</h2>
        <p className="mt-2 text-xl">Plans open on {PLANS_LAUNCH}. There&apos;s nothing to pay today.</p>
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {PLANS.map((p) => (
            <li key={p.name} className="check-card">
              <h3 className="text-2xl font-extrabold">{p.name}</h3>
              <p className="mt-2"><span className="text-6xl font-extrabold tracking-tight">{p.big}</span> <span className="text-xl font-semibold">a month</span></p>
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
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href="/spot-the-scam" className="btn-go">Try Spot the Scam</Link>
          <p className="text-lg font-semibold">Your first drill is free, and you can play it now.</p>
        </div>
      </section>

      <DoThisNow />
    </div>
  );
}

function DoThisNow() {
  return (
      <section id="now" aria-labelledby="now-heading" className="scroll-mt-6 rounded-3xl bg-amber-100 p-6 text-black">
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
  );
}
