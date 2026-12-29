// The radar behind the rooftops. It's a real chart, not decoration: left to right is how a scam reaches you, and the
// closer it is to the street, the sooner. This week's three carry their numbers. The page says all of it in words too,
// so it's hidden from screen readers. The light sweeps across once (look.css), and not at all with "reduce motion".
import { WAYS, type Edition, type Way } from "@/lib/radar/edition";

const W = 1160;
const H = 600;
const CX = W / 2;
const EDGE = 480;
const RINGS = [300, 395, EDGE];
type Ring = "now" | "still" | "soon";
const DISTANCE: Record<Ring, number> = { now: 215, still: 348, soon: 438 };
const ways = Object.keys(WAYS) as Way[];
/** 144° (left) to 36° (right). */
const ANGLE = (by: Way) => 144 - ways.indexOf(by) * 27;

const place = (angle: number, r: number) => {
  const a = (angle * Math.PI) / 180;
  return { left: `${(((CX + r * Math.cos(a)) / W) * 100).toFixed(2)}%`, top: `${(((H - r * Math.sin(a)) / H) * 100).toFixed(2)}%` };
};

type Blip = { ring: Ring; by: Way; n?: number; id?: string };

export default function Dish({ edition, links = true }: { edition: Edition; links?: boolean }) {
  const all: Blip[] = [
    ...edition.stories.map((s, i): Blip => ({ ring: "now", by: s.by, n: i + 1, id: s.id })),
    ...edition.also.map((s): Blip => ({ ring: "still", by: s.by })),
    ...edition.ahead.map((s): Blip => ({ ring: "soon", by: s.by })),
  ];
  return (
    <div className="dish" aria-hidden="true">
      <div className="dish-face"><div className="dish-sweep" /></div>
      <svg viewBox={`0 0 ${W} ${H}`} className="dish-lines" focusable="false">
        {RINGS.map((r) => <path key={r} d={`M${CX - r} ${H}A${r} ${r} 0 0 1 ${CX + r} ${H}`} />)}
        {[130.5, 103.5, 76.5, 49.5].map((a) => {
          const t = (a * Math.PI) / 180;
          return <path key={a} d={`M${CX + 90 * Math.cos(t)} ${H - 90 * Math.sin(t)}L${CX + EDGE * Math.cos(t)} ${H - EDGE * Math.sin(t)}`} className="dish-spoke" />;
        })}
      </svg>
      {ways.map((w) => {
        // Each name hangs off the outer edge, so it never sits on the lines, however small the radar is.
        const a = (ANGLE(w) * Math.PI) / 180;
        return <span key={w} className="dish-way" style={{ ...place(ANGLE(w), EDGE + 14), translate: `${(Math.cos(a) * 50 - 50).toFixed(1)}% ${(-Math.sin(a) * 50 - 50).toFixed(1)}%` }}>{WAYS[w].short}</span>;
      })}
      {all.map((b, i) => {
        // Two in the same place sit side by side. The big numbered ones also step outwards, so they never overlap.
        const here = all.filter((o) => o.ring === b.ring && o.by === b.by);
        const step = here.indexOf(b) - (here.length - 1) / 2;
        const angle = ANGLE(b.by) - step * (b.ring === "now" ? 6 : 11);
        const r = DISTANCE[b.ring] + (b.ring === "now" ? step * 92 : 0);
        const style = { ...place(angle, r), animationDelay: `${Math.round(350 + ((180 - angle) / 180) * 1500)}ms` };
        return b.n && links ? <a key={i} href={`#${b.id}`} tabIndex={-1} className="blip is-now" style={style}>{b.n}</a> : <span key={i} className={`blip is-${b.ring}`} style={style}>{b.n}</span>;
      })}
    </div>
  );
}

/** What the lights mean. */
export function DishKey() {
  return (
    <ul className="dish-key">
      <li><span aria-hidden="true" className="blip is-now" />This week</li>
      <li><span aria-hidden="true" className="blip is-still" />Still going round</li>
      <li><span aria-hidden="true" className="blip is-soon" />Coming up</li>
    </ul>
  );
}
