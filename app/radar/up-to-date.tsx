// The end of the Radar: how many of this week's scams you now know, as lights that are on or off, like the street's windows.
// "Up to date" always means with this edition, which has its date beside it. It never says we cover every scam there is.
import { covers, dayText, nextWeek, scams, type Edition } from "@/lib/radar/edition";

/** The words beside it say the same, so it's hidden from screen readers. */
export function Lights({ on, of }: { on: number; of: number }) {
  return <div aria-hidden="true" className="radar-lights">{Array.from({ length: of }, (_, i) => <span key={i} className={i < on ? "is-on" : undefined} />)}</div>;
}

/** `today` as 2026-12-29. The next date is only given while it's still to come. */
export default function UpToDate({ edition: e, today }: { edition: Edition; today: string }) {
  const next = nextWeek(e.week);
  return (
    <section aria-labelledby="up-to-date" className="home-wrap">
      <div className="hub-ask">
        <Lights on={scams(e)} of={scams(e)} />
        <h2 id="up-to-date" className="home-h2 mt-6">You&apos;re up to date</h2>
        <p className="mt-3 text-xl">That&apos;s all {scams(e)} on this week&apos;s Radar: {covers(e)}.</p>
        <h3 className="mt-7 text-2xl font-extrabold">The tricks to remember</h3>
        <ol className="radar-todo">
          {e.stories.map((s, i) => <li key={s.id}><span aria-hidden="true">{i + 1}</span><p>{s.trick}</p></li>)}
        </ol>
        {today < next && <p className="mt-7 text-xl font-semibold">Scammers change their tricks, so we look again every week. The next Radar is due on Monday {dayText(next)}.</p>}
      </div>
    </section>
  );
}
