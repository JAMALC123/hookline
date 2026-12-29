// The front page: the checker (plan step 2.8) first, then how it works, this week's Scam Radar, Spot the Scam and the
// worst-day guides.
// The page shell is static; the form is a client component. How it looks, and why: docs/design.md.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BRAND } from "@/lib/brand";
import { freeLimits } from "@/lib/free-limit";
import { LEVEL_COPY, PLAN_ALLOWANCE, allowanceText, type Level } from "@/lib/check-ui";
import { currentPlan } from "@/lib/plan";
import { dayText } from "@/lib/radar/edition";
import { latest } from "@/lib/radar/editions";
import CheckForm, { LevelIcon } from "./check-form";
import Chat from "./home/chat";
import Story from "./home/story";
import Dish, { DishKey } from "./radar/dish";
import { FootBar, SiteHeader } from "./site";
import Street from "./street";

export const metadata: Metadata = { title: `${BRAND}: is this message a scam?` };

const ANSWERS: { level: Level; look: string }[] = [
  { level: "scam", look: "bg-red-700 text-white" },
  { level: "suspicious", look: "bg-amber-300 text-black" },
  { level: "no_red_flags", look: "bg-green-100 text-green-950" },
];

/** What this person can check: worked out per visitor, so someone with a plan is never told they get 2 a month. */
async function Allowance() {
  return (await currentPlan()) ? PLAN_ALLOWANCE : allowanceText(freeLimits());
}

export default function Home() {
  const radar = latest();
  return (
    <div className="home">
      <SiteHeader />

      <main>
        <div className="hero">
          <div className="home-wrap">
            <CheckForm allowance={<Suspense fallback={allowanceText(freeLimits())}><Allowance /></Suspense>} />
          </div>
          <Street time="dusk" />
        </div>

        <div className="home-more">
          <section className="home-night" aria-labelledby="how">
            <div className="home-wrap">
              <h2 id="how" className="home-h2 max-w-3xl">See what a scammer hopes you&apos;ll miss</h2>
              <Story />
            </div>
          </section>

          <section className="answers" aria-labelledby="answers">
            <div className="home-wrap">
              <h2 id="answers" className="home-h2">A clear answer in seconds</h2>
              <p className="home-lead">See what we found, why it matters and what to do next. Then learn to spot the next one yourself.</p>
            </div>
            <ul>
              {ANSWERS.map(({ level, look }) => (
                <li key={level} className={look}>
                  <LevelIcon level={level} />
                  <p className="mt-5 text-3xl font-extrabold leading-tight">{LEVEL_COPY[level].headline}</p>
                  <p className="mt-2 text-lg">{LEVEL_COPY[level].sub}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="home-radar" aria-labelledby="radar">
            <div className="home-wrap">
              <div>
                <h2 id="radar" className="home-h2">Scams going round the UK</h2>
                {/* The date stays beside it, so a late edition never passes for this week's. */}
                <p className="home-lead">New on our Scam Radar every Monday. This is the week of {dayText(radar.week)}.</p>
                <ol>
                  {radar.stories.map((s, i) => <li key={s.id}><span aria-hidden="true" className="radar-n">{i + 1}</span>{s.title}</li>)}
                </ol>
                <Link href="/radar" className="btn-go mt-8">See how they work<Arrow /></Link>
              </div>
              <div className="home-dish">
                <DishKey />
                <Dish edition={radar} links={false} />
              </div>
            </div>
          </section>

          <section className="home-spot" aria-labelledby="spot">
            <div className="home-wrap">
              <div>
                <h2 id="spot" className="home-h2">Could you spot one yourself?</h2>
                <p className="home-lead">Chat with an AI scammer on a practice phone. It reacts to everything you type. Your first drill is free and takes about 3 minutes.</p>
                <Link href="/spot-the-scam" className="btn-go mt-8">Play Spot the Scam<Arrow /></Link>
              </div>
              <Chat />
            </div>
          </section>

          {/* The video course isn't made yet, so there is no price, link or sign-up here. */}
          <section className="home-learn" aria-labelledby="learn">
            <div className="home-wrap">
              <div className="lesson" aria-hidden="true">
                <p className="lesson-text">Claim your refund <span className="story-mark">before 6pm today</span></p>
                <p className="lesson-note">Why the hurry?</p>
              </div>
              <div>
                <h2 id="learn" className="home-h2">Make it second nature</h2>
                <p className="home-lead">Short training videos from an ethical hacker. Learn how scammers think, and what to look for in the first few seconds:</p>
                <ul>
                  <li>Words that rush you</li>
                  <li>Links that aren&apos;t what they seem</li>
                  <li>Money you weren&apos;t expecting</li>
                </ul>
                <p className="home-soon">Video training: coming soon</p>
              </div>
            </div>
          </section>

          {/* Nothing moves here: someone reading this may be panicking. */}
          <section className="home-scammed" aria-labelledby="scammed">
            <div className="home-wrap">
              <div>
                <h2 id="scammed" className="home-h2">Already been scammed?</h2>
                <p className="home-lead">It isn&apos;t your fault, and there&apos;s help. We&apos;ll take you through it, one step at a time.</p>
              </div>
              <div className="flex flex-col items-start gap-4">
                <p className="text-xl">If money or bank details are involved, start with your bank. Call <a href="tel:159" className="font-bold underline underline-offset-4">159</a>, or the number on the back of your card.</p>
                <Link href="/scammed" className="btn-primary">Show me what to do</Link>
              </div>
            </div>
          </section>

          <footer className="home-foot">
            <Street time="morning" />
            <FootBar />
          </footer>
        </div>
      </main>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="btn-arrow">
      <path d="M4 12h15M13 5.5 19.5 12 13 18.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
