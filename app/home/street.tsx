// The street on the front page: a British terrace at dusk under the checker, and the same street by morning at the end.
// Drawn in code (no image to download). Purely decorative, so it's hidden from screen readers. Colours are in home.css.

const HOUSES = 16;
const W = 150; // one house, in drawing units

/** Which windows are lit: [upstairs left, upstairs right, front room]. Repeats along the street. */
const LIT = [
  [0, 1, 1],
  [1, 0, 0],
  [0, 0, 1],
  [1, 1, 0],
  [0, 1, 1],
];

function Pane({ x, y, w, h, lit, delay, bars }: { x: number; y: number; w: number; h: number; lit: boolean; delay: number; bars: number }) {
  return (
    <>
      <rect x={x - 3} y={y - 3} width={w + 6} height={h + 6} className="st-frame" />
      <rect x={x} y={y} width={w} height={h} className="st-glass" />
      {lit && <rect x={x} y={y} width={w} height={h} className="st-lit" style={{ animationDelay: `${delay}ms` }} />}
      <path d={`M${x} ${y + h / 2}h${w}${Array.from({ length: bars }, (_, i) => `M${x + (w * (i + 1)) / (bars + 1)} ${y}v${h}`).join("")}`} className="st-bar" />
    </>
  );
}

function House({ i }: { i: number }) {
  const [a, b, c] = LIT[i % LIT.length];
  const wait = (n: number) => 300 + ((i * 7 + n * 5) % 16) * 130;
  const flip = i % 2 === 1;
  return (
    <g transform={`translate(${i * W + (flip ? W : 0)} 0) scale(${flip ? -1 : 1} 1)`} className={`st-h${i % 4}`}>
      <rect x="10" y="6" width="26" height="44" className="st-chimney" />
      <path d="M12 6v-9h8v9zM25 6v-9h8v9z" className="st-pot" />
      <rect x="0" y="58" width={W} height="174" className="st-wall" />
      <path d="M0 62 18 22H132L150 62Z" className="st-roof" />
      <path d="M0 62h150v6H0z" className="st-shade" />
      <Pane x={24} y={84} w={36} h={46} lit={!!a} delay={wait(0)} bars={1} />
      <Pane x={92} y={84} w={36} h={46} lit={!!b} delay={wait(1)} bars={1} />
      <path d="M10 152 18 142H76L84 152Z" className="st-roof" />
      <Pane x={18} y={156} w={58} h={50} lit={!!c} delay={wait(2)} bars={2} />
      <rect x="12" y="209" width="70" height="23" className="st-shade" />
      <path d="M96 232V164a17 17 0 0 1 34 0V232Z" className="st-frame" />
      <path d="M100 232V168H126V232Z" className="st-door" />
      <path d="M100 164a13 13 0 0 1 26 0Z" className={c ? "st-lit" : "st-glass"} style={{ animationDelay: `${wait(2)}ms` }} />
      <circle cx="121" cy="202" r="2" className="st-frame" />
      {i % 5 === 1 && (
        // A cat in the window.
        <path d="M34 206c-3-13 2-19 6-22l-1-8 5 4h5l5-4-1 9c4 4 6 11 4 21Z" className="st-cat" />
      )}
    </g>
  );
}

/** Roofs and a church spire behind the terrace. */
const FAR = "M0 200V48l40-28 40 28h50V38l30-26 30 26v14h70l26-34 26 34h40V30l14-34 14 34v22h70l34-30 34 30h60V40l30-24 30 24v12h80l30-32 30 32h70V200Z";

export default function Street({ time }: { time: "dusk" | "morning" }) {
  return (
    <div aria-hidden="true" className={`street street-${time}`}>
      <svg className="street-far" viewBox="0 0 2400 200" preserveAspectRatio="xMidYMax slice" focusable="false">
        {[0, 1, 2].map((n) => <path key={n} d={FAR} transform={`translate(${n * 880 - 60} 0)`} />)}
      </svg>
      <svg className="street-near" viewBox="0 -10 2400 270" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <radialGradient id="st-glow">
            <stop stopColor="#ffd3a0" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffd3a0" stopOpacity="0" />
          </radialGradient>
        </defs>
        {Array.from({ length: HOUSES }, (_, i) => <House key={i} i={i} />)}
        <rect x="0" y="232" width="2400" height="28" className="st-path" />
        <rect x="0" y="232" width="2400" height="4" className="st-kerb" />
        {[2, 5, 8, 11, 14].map((n) => (
          <g key={n} transform={`translate(${n * W} 0)`}>
            <circle cx="0" cy="128" r="75" fill="url(#st-glow)" className="st-glow" />
            <path d="M-2.5 244V136h5V244Z" className="st-post" />
            <path d="M-9 136-6 116H6L9 136Z" className="st-lamp" />
            <path d="M-9 116 0 107 9 116Z" className="st-post" />
          </g>
        ))}
      </svg>
    </div>
  );
}
