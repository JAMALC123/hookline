// The family hub (plan step 4.7). Three views at one address: the family's house, opening it for the first time, and,
// for everyone without a Family plan, what it is. Who sees what: docs/family.md.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { beatenText, lastText, listNames, MAX_PEOPLE, nextStep, thisWeek, wordText, type Family, type Person } from "@/lib/family";
import { myFamily } from "@/lib/family-db";
import { currentPlan } from "@/lib/plan";
import { dayText } from "@/lib/radar/edition";
import { latest } from "@/lib/radar/editions";
import { PLANS, PLANS_LAUNCH } from "@/lib/plans";
import { currentUser } from "@/lib/session";
import { allDrills } from "@/lib/spot/scenario";
import { EMOJI, TEASER } from "@/lib/spot/ui";
import { FootBar, SiteHeader } from "../site";
import Street from "../street";
import House, { type Room } from "./house";
import { Tick, WhatTheySee } from "./shared";
import StartForm from "./start-form";

export const metadata: Metadata = { title: "Your family: Hookline", description: "One house for up to 6 people. Practise together, agree a safe word, and look out for each other." };

export default function FamilyPage() {
  return (
    <>
      <SiteHeader />
      <main className="hub">
        <Suspense fallback={<Top words={<p role="status" className="text-xl">Opening the door…</p>} house={<House rooms={[]} lamp={false} label="Your family's house" />} />}>
          <View />
        </Suspense>
      </main>
      <footer><FootBar /></footer>
    </>
  );
}

async function View() {
  const user = await currentUser();
  if (!user) return <Offer signedIn={false} />;
  let family: Family | null;
  try {
    family = await myFamily();
  } catch (e) {
    console.info(JSON.stringify({ evt: "family_page", why: e instanceof Error ? e.name : typeof e }));
    return <Broken />;
  }
  if (family) return <Hub family={family} now={new Date()} />;
  return (await currentPlan()) === "family" ? <Start /> : <Offer signedIn />;
}

/** Words on the left, the house on the right, both standing on the same street. On a phone the words come first. */
function Top({ words, house }: { words: React.ReactNode; house: React.ReactNode }) {
  return (
    <div className="hero hub-top">
      <Street time="dusk" />
      <div className="home-wrap">
        <div className="hub-words">{words}</div>
        {house}
      </div>
    </div>
  );
}

// ---------- The hub ----------

const roomOf = (p: Person): Room => ({ name: p.name, state: p.sharing ? "home" : "curtains" });

function Hub({ family, now }: { family: Family; now: Date }) {
  const { people, invites, mine, active } = family;
  const me = people.find((p) => p.me)!;
  const everyoneKnows = people.length > 1 && people.every((p) => p.knows_word);
  const rooms: Room[] = [...people.map(roomOf), ...invites.map((i): Room => ({ name: i.name, state: "invited" }))];
  const free = MAX_PEOPLE - rooms.length;
  const next = nextStep(family);
  const week = thisWeek(now);
  const radar = latest();
  const drill = allDrills().get(week.drill)!;
  const drills = allDrills().size;
  const total = people.reduce((n, p) => n + (p.beaten ?? 0), 0);
  const others = people.filter((p) => !p.me).map((p) => p.name);

  return (
    <>
      <Top
        words={
          <>
            <h1>Hello, {me.name}</h1>
            <p className="mt-4 text-2xl font-bold">{others.length ? `${listNames(others)} ${others.length === 1 ? "is" : "are"} home too.` : "Your house is ready. Who's moving in?"}</p>
            {!active && (
              <p className="mt-5 rounded-2xl bg-amber-100 p-4 text-lg font-semibold text-black">
                {mine ? "Your Family plan has ended." : "This family's plan has ended."} Everyone keeps their place here. The paid drills, the full Scam Radar and unlimited checks are off until it starts again.
              </p>
            )}
            <div className="check-card mt-6">
              {next === "invite" && (
                <>
                  <p className="font-bold text-violet-800">First thing to do</p>
                  <h2 className="mt-1 text-2xl font-extrabold leading-tight">Invite someone you care about</h2>
                  <p className="mt-2 text-lg">Type their name and send them a link. You have room for {free} more.</p>
                  <Link href="/family/invite" className="btn-go mt-5 w-full">Invite someone</Link>
                </>
              )}
              {next === "word" && (
                <>
                  <p className="font-bold text-violet-800">Next, about 5 minutes</p>
                  <h2 className="mt-1 text-2xl font-extrabold leading-tight">Agree your family safe word</h2>
                  <p className="mt-2 text-lg">Scammers can copy a voice. They can&apos;t copy a word only your family knows.</p>
                  <Link href="/family/safe-word" className="btn-go mt-5 w-full">Set up our safe word</Link>
                </>
              )}
              {next === "drill" && (
                <>
                  <p className="font-bold text-violet-800">This week&apos;s drill</p>
                  <div className="mt-2 flex items-center gap-4">
                    <span aria-hidden="true" className="text-5xl leading-none">{EMOJI[drill.id]}</span>
                    <div>
                      <h2 className="text-2xl font-extrabold leading-tight">{drill.title}</h2>
                      <p className="mt-1 text-lg">{TEASER[drill.id]}</p>
                    </div>
                  </div>
                  <Link href={`/spot-the-scam/${drill.id}`} className="btn-go mt-5 w-full">Play it now</Link>
                </>
              )}
            </div>
          </>
        }
        house={<House rooms={rooms} lamp={everyoneKnows} canInvite={mine && active} label="Who's in your house" />}
      />

      <div className="hub-rest">
        <section aria-labelledby="people" className="home-wrap">
          <h2 id="people" className="home-h2">Who&apos;s at home</h2>
          {total > 0 && people.length > 1 && <p className="home-lead">Together you&apos;ve beaten {total} {total === 1 ? "drill" : "drills"}.</p>}
          <ul className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {people.map((p) => (
              <li key={p.id} className="hub-card">
                <h3 className="text-2xl font-extrabold [overflow-wrap:anywhere]">{p.name}{p.me && <span className="font-semibold text-violet-800"> (you)</span>}</h3>
                {p.beaten === null ? (
                  <p className="mt-2 text-lg">Keeps their practice private</p>
                ) : (
                  <>
                    <Pips n={p.beaten} of={drills} />
                    <p className="mt-2 text-lg font-semibold">{beatenText(p.beaten, drills)}</p>
                    <p>{lastText(p.last, now)}</p>
                  </>
                )}
                {p.me && !p.sharing && <p className="mt-2 font-semibold">Your curtains are closed. Only you see this.</p>}
                {people.length > 1 && p.knows_word && <p className="mt-3 flex gap-2 font-semibold"><Tick />Knows your safe word</p>}
              </li>
            ))}
            {invites.map((i) => (
              <li key={i.id} className="hub-card is-quiet">
                <h3 className="text-2xl font-extrabold [overflow-wrap:anywhere]">{i.name}</h3>
                <p className="mt-2 text-lg font-semibold">Invited</p>
                <p>The link works until {new Date(i.until).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" })}.</p>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-4">
            {mine && active && free > 0 && next !== "invite" && <Link href="/family/invite" className="btn-primary">Invite someone</Link>}
            <Link href="/family/settings" className="btn-secondary">{mine ? "Change names, people or sharing" : "Change your name or sharing"}</Link>
          </div>
        </section>

        <section aria-labelledby="week" className="home-wrap">
          <h2 id="week" className="home-h2">Talk about it this week</h2>
          <figure className="hub-ask">
            <blockquote>{week.ask}</blockquote>
            <figcaption>Ask it over dinner or on your next call. It goes with this week&apos;s drill, {drill.title}.</figcaption>
            {next !== "drill" && <Link href={`/spot-the-scam/${drill.id}`} className="btn-secondary mt-5">Play this week&apos;s drill</Link>}
          </figure>
        </section>

        <section aria-labelledby="radar" className="home-wrap">
          <div className="hub-pair">
            <div>
              <h2 id="radar" className="home-h2">On the Scam Radar</h2>
              <p className="home-lead">Week of {dayText(radar.week)}.</p>
              <ol className="mt-5 flex flex-col gap-3">
                {radar.stories.map((s, i) => <li key={s.id} className="flex items-center gap-4 text-xl font-bold"><span aria-hidden="true" className="radar-n">{i + 1}</span>{s.title}</li>)}
              </ol>
            </div>
            <Link href="/radar" className="btn-primary">{active ? "Read the Scam Radar" : "See the Scam Radar"}</Link>
          </div>
        </section>

        <section aria-labelledby="word" className="home-wrap">
          <div className="hub-pair">
            <div>
              <h2 id="word" className="home-h2">Your safe word</h2>
              <p className="home-lead">{people.length > 1 ? `${wordText(people)}.` : "It takes two. Invite someone, then agree it together."} {everyoneKnows && "The lamp by your door is on."}</p>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link href="/family/safe-word" className="btn-primary">{me.knows_word ? "Go through it again" : "How to choose one"}</Link>
              <Link href="/family/card" className="btn-secondary">Print the fridge card</Link>
            </div>
          </div>
        </section>

        <section aria-labelledby="odd" className="home-wrap">
          <div className="hub-pair">
            <div>
              <h2 id="odd" className="home-h2">Got a message you&apos;re not sure about?</h2>
              {active && <p className="home-lead">Everyone in your house can check as many as they like. Your family never sees them.</p>}
            </div>
            <Link href="/" className="btn-primary">Check a message</Link>
          </div>
        </section>

        <section aria-labelledby="privacy" className="home-wrap">
          <h2 id="privacy" className="home-h2">Everyone sees the same</h2>
          <p className="home-lead">{mine ? "Paying for the plan doesn't let you see any more than the others do." : "Whoever pays for the plan sees no more than you do."}</p>
          <div className="hub-card mt-7"><WhatTheySee /></div>
        </section>
      </div>
    </>
  );
}

/** Drills beaten, as small lights. The number beside them says the same. */
function Pips({ n, of }: { n: number; of: number }) {
  return (
    <div aria-hidden="true" className="mt-3 flex gap-1.5">
      {Array.from({ length: of }, (_, i) => <span key={i} className={`h-3 flex-1 rounded-full ${i < n ? "bg-violet-700" : "bg-indigo-200"}`} />)}
    </div>
  );
}

// ---------- Opening the house, just after buying ----------

function Start() {
  return (
    <Top
      words={
        <>
          <h1>This one&apos;s yours</h1>
          <p className="mt-4 text-2xl font-bold">A house for up to {MAX_PEOPLE} of you.</p>
          <p className="mb-6 mt-2 max-w-lg text-xl">Every window is someone you look out for. Turn on your own light first, then invite the others.</p>
          <StartForm />
        </>
      }
      house={<House rooms={[]} lamp={false} label="Your new house" />}
    />
  );
}

// ---------- For everyone without a Family plan ----------

const EXAMPLE: Room[] = [
  { name: "Mum", state: "home" },
  { name: "Dad", state: "home" },
  { name: "Priya", state: "home" },
  { name: "Tom", state: "curtains" },
  { name: "Nan", state: "home" },
];

const GET = [
  { title: "Agree a safe word", text: "A 5-minute guide to a word only your family knows, for the day someone rings sounding just like one of you." },
  { title: "Practise together", text: "All 10 Spot the Scam drills for everyone, with a different one to talk about each week." },
  { title: "Check anything", text: "Everyone can check as many messages as they like, and your family never sees them." },
  { title: "Know what's going round", text: "The Scam Radar, every Monday: how this week's scams work, how to spot them, and a message to send the family." },
  { title: "Keep it on the fridge", text: "A card to print, with what to do when a call feels wrong and who to ring." },
];

function Offer({ signedIn }: { signedIn: boolean }) {
  const plan = PLANS.find((p) => p.name === "Family")!;
  return (
    <>
      <Top
        words={
          <>
            <h1>Look out for each other</h1>
            <p className="mt-4 text-2xl font-bold">One house for up to {MAX_PEOPLE} people you care about.</p>
            <p className="mt-2 max-w-lg text-xl">Learn the tricks together, and agree a word that proves it&apos;s really family on the phone. {plan.price}. Opens on {PLANS_LAUNCH}, so there&apos;s nothing to pay today.</p>
            <Link href="/spot-the-scam" className="btn-go mt-7">Try a drill now, free</Link>
            <p className="mt-6 text-lg">
              Been invited? Open the link you were sent. {!signedIn && <>Already in a family? <Link href="/account" className="whitespace-nowrap font-bold underline underline-offset-4">Sign in</Link></>}
            </p>
          </>
        }
        house={<House rooms={EXAMPLE} lamp label="An example family" />}
      />
      <div className="hub-rest">
        <section aria-labelledby="get" className="home-wrap">
          <h2 id="get" className="home-h2">What&apos;s in the house</h2>
          <dl className="hub-get">
            {GET.map((g) => <div key={g.title}><dt>{g.title}</dt><dd>{g.text}</dd></div>)}
          </dl>
        </section>
        <section aria-labelledby="privacy" className="home-wrap">
          <h2 id="privacy" className="home-h2">Looking out, not looking in</h2>
          <p className="home-lead">Each person says yes for themselves. Everyone sees the same, whoever pays. Anyone can keep their practice private, or leave, whenever they like.</p>
          <div className="hub-card mt-7"><WhatTheySee /></div>
        </section>
      </div>
    </>
  );
}

function Broken() {
  return (
    <Top
      words={
        <>
          <h1>We can&apos;t open the door just now</h1>
          <p className="mt-4 text-xl">Nothing is lost. Please try again in a few minutes.</p>
          {/* A full load, so it really does try again. */}
          <a href="/family" className="btn-go mt-6">Try again</a>
        </>
      }
      house={<House rooms={[]} lamp={false} label="Your family's house" />}
    />
  );
}
