// The Scam Radar for someone without a plan: a sneak peek of the locked stories, then the plans (lib/radar/peek.ts).
// Nobody can pay yet, so the buttons say "See the plans", and the plans say when they open.
// The grey lines are drawn, the same for every story. The real words aren't on the page at all, blurred or hidden.
import Link from "next/link";
import { PLANS, PLANS_LAUNCH } from "@/lib/plans";
import { scams, WAYS, type Edition } from "@/lib/radar/edition";
import type { Peek, Teaser } from "@/lib/radar/peek";
import PlanCards from "../plan-cards";
import { signLook, SignNumber } from "./exhibit";
import { Cite, StoryHead } from "./story-parts";
import { Lights } from "./up-to-date";
import WayIcon from "./way-icon";

export function Padlock({ className = "text-neutral-600" }: { className?: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <rect x="4" y="10" width="16" height="11" rx="2.5" fill="currentColor" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}

export function LockedStory({ peek: p, n }: { peek: Peek; n: number }) {
  return (
    <article id={p.id} aria-labelledby={`${p.id}-title`} className="home-wrap scroll-mt-6">
      <StoryHead id={p.id} title={p.title} by={p.by} n={n} />
      <div className="radar-story is-locked">
        <div className="radar-facts">
          <h3 className="text-2xl font-extrabold">What&apos;s happening</h3>
          <p className="mt-4 text-xl">{p.opening}</p>
          <Cite sources={p.sources} />
        </div>
        <div className="radar-example"><Outline shape={p.shape} /></div>
        <div className="radar-signs">
          <div className="hub-card">
            <h3 className="flex items-center gap-3 text-xl font-extrabold"><Padlock className="text-violet-700" />The rest comes with a plan</h3>
            <ul className="mt-4 flex flex-col gap-2 text-lg">
              {p.inside.map((t) => <li key={t} className="flex gap-3"><Tick />{t}</li>)}
            </ul>
            <a href="#plans" className="btn-primary mt-5">See the plans</a>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Line widths, and which sign each marked line belongs to. */
const LINES: { w: number; sign?: number }[] = [{ w: 82 }, { w: 64, sign: 1 }, { w: 90 }, { w: 72, sign: 2 }, { w: 48 }, { w: 78, sign: 3 }];

function Outline({ shape }: { shape: Peek["shape"] }) {
  const lines = LINES.map((l, i) => (
    <span key={i} className="peek-line">
      <i className={l.sign ? signLook(l.sign).mark : undefined} style={{ width: `${l.w}%` }} />
      {l.sign && <SignNumber n={l.sign} className="size-7 text-[0.9rem]" />}
    </span>
  ));
  return (
    <div className="peek" aria-hidden="true">
      <div className="peek-fade">
        {shape === "phone" ? (
          <div className="handset"><div className="handset-bar">&nbsp;</div><div className="handset-screen"><div className="handset-bubble">{lines}</div></div></div>
        ) : shape === "web" ? (
          <div className="exhibit-web"><div className="exhibit-bar"><i /><i /><i /><span>&nbsp;</span></div><div className="exhibit-shop">&nbsp;</div><div className="exhibit-body">{lines}</div></div>
        ) : (
          <div className="exhibit-paper"><div className="exhibit-body">{lines}</div></div>
        )}
      </div>
      <span className="peek-lock"><Padlock className="text-current" /></span>
    </div>
  );
}

export function LockedRest({ also, ahead }: { also: Teaser[]; ahead: Teaser[] }) {
  const lists = [{ title: "Still going round", list: also }, { title: "Coming up", list: ahead }].filter((l) => l.list.length);
  return (
    <section aria-label="Also in this week's Radar" className="home-wrap">
      <div className="grid gap-4 md:grid-cols-2">
        {lists.map(({ title, list }) => (
          <div key={title} className="hub-card">
            <h2 className="flex items-center gap-3 text-2xl font-extrabold"><Padlock className="text-violet-700" />{title}</h2>
            <ul className="mt-4 flex flex-col gap-4">
              {list.map((t) => (
                <li key={t.title}>
                  <p className="text-xl font-bold leading-snug">{t.when && <>{t.when}: </>}{t.title}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-violet-800"><WayIcon by={t.by} />{WAYS[t.by].label}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export const FAMILY_OF = 6;
/** £14.99 between 6 is £2.50 each. */
export const eachText = () => `£${(Number(PLANS.find((p) => p.name === "Family")!.big.slice(1)) / FAMILY_OF).toFixed(2)}`;

export function RadarPlans({ edition: e }: { edition: Edition }) {
  return (
    <section id="plans" aria-labelledby="plans-heading" className="home-wrap scroll-mt-6">
      <div className="hub-ask">
        <Lights on={1} of={scams(e)} />
        <p className="mt-4 text-xl font-semibold">That&apos;s 1 of the {scams(e)} on this week&apos;s Radar, in full. A plan lights up the rest.</p>
        <h2 id="plans-heading" className="home-h2 mt-5">Know what&apos;s going round, every Monday</h2>
        <p className="mt-3 max-w-3xl text-xl">Scammers change their tricks. Every week we read the latest UK warnings, so you know what&apos;s new, how it works and what to do. Plans open on <span className="whitespace-nowrap">{PLANS_LAUNCH}</span>, so there&apos;s nothing to pay today.</p>
        <PlanCards />
        <p className="mt-6 text-xl font-semibold">With {FAMILY_OF} of you, Family works out at about {eachText()} each a month.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link href="/spot-the-scam" className="btn-go">Try Spot the Scam</Link>
          <p className="text-lg font-semibold">Your first drill is free, and you can play it now.</p>
        </div>
      </div>
      <p className="mt-6 text-lg">Got a message like one of these? <Link href="/" className="font-bold underline underline-offset-4">Check it free</Link></p>
    </section>
  );
}

function Tick() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-violet-700" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l5 5L19.5 7" /></svg>;
}
