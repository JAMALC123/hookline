// One week's Scam Radar (plan step 4.4). How an edition is made and checked: docs/scam-radar.md.
// `all`: this person has a plan. Without one, only the first story is put on the page at all.
import Link from "next/link";
import { Suspense } from "react";
import { canReadAll } from "@/lib/radar/access";
import { dayText, minutes, sourceText, WAYS, type Ahead, type Edition, type Fact, type Short, type Source, type Story } from "@/lib/radar/edition";
import { EDITIONS, latest } from "@/lib/radar/editions";
import { PUBLISHERS } from "@/lib/radar/publishers";
import { Words } from "../scammed/parts";
import { FootBar, SiteHeader } from "../site";
import Unlock from "../spot-the-scam/unlock";
import Street from "../street";
import Dish, { DishKey } from "./dish";
import Exhibit, { SignNumber } from "./exhibit";
import Share from "./share";
import WayIcon from "./way-icon";

export default function RadarView({ edition }: { edition: Edition }) {
  return (
    <>
      <SiteHeader />
      <main className="hub">
        {/* The free part is ready at once. The rest follows for people with a plan. */}
        <Suspense fallback={<Radar edition={edition} all={false} />}>
          <ForReader edition={edition} />
        </Suspense>
      </main>
      <footer><FootBar /></footer>
    </>
  );
}

async function ForReader({ edition }: { edition: Edition }) {
  return <Radar edition={edition} all={await canReadAll()} />;
}

function Radar({ edition: e, all }: { edition: Edition; all: boolean }) {
  const [first, ...others] = e.stories;
  const earlier = EDITIONS.filter((o) => o.week !== e.week);
  return (
    <>
      <div className="hero radar-top">
        <div className="home-wrap">
          <div className="radar-words">
            <h1 className="whitespace-nowrap">Scam Radar</h1>
            <p className="mt-4 text-balance text-2xl font-bold leading-snug">What&apos;s going round this week, and what to do about it.</p>
            <p className="mt-2 text-lg">Week of {dayText(e.week, true)}.{all && <> <span className="whitespace-nowrap">A {minutes(e)}-minute read.</span></>}</p>
            {e.week !== latest().week && <p className="mt-3 text-lg">This is an older one. <Link href="/radar" className="font-bold underline underline-offset-4">Read the newest</Link></p>}
            <div className="check-card mt-6">
              <ol className="flex flex-col gap-1">
                {e.stories.map((s, i) => (
                  <li key={s.id}>
                    <a href={all || i === 0 ? `#${s.id}` : "#more"} className="radar-pick">
                      <span aria-hidden="true" className="radar-n">{i + 1}</span>
                      <span className="flex-1 text-xl font-bold leading-snug">{s.title}</span>
                      {!all && i > 0 && <Padlock />}
                    </a>
                  </li>
                ))}
              </ol>
              <a href={`#${first.id}`} className="btn-go mt-5 w-full">{all ? "Start reading" : "Read the first one, free"}</a>
            </div>
          </div>
          <div className="radar-dish">
            <DishKey />
            <Dish edition={e} links={all} />
          </div>
        </div>
        <Street time="dusk" />
      </div>

      <div className="hub-rest">
        {!!e.changes?.length && (
          <section aria-labelledby="changes" className="home-wrap">
            <div className="hub-card">
              <h2 id="changes" className="text-2xl font-extrabold">Updated since it went out</h2>
              <ul className="mt-2">{e.changes.map((c) => <li key={c.text}><strong>{dayText(c.date)}:</strong> {c.text}</li>)}</ul>
            </div>
          </section>
        )}

        <StoryView story={first} n={1} drill={all} />
        {all ? (
          <Rest edition={e} others={others} />
        ) : (
          <section id="more" aria-labelledby="more-heading" className="home-wrap scroll-mt-6">
            <h2 id="more-heading" className="home-h2">Also on the radar this week</h2>
            <ul className="mt-7 grid gap-4 md:grid-cols-2">
              {others.map((s, i) => (
                <li key={s.id} className="hub-card flex items-center gap-4">
                  <span aria-hidden="true" className="radar-n">{i + 2}</span>
                  <span className="flex-1">
                    <span className="block text-xl font-bold leading-snug">{s.title}</span>
                    <span className="mt-0.5 block text-neutral-700">{WAYS[s.by].label}</span>
                  </span>
                  <Padlock />
                  <span className="sr-only">Comes with a plan</span>
                </li>
              ))}
            </ul>
            <p className="home-lead">Plus {count(e.also.length, "scam")} still going round, and {e.ahead.length} to watch for next.</p>
            <div className="mt-7"><Unlock title="Get the whole Radar every week" what="The paid plans open the whole Scam Radar every Monday, every drill and as many checks as you like." /></div>
          </section>
        )}

        <section aria-labelledby="send" className="home-wrap">
          <h2 id="send" className="home-h2">Tell your family</h2>
          <div className="hub-pair mt-6">
            <p className="radar-send">{e.share}</p>
            <Share text={e.share} />
          </div>
        </section>

        <section aria-labelledby="how" className="home-wrap">
          <h2 id="how" className="home-h2">How we choose what goes in</h2>
          <dl className="hub-get">
            {HOW.map((h) => <div key={h.title}><dt>{h.title}</dt><dd>{h.text}</dd></div>)}
          </dl>
          <p className="mt-7 text-neutral-700">We last read every source on {dayText(e.checked, true)}.</p>
        </section>

        {earlier.length > 0 && (
          <section aria-labelledby="earlier" className="home-wrap">
            <h2 id="earlier" className="home-h2">Other weeks</h2>
            <ul className="mt-5 flex flex-col gap-1">
              {earlier.map((o) => (
                <li key={o.week}>
                  <Link href={`/radar/${o.week}`} className="radar-pick"><span className="flex-1 text-xl"><strong>{dayText(o.week, true)}:</strong> {o.stories[0].title}</span></Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

/** True of every edition, because the build checks it (lib/radar/rules.ts) or because Jamal has to approve it. */
const HOW = [
  { title: "Real warnings only", text: "Each scam comes from a warning by the police, a regulator, a consumer group or the company being copied." },
  { title: "Two sources, or it's out", text: "This week's three each need at least two separate sources, and one has to be more than a news story." },
  { title: "Every figure is traceable", text: "Each fact has its source under it. Open the exact words we relied on at the end of each story." },
  { title: "Approved by an ethical hacker", text: "AI helps us read the week's warnings. A person whose job is testing security approves every edition." },
];

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

// ---------- The parts only people with a plan get ----------

function Rest({ edition: e, others }: { edition: Edition; others: Story[] }) {
  return (
    <>
      {others.map((s, i) => <StoryView key={s.id} story={s} n={i + 2} drill />)}
      {e.also.length > 0 && (
        <section aria-labelledby="also" className="home-wrap">
          <h2 id="also" className="home-h2">Still going round</h2>
          <ul className="mt-7 grid gap-4 lg:grid-cols-3">{e.also.map((s) => <li key={s.title} className="hub-card"><ShortView item={s} /></li>)}</ul>
        </section>
      )}
      {e.ahead.length > 0 && (
        <section aria-labelledby="ahead" className="home-wrap">
          <h2 id="ahead" className="home-h2">Coming up</h2>
          <p className="home-lead">Scammers follow the calendar. Be ready for these.</p>
          <ul className="mt-7 grid gap-4 md:grid-cols-2">
            {e.ahead.map((s: Ahead) => (
              <li key={s.title} className="hub-card">
                <p className="radar-date">{s.when}</p>
                <ShortView item={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {e.word && (
        <section aria-labelledby="word" className="home-wrap">
          <figure className="hub-ask">
            <h2 id="word" className="text-xl font-bold">A word from Jamal</h2>
            <blockquote className="mt-3">{e.word}</blockquote>
          </figure>
        </section>
      )}
    </>
  );
}

function ShortView({ item }: { item: Short }) {
  return (
    <>
      <p className="flex items-center gap-2 font-bold text-violet-800"><WayIcon by={item.by} />{WAYS[item.by].label}</p>
      <h3 className="mt-2 text-2xl font-extrabold leading-tight">{item.title}</h3>
      <p className="mt-2 text-lg">{item.text}</p>
      <Cite sources={[item.source]} />
    </>
  );
}

// ---------- One story ----------

/** `drill`: they can play the paid drills, so offer the one that goes with it. */
function StoryView({ story: s, n, drill }: { story: Story; n: number; drill: boolean }) {
  const from = (f: Fact) => f.from.map((id) => s.sources.find((x) => x.id === id)!);
  return (
    <article id={s.id} aria-labelledby={`${s.id}-title`} className="home-wrap scroll-mt-6">
      <header className="flex items-start gap-4 sm:gap-6">
        <span aria-hidden="true" className="radar-n is-big">{n}</span>
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-violet-800"><WayIcon by={s.by} />{WAYS[s.by].label}</p>
          <h2 id={`${s.id}-title`} className="home-h2 mt-1">{s.title}</h2>
        </div>
      </header>

      <div className="radar-story">
        <div className="radar-facts">
          <h3 className="text-2xl font-extrabold">What&apos;s happening</h3>
          {s.facts.map((f) => (
            <div key={f.text} className="mt-4">
              <p className="text-xl"><Words text={f.text} /></p>
              <Cite sources={from(f)} />
            </div>
          ))}
        </div>
        <div className="radar-example"><Exhibit example={s.example} /></div>
        <div className="radar-signs">
          <h3 className="text-2xl font-extrabold">How to spot it</h3>
          <ol className="mt-4 flex flex-col gap-5">
            {s.signs.map((x, i) => (
              <li key={x.title} className="flex gap-4">
                <SignNumber n={i + 1} className="size-9 text-lg" />
                <div>
                  <p className="text-xl font-bold leading-snug">{x.title}</p>
                  <p className="mt-0.5 text-lg">{x.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="hub-ask">
        <h3 className="text-3xl font-extrabold">What to do</h3>
        <ol className="radar-todo">
          {s.todo.map((t, i) => <li key={t}><span aria-hidden="true">{i + 1}</span><p><Tappable text={t} /></p></li>)}
        </ol>
        {s.real.length > 0 && (
          <div className="mt-7 border-t-2 border-white/25 pt-6">
            <h4 className="text-xl font-extrabold">How the real ones behave</h4>
            {s.real.map((f) => (
              <div key={f.text} className="mt-3">
                <p className="text-lg"><Tappable text={f.text} /></p>
                <Cite sources={from(f)} light />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
        {drill && s.drill && <Link href={`/spot-the-scam/${s.drill}`} className="btn-primary">Practise this one</Link>}
        <p className="text-lg">Already paid, or shared something? <Link href={`/scammed/${s.guide}`} className="font-bold underline underline-offset-4">Get step-by-step help</Link></p>
      </div>
      <Evidence sources={s.sources} />
    </article>
  );
}

/** Like Words, for text on a dark background. */
function Tappable({ text }: { text: string }) {
  return <span className="radar-tel"><Words text={text} /></span>;
}

/** The source, straight under what it backs up. */
function Cite({ sources, light }: { sources: Source[]; light?: boolean }) {
  return (
    <p className={`mt-1 ${light ? "text-indigo-100" : "text-neutral-700"}`}>
      Source: {sources.map((s, i) => <span key={s.id}>{i > 0 && " and "}<Out source={s}>{sourceText(s)}</Out></span>)}
    </p>
  );
}

function Out({ source, children }: { source: Source; children: React.ReactNode }) {
  return <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{children}<span className="sr-only"> (opens their website)</span></a>;
}

function Evidence({ sources }: { sources: Source[] }) {
  return (
    <details className="radar-evidence">
      <summary>See the exact words we relied on</summary>
      <ul>
        {sources.map((s) => (
          <li key={s.id}>
            <p><strong>{PUBLISHERS[s.publisher].name}</strong>, {PUBLISHERS[s.publisher].who}. <Out source={s}>{s.title}</Out>{s.date && <>, {dayText(s.date, true)}</>}</p>
            {s.quotes.map((q) => <blockquote key={q}>“{q}”</blockquote>)}
          </li>
        ))}
      </ul>
    </details>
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
