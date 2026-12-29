// Every picture in the videos is drawn here, in code, in the website's colours (app/look.css).
// Nothing is a photo, and nobody drawn here is a real person.

export const C = {
  ink: "#1b1650", night: "#1d1a63", deep: "#17124a", black: "#120e3d", frame: "#6d5fc4", lit: "#ffd3a0", litTop: "#ffe2bf",
  lilac: "#e6e3ff", violet: "#6d28d9", yellow: "#fcd34d", yellowEdge: "#b7791f", peach: "#ffe9db",
};

const NS = "http://www.w3.org/2000/svg";
export function svg(tag, attrs = {}, parent) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent?.append(el);
  return el;
}
export function group(html, parent, attrs = {}) {
  const g = svg("g", attrs, parent);
  g.innerHTML = html;
  return g;
}

// ---------- The street: the same houses as app/street.tsx ----------

const LIT = [[0, 1, 1], [1, 0, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1]];
const pane = (x, y, w, h, lit, bars, key) =>
  `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" class="st-frame"/><rect x="${x}" y="${y}" width="${w}" height="${h}" class="st-glass"/>` +
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="st-lit win" data-on="${lit ? 1 : 0}" data-key="${key}" opacity="${lit ? 1 : 0}"/>` +
  `<path d="M${x} ${y + h / 2}h${w}${Array.from({ length: bars }, (_, i) => `M${x + (w * (i + 1)) / (bars + 1)} ${y}v${h}`).join("")}" class="st-bar"/>`;

function house(i) {
  const [a, b, c] = LIT[i % LIT.length];
  const flip = i % 2 === 1;
  return `<g transform="translate(${i * 150 + (flip ? 150 : 0)} 0) scale(${flip ? -1 : 1} 1)" class="st-h${i % 4}">
    <rect x="10" y="6" width="26" height="44" class="st-chimney"/><path d="M12 6v-9h8v9zM25 6v-9h8v9z" class="st-pot"/>
    <rect y="58" width="150.5" height="174" class="st-wall"/><path d="M0 62 18 22H132L150 62Z" class="st-roof"/><path d="M0 62h150v6H0z" class="st-shade"/>
    ${pane(24, 84, 36, 46, a, 1, `${i}a`)}${pane(92, 84, 36, 46, b, 1, `${i}b`)}
    <path d="M10 152 18 142H76L84 152Z" class="st-roof"/>${pane(18, 156, 58, 50, c, 2, `${i}c`)}
    <rect x="12" y="209" width="70" height="23" class="st-shade"/>
    <path d="M96 232V164a17 17 0 0 1 34 0V232Z" class="st-frame"/><path d="M100 232V168H126V232Z" class="st-door"/>
    <path d="M100 164a13 13 0 0 1 26 0Z" class="${c ? "st-lit" : "st-glass"}"/><circle cx="121" cy="202" r="2" class="st-frame"/>
    ${i % 5 === 1 ? `<path d="M34 206c-3-13 2-19 6-22l-1-8 5 4h5l5-4-1 9c4 4 6 11 4 21Z" class="st-cat"/>` : ""}</g>`;
}
const FAR = "M0 200V48l40-28 40 28h50V38l30-26 30 26v14h70l26-34 26 34h40V30l14-34 14 34v22h70l34-30 34 30h60V40l30-24 30 24v12h80l30-32 30 32h70V200Z";

/** A terrace of `n` houses. One house is 150 units wide; the pavement is at y 232 to 260. */
export function street({ n = 10, time = "dusk", lamps = true, first = 0 } = {}) {
  const w = n * 150;
  const lampAt = Array.from({ length: Math.ceil(n / 3) }, (_, i) => 2 + i * 3).filter((x) => x < n);
  return `<g class="street-${time}"><g class="far">${[0, 1, 2].map((k) => `<path d="${FAR}" class="street-far" transform="translate(${k * 880 - 60} 30)"/>`).join("")}</g>
    ${Array.from({ length: n }, (_, i) => `<g transform="translate(${-first * 150} 0)">${house(i + first)}</g>`).join("")}
    <rect y="232" width="${w}" height="400" class="st-path"/><rect y="232" width="${w}" height="4" class="st-kerb"/>
    ${lamps ? lampAt.map((x) => `<g transform="translate(${x * 150} 0)" class="lamp"><circle cy="128" r="75" fill="url(#lampglow)" class="st-glow"/><path d="M-2.5 244V136h5V244Z" class="st-post"/><path d="M-9 136-6 116H6L9 136Z" class="st-lamp"/><path d="M-9 116 0 107 9 116Z" class="st-post"/></g>`).join("") : ""}</g>`;
}

export const DEFS = `<defs>
  <radialGradient id="lampglow"><stop stop-color="#ffd3a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffd3a0" stop-opacity="0"/></radialGradient>
  <radialGradient id="moonglow"><stop stop-color="#cfc6ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfc6ff" stop-opacity="0"/></radialGradient>
  <linearGradient id="litwin" x2="0" y2="1"><stop stop-color="#ffe2bf"/><stop offset="1" stop-color="#ffc07a"/></linearGradient>
  <linearGradient id="hookmetal" x2="1"><stop stop-color="#f4f2ff"/><stop offset="1" stop-color="#a79fe0"/></linearGradient>
</defs>`;

// ---------- People: a cartoon rig ----------
// Everything that moves is a number in `p`, so the timeline can tween it. draw() turns the numbers into a picture.

const hairStyles = {
  // Nan: a cloud of silver curls.
  curls: (c, d) => ({
    back: [[-70, -400, 44], [70, -400, 44], [-88, -350, 36], [88, -350, 36], [0, -432, 52], [-42, -426, 46], [42, -426, 46]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${d}"/>`).join(""),
    front: [[-58, -404, 30], [-22, -418, 32], [18, -420, 32], [55, -406, 30], [-82, -372, 24], [82, -372, 24]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join(""),
  }),
  bob: (c, d) => ({
    back: `<path d="M-98 -270C-112 -390 -80 -446 0 -446S112 -390 98 -270C80 -250 58 -250 50 -262H-50C-58 -250 -80 -250 -98 -270Z" fill="${d}"/>`,
    front: `<path d="M-86 -318C-92 -400 -50 -434 6 -434 62 -434 92 -396 86 -318 74 -344 66 -372 34 -384 0 -362 -56 -362 -72 -356 -80 -344 -84 -332 -86 -318Z" fill="${c}"/>`,
  }),
  long: (c, d) => ({
    back: `<path d="M-92 -190C-116 -300 -112 -448 0 -448S116 -300 92 -190C70 -176 50 -190 46 -214H-46C-50 -190 -70 -176 -92 -190Z" fill="${d}"/>`,
    front: `<path d="M-86 -312C-94 -402 -48 -436 0 -436S94 -402 86 -312C76 -350 52 -376 8 -394 -20 -372 -66 -356 -86 -312Z" fill="${c}"/>`,
  }),
  short: (c, d) => ({
    back: `<path d="M-84 -330C-94 -420 -50 -438 0 -438S94 -420 84 -330Z" fill="${d}"/>`,
    front: `<path d="M-83 -332C-90 -410 -52 -438 4 -438 60 -438 90 -408 83 -332 78 -352 72 -374 54 -382 14 -376 -40 -374 -58 -384 -74 -372 -78 -352 -83 -332Z" fill="${c}"/>`,
  }),
  quiff: (c, d) => ({
    back: `<path d="M-84 -334C-92 -420 -50 -436 0 -436S92 -420 84 -334Z" fill="${d}"/>`,
    front: `<path d="M-82 -334C-92 -396 -74 -420 -52 -428 -40 -462 44 -470 82 -432 74 -428 78 -420 88 -412 94 -388 88 -356 82 -334 78 -356 70 -374 58 -380 16 -372 -44 -376 -62 -384 -76 -370 -80 -350 -82 -334Z" fill="${c}"/>`,
  }),
  afro: (c, d) => ({
    back: `<circle cy="-372" r="112" fill="${d}"/>`,
    front: `<path d="M-84 -330C-104 -400 -60 -446 0 -446S104 -400 84 -330C76 -364 54 -384 0 -386 -54 -384 -76 -364 -84 -330Z" fill="${c}"/>`,
  }),
  grandad: (c, d) => ({
    back: `<path d="M-90 -300C-104 -340 -98 -372 -84 -384V-300ZM90 -300C104 -340 98 -372 84 -384V-300Z" fill="${d}"/><circle cx="-88" cy="-330" r="22" fill="${d}"/><circle cx="88" cy="-330" r="22" fill="${d}"/>`,
    front: "",
  }),
  scarf: (c, d) => ({
    back: `<path d="M-104 -200C-124 -330 -110 -454 0 -454S124 -330 104 -200C60 -160 -60 -160 -104 -200Z" fill="${d}"/>`,
    front: `<path d="M0 -452C-90 -452 -108 -370 -100 -288 -92 -226 -50 -196 0 -196S92 -226 100 -288C108 -370 90 -452 0 -452ZM0 -404C52 -404 74 -366 70 -318 66 -268 36 -242 0 -242S-66 -268 -70 -318C-74 -366 -52 -404 0 -404Z" fill="${c}" fill-rule="evenodd"/>`,
  }),
};

export const CAST = {
  nan: { skin: "#f6cfb2", shade: "#e3ab8b", hair: "curls", hairC: "#f1eefc", hairD: "#cfc8ea", top: "#0f8f8a", topD: "#0b716e", glasses: true, collar: "pearls", brow: "#b9b1da" },
  mum: { skin: "#b9774f", shade: "#99603e", hair: "bob", hairC: "#2b1a3f", hairD: "#1d112d", top: "#e0663f", topD: "#b94d2b", brow: "#2b1a3f" },
  dad: { skin: "#efc09b", shade: "#d79f79", hair: "short", hairC: "#7a4a2c", hairD: "#5e371f", top: "#3a63c8", topD: "#2c4ea4", beard: "#7a4a2c", brow: "#5e371f" },
  tom: { skin: "#d89a6f", shade: "#bb7d55", hair: "quiff", hairC: "#2f1d3d", hairD: "#211330", top: "#7c4be0", topD: "#6236bd", collar: "hood", brow: "#2f1d3d" },
  priya: { skin: "#a86a45", shade: "#8b5535", hair: "long", hairC: "#241536", hairD: "#170c26", top: "#e59a3c", topD: "#c47c23", brow: "#241536" },
  grandad: { skin: "#8a5638", shade: "#6f432a", hair: "grandad", hairC: "#e9e5f7", hairD: "#d8d2ee", top: "#a5385a", topD: "#852a46", glasses: true, tash: "#e9e5f7", collar: "shirt", brow: "#d8d2ee" },
  amina: { skin: "#d9a078", shade: "#bd835c", hair: "scarf", hairC: "#2f9e8f", hairD: "#227c70", top: "#34408f", topD: "#283274", brow: "#4a2c22" },
  zoe: { skin: "#7d4b30", shade: "#643a24", hair: "afro", hairC: "#26162f", hairD: "#190d20", top: "#de5b7c", topD: "#bb4262", brow: "#26162f" },
};

const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
const lerp = (a, b, k) => a + (b - a) * k;
const n1 = (v) => Math.round(v * 10) / 10;

export class Person {
  constructor(parent, cast, pose = {}) {
    const k = (this.k = typeof cast === "string" ? CAST[cast] : cast);
    this.p = {
      x: 0, y: 0, s: 1, o: 1, rot: 0, flip: 1,
      headRot: 0, headY: 0, turn: 0, tilt: 0, lookX: 0, lookY: 0, wide: 0, lid: 1, happy: 0,
      browY: 0, browTilt: 0, mouthW: 26, smile: 14, open: 0, blush: k.beard ? 0 : 0.35,
      lx: -142, ly: 104, rx: 142, ry: 104, phone: 0, phoneRot: -8, glow: 0, seed: Math.random() * 9, still: 0, ...pose,
    };
    const g = (this.el = svg("g", { class: "person" }, parent));
    const h = hairStyles[k.hair](k.hairC, k.hairD);
    g.innerHTML = `
      <g data-r="body">
        <path d="M-34 -262H34V-190C34 -166 -34 -166 -34 -190Z" fill="${k.shade}"/>
        <path d="M-146 260V-90C-146 -162 -108 -196 -52 -206 -30 -180 30 -180 52 -206 108 -196 146 -162 146 -90V260Z" fill="${k.top}"/>
        <path d="M-146 260V-20C-130 60 -120 160 -118 260ZM146 260V-20C130 60 120 160 118 260Z" fill="${k.topD}" opacity=".55"/>
        ${{ pearls: `<path d="M-52 -206C-40 -164 40 -164 52 -206" fill="none" stroke="#fff" stroke-width="11" stroke-dasharray="0.1 14" stroke-linecap="round"/><path d="M0 -172V260" stroke="${k.topD}" stroke-width="5"/>${[-110, -40, 30].map((y) => `<circle cx="14" cy="${y}" r="7" fill="${k.topD}"/>`).join("")}`,
          hood: `<path d="M-66 -208C-88 -168 -40 -140 0 -140S88 -168 66 -208C40 -176 -40 -176 -66 -208Z" fill="${k.topD}"/><path d="M-22 -146V-84M22 -146V-84" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
          shirt: `<path d="M-52 -206 -30 -150 0 -178 30 -150 52 -206C30 -180 -30 -180 -52 -206Z" fill="#fff"/>` }[k.collar] ?? `<path d="M-52 -206C-30 -168 30 -168 52 -206" fill="none" stroke="${k.topD}" stroke-width="9"/>`}
      </g>
      <g data-r="head">
        <g data-r="hairBack">${h.back}</g>
        <g data-r="ears"><ellipse cx="-86" cy="-322" rx="17" ry="22" fill="${k.shade}"/><ellipse cx="86" cy="-322" rx="17" ry="22" fill="${k.shade}"/></g>
        <path d="M-84 -338C-84 -408 -46 -424 0 -424S84 -408 84 -338C84 -272 46 -234 0 -234S-84 -272 -84 -338Z" fill="${k.skin}"/>
        ${k.beard ? `<path d="M-84 -330C-84 -268 -48 -228 0 -228S84 -268 84 -330C76 -300 60 -292 34 -300 16 -306 -16 -306 -34 -300 -60 -292 -76 -300 -84 -330Z" fill="${k.beard}"/>` : ""}
        <g data-r="face">
          <g data-r="blush"><ellipse cx="-52" cy="-290" rx="17" ry="11" fill="#f0567a"/><ellipse cx="52" cy="-290" rx="17" ry="11" fill="#f0567a"/></g>
          <path d="M-3 -322C10 -312 12 -300 -4 -297" fill="none" stroke="${k.shade}" stroke-width="7" stroke-linecap="round"/>
          <g data-r="eyes"></g><path data-r="brows" fill="none" stroke="${k.brow}" stroke-width="9" stroke-linecap="round"/>
          <g data-r="mouth"></g>
          ${k.tash ? `<path d="M0 -290C-20 -300 -44 -288 -50 -272 -32 -266 -10 -270 0 -278 10 -270 32 -266 50 -272 44 -288 20 -300 0 -290Z" fill="${k.tash}"/>` : ""}
          ${k.glasses ? `<g fill="rgb(255 255 255 / .18)" stroke="#3b2f86" stroke-width="6"><circle cx="-34" cy="-332" r="29"/><circle cx="34" cy="-332" r="29"/><path d="M-6 -334q6 -6 12 0M-63 -336l-20 -5M63 -336l20 -5" fill="none"/></g>` : ""}
        </g>
        <g data-r="hairFront">${h.front}</g>
      </g>
      <g data-r="phone" opacity="0"><circle r="150" fill="url(#lampglow)" data-r="glow"/><rect x="-36" y="-64" width="72" height="128" rx="14" fill="${C.black}"/><rect x="-28" y="-52" width="56" height="102" rx="6" fill="${C.lilac}"/><rect x="-20" y="-40" width="40" height="22" rx="8" fill="#fff"/></g>
      <g data-r="arms"><path data-r="al" fill="none" stroke="${mix(k.top, k.topD, 0.4)}" stroke-width="54" stroke-linecap="round"/><path data-r="ar" fill="none" stroke="${mix(k.top, k.topD, 0.4)}" stroke-width="54" stroke-linecap="round"/>
      <g data-r="hl"><circle r="29" fill="${k.skin}"/><path d="M-8 -22C2 -44 22 -40 18 -18" fill="${k.skin}"/></g><g data-r="hr"><circle r="29" fill="${k.skin}"/><path d="M8 -22C-2 -44 -22 -40 -18 -18" fill="${k.skin}"/></g></g>`;
    this.r = {};
    for (const el of g.querySelectorAll("[data-r]")) this.r[el.dataset.r] = el;
    this.talk = 0;
  }
  arm(sx, hx, hy, side) {
    const sy = -126, L = 128;
    let dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy);
    const m = L * 2 - 4;
    if (d > m) { hx = sx + (dx * m) / d; hy = sy + (dy * m) / d; dx = hx - sx; dy = hy - sy; d = m; }
    const h = Math.sqrt(Math.max(0, L * L - (d * d) / 4));
    const ex = (sx + hx) / 2 + (side * h * Math.abs(dy)) / d, ey = (sy + hy) / 2 + (h * Math.abs(dx)) / d * 0.6;
    return { d: `M${n1(sx)} ${n1(sy)}Q${n1(ex * 1.12 - (sx + hx) * 0.06)} ${n1(ey * 1.12 - (sy + hy) * 0.06)} ${n1(hx)} ${n1(hy)}`, hx, hy };
  }
  draw(t) {
    const { p, r } = this;
    const br = p.still ? 0 : Math.sin((t + p.seed) * 1.9);
    this.el.setAttribute("transform", `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.rot)}) scale(${p.s * p.flip} ${p.s})`);
    this.el.setAttribute("opacity", p.o);
    r.body.setAttribute("transform", `translate(0 ${n1(br * 2)}) scale(1 ${1 + br * 0.004})`);
    const hr = p.headRot + p.tilt + Math.sin((t + p.seed) * 0.8) * (p.still ? 0 : 1.1);
    r.head.setAttribute("transform", `translate(${n1(p.turn * 6)} ${n1(p.headY + br * 3)}) rotate(${n1(hr)} 0 -230)`);
    r.face.setAttribute("transform", `translate(${n1(p.turn * 20)} ${n1(p.lookY * 5)})`);
    r.hairFront.setAttribute("transform", `translate(${n1(p.turn * 5)} 0)`);
    r.ears.setAttribute("transform", `translate(${n1(-p.turn * 9)} 0)`);
    r.blush.setAttribute("opacity", p.blush);
    // Blink about every 3 seconds, at times that differ from person to person.
    const b = (t + p.seed * 1.7) % 3.4;
    const blink = b < 0.14 ? Math.abs(b / 0.07 - 1) : 1;
    const open = Math.max(0.05, p.lid * blink) * (1 + p.wide * 0.25);
    const eye = (x) =>
      p.happy > 0.5
        ? `<path d="M${x - 14} -328Q${x} -348 ${x + 14} -328" fill="none" stroke="${C.ink}" stroke-width="8" stroke-linecap="round"/>`
        : open < 0.22
          ? `<path d="M${x - 14} -332Q${x} -324 ${x + 14} -332" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>`
          : `<ellipse cx="${x}" cy="-334" rx="${15 + p.wide * 2}" ry="${n1(18 * open)}" fill="#fff"/><ellipse cx="${n1(x + p.lookX * 6)}" cy="${n1(-334 + p.lookY * 7 * Math.min(1, open))}" rx="9.5" ry="${n1(Math.min(11, 17 * open))}" fill="${C.ink}"/><circle cx="${n1(x + p.lookX * 6 + 3.5)}" cy="${n1(-338 + p.lookY * 7)}" r="${open > 0.6 ? 3 : 0}" fill="#fff"/>`;
    r.eyes.innerHTML = eye(-34) + eye(34);
    const by = -372 - p.browY * 12 - p.wide * 4, bt = p.browTilt * 9;
    r.brows.setAttribute("d", `M-50 ${n1(by + bt)}Q-34 ${n1(by - 7)} -19 ${n1(by - bt)}M50 ${n1(by + bt)}Q34 ${n1(by - 7)} 19 ${n1(by - bt)}`);
    const o = Math.max(p.open, this.talk), w = p.mouthW * (1 - o * 0.18), my = -266, c = p.smile;
    r.mouth.innerHTML =
      o < 0.06
        ? `<path d="M${n1(-w)} ${n1(my - c * 0.45)}Q0 ${n1(my + c)} ${n1(w)} ${n1(my - c * 0.45)}" fill="none" stroke="#7a2038" stroke-width="7" stroke-linecap="round"/>`
        : `<path d="M${n1(-w)} ${n1(my - c * 0.45)}Q0 ${n1(my + c * 0.25 - o * 5)} ${n1(w)} ${n1(my - c * 0.45)}Q${n1(w * 0.7)} ${n1(my + c * 0.4 + o * 34)} 0 ${n1(my + c * 0.4 + o * 34)}Q${n1(-w * 0.7)} ${n1(my + c * 0.4 + o * 34)} ${n1(-w)} ${n1(my - c * 0.45)}Z" fill="#6b1530" stroke="#6b1530" stroke-width="4" stroke-linejoin="round"/>` +
          (o > 0.3 ? `<ellipse cx="0" cy="${n1(my + c * 0.4 + o * 27)}" rx="${n1(w * 0.5)}" ry="${n1(o * 8)}" fill="#f0708a"/>` : "");
    const L = this.arm(-117, p.lx, p.ly + br * 2, -1), R = this.arm(117, p.rx, p.ry + br * 2, 1);
    r.al.setAttribute("d", L.d); r.ar.setAttribute("d", R.d);
    r.hl.setAttribute("transform", `translate(${n1(L.hx)} ${n1(L.hy)})`); r.hr.setAttribute("transform", `translate(${n1(R.hx)} ${n1(R.hy)})`);
    const sc = p.s * p.flip;
    this.handL = { x: p.x + L.hx * sc, y: p.y + L.hy * p.s }; this.handR = { x: p.x + R.hx * sc, y: p.y + R.hy * p.s };
    r.phone.setAttribute("opacity", p.phone);
    r.phone.setAttribute("transform", `translate(${n1(R.hx - 6)} ${n1(R.hy - 44)}) rotate(${p.phoneRot})`);
    r.glow.setAttribute("opacity", p.glow);
  }
}

// ---------- The Angler: the scammer, as a shadow on the rooftops, fishing with messages ----------

export class Angler {
  constructor(parent, pose = {}) {
    this.p = { x: 0, y: 0, s: 1, flip: 1, o: 1, rot: 0, lean: 0, head: 0, eye: 1, look: 0, angry: 0, wide: 0, rod: -38, rodO: 1, bend: 0, arm: 0, kick: 1, bucket: 1, seed: 1, ...pose };
    this.el = svg("g", { class: "angler" }, parent);
    this.el.innerHTML = `
      <g data-r="bucket"><path d="M-206 -6 -196 84H-126L-116 -6Z" fill="#2c2380"/><path d="M-206 -6H-116" stroke="#7f70d8" stroke-width="7" stroke-linecap="round"/><path d="M-204 -8C-196 -62 -126 -62 -118 -8" fill="none" stroke="#7f70d8" stroke-width="5"/>
        <g transform="rotate(-14 -176 -20)"><path d="M-206 -46h52a11 11 0 0 1 11 11v20h-74v-20a11 11 0 0 1 11 -11Z" fill="#fff"/><path d="M-204 -34h44M-204 -24h30" stroke="#b7aef0" stroke-width="5" stroke-linecap="round"/></g>
        <path d="M-150 -30h28a9 9 0 0 1 9 9v14h-46v-14a9 9 0 0 1 9 -9Z" fill="#cfc6ff"/></g>
      <g data-r="legs"></g>
      <g data-r="torso">
        <path d="M-92 74C-112 -30 -92 -150 -26 -196 26 -214 70 -196 78 -140 92 -60 96 10 104 74 70 96 -60 98 -92 74Z" fill="#0f0b38"/>
        <path d="M-92 74C-112 -30 -92 -150 -26 -196" fill="none" stroke="#6d5fc4" stroke-width="7" stroke-linecap="round"/>
        <path d="M30 -150C24 -70 30 10 40 82" fill="none" stroke="#2c2380" stroke-width="6"/><circle cx="50" cy="-70" r="6" fill="#2c2380"/><circle cx="54" cy="-20" r="6" fill="#2c2380"/>
      </g>
      <g data-r="head">
        <path d="M-60 -196C-70 -262 -44 -306 14 -306S88 -268 80 -200Z" fill="#070524"/>
        <g data-r="eyes"></g>
        <path d="M-74 -176C-86 -226 -66 -246 -40 -238 -10 -206 40 -204 78 -234 104 -226 104 -196 92 -164 40 -140 -36 -142 -74 -176Z" fill="#17124a"/>
        <path d="M-126 -276C-70 -316 90 -326 146 -270 158 -256 140 -248 122 -254 60 -282 -40 -280 -102 -250 -124 -242 -142 -262 -126 -276Z" fill="#0f0b38"/>
        <path d="M-62 -284C-64 -350 -50 -402 -8 -414 10 -404 26 -404 42 -418 78 -400 84 -346 82 -288 40 -304 -20 -302 -62 -284Z" fill="#0f0b38"/>
        <path d="M-62 -286C-20 -304 40 -306 82 -290L81 -312C40 -326 -20 -324 -62 -306Z" fill="#a5385a"/>
        <path d="M-126 -276C-100 -294 -84 -300 -62 -306M-62 -306C-62 -360 -46 -402 -8 -414" fill="none" stroke="#6d5fc4" stroke-width="6" stroke-linecap="round"/>
      </g>
      <g data-r="rodarm"><path data-r="rodp" fill="none" stroke="#8f7fe6" stroke-width="9" stroke-linecap="round"/><path data-r="rodtip" fill="none" stroke="#cfc6ff" stroke-width="5" stroke-linecap="round"/><circle data-r="reel" r="17" fill="#cfc6ff"/><circle data-r="reel2" r="7" fill="#4a3d9e"/></g>
      <path data-r="arm" fill="none" stroke="#241c70" stroke-width="42" stroke-linecap="round"/><g data-r="hand"><circle r="23" fill="#3d3190"/></g>`;
    this.r = {};
    for (const el of this.el.querySelectorAll("[data-r]")) this.r[el.dataset.r] = el;
    this.tip = { x: 0, y: 0 };
  }
  draw(t) {
    const { p, r } = this, br = Math.sin((t + p.seed) * 1.7);
    this.el.setAttribute("transform", `translate(${n1(p.x)} ${n1(p.y)}) rotate(${n1(p.rot)}) scale(${p.s * p.flip} ${p.s})`);
    this.el.setAttribute("opacity", p.o);
    r.bucket.setAttribute("opacity", p.bucket);
    r.rodarm.setAttribute("opacity", p.rodO);
    r.torso.setAttribute("transform", `rotate(${n1(p.lean)} 0 80) scale(1 ${1 + br * 0.007})`);
    r.head.setAttribute("transform", `rotate(${n1(p.lean)} 0 80) translate(0 ${n1(br * 2.4)}) rotate(${n1(p.head + br * 0.8)} 10 -190)`);
    const k1 = Math.sin((t + p.seed) * 2.3) * 9 * p.kick, k2 = Math.sin((t + p.seed) * 2.3 + 1.9) * 9 * p.kick;
    r.legs.innerHTML = [[-30, k1], [44, k2]].map(([x, k]) => `<path d="M${x} 66Q${x + 62} 78 ${n1(x + 62 + k * 0.5)} ${132}L${n1(x + 60 + k)} 190" fill="none" stroke="#0f0b38" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/><path d="M${n1(x + 46 + k)} 176h30c20 2 38 14 38 30h-68Z" fill="#241c70"/>`).join("");
    const b = (t + p.seed) % 4.1, blink = b < 0.16 ? Math.abs(b / 0.08 - 1) : 1, o = Math.max(0.08, p.eye * blink), a = p.angry * 14;
    r.eyes.innerHTML = [-16, 46].map((x, i) => `<g transform="translate(${n1(x + p.look * 9)} -246) rotate(${i ? -a : a})"><ellipse rx="${15 + p.wide * 5}" ry="${n1((10 + p.wide * 9) * o)}" fill="#e6e3ff"/><ellipse cx="${n1(p.look * 6)}" rx="${5 - p.wide}" ry="${n1((7 - p.wide) * o)}" fill="#0f0b38"/></g>`).join("");
    // The arm holds the rod, and the rod bends when something is on the line.
    const rad = (p.lean * Math.PI) / 180, sx = 58 + 210 * Math.sin(rad) * 0.9, sy = -130;
    const hx = sx + 92 + p.arm * 10, hy = sy + 62 - p.arm * 46, ra = (p.rod * Math.PI) / 180, len = 430;
    const mx = hx + Math.cos(ra) * len * 0.55, my = hy + Math.sin(ra) * len * 0.55;
    const tx = hx + Math.cos(ra + p.bend * 0.55) * len, ty = hy + Math.sin(ra + p.bend * 0.55) * len;
    const bx = hx - Math.cos(ra) * 64, by = hy - Math.sin(ra) * 64;
    // The thick half follows the same curve as the thin one, so the rod reads as one tapering piece.
    const ax = lerp(hx, mx, 0.5), ay = lerp(hy, my, 0.5), cx = lerp(ax, lerp(mx, tx, 0.5), 0.5), cy = lerp(ay, lerp(my, ty, 0.5), 0.5);
    r.rodp.setAttribute("d", `M${n1(bx)} ${n1(by)}L${n1(hx)} ${n1(hy)}Q${n1(ax)} ${n1(ay)} ${n1(cx)} ${n1(cy)}`);
    r.rodtip.setAttribute("d", `M${n1(hx)} ${n1(hy)}Q${n1(mx)} ${n1(my)} ${n1(tx)} ${n1(ty)}`);
    for (const e of [r.reel, r.reel2]) { e.setAttribute("cx", n1(hx - Math.cos(ra) * 34 + 6)); e.setAttribute("cy", n1(hy - Math.sin(ra) * 34 + 20)); }
    r.arm.setAttribute("d", `M${n1(sx - 26)} ${sy}Q${n1(sx + 8)} ${n1(hy + 40)} ${n1(hx)} ${n1(hy)}`);
    r.hand.setAttribute("transform", `translate(${n1(hx)} ${n1(hy)})`);
    const cs = Math.cos((p.rot * Math.PI) / 180), sn = Math.sin((p.rot * Math.PI) / 180), X = tx * p.s * p.flip, Y = ty * p.s;
    this.tip = { x: p.x + X * cs - Y * sn, y: p.y + X * sn + Y * cs };
  }
}

/** The hook. Its eye (where the line ties on) is at 0,0. */
export const HOOK = `<g fill="none" stroke-linecap="round"><circle cy="-9" r="9" stroke="url(#hookmetal)" stroke-width="6"/><path d="M0 0V74C0 116 -62 116 -62 74V58" stroke="#f1efff" stroke-width="12"/><path d="M-62 56 -46 80" stroke="#f1efff" stroke-width="10"/><path d="M3 2V74C3 112 -40 118 -56 92" stroke="#a79fe0" stroke-width="4"/></g>`;

// ---------- The family's house: the same as app/family/house.tsx ----------

const SILL = [
  "M22 40 20 28H40L38 40ZM29 28C28 18 20 17 15 18 17 25 23 28 29 28ZM31 28C31 14 37 9 45 8 45 19 40 27 31 28ZM29 27C27 16 28 8 31 3 35 10 34 20 31 27Z",
  "M20 20 25 6H37L42 20ZM29 20H33V35H40V40H22V35H29Z",
  "M12 40V14H19V40ZM20 40V9H28V40ZM29 40V17H35V40ZM37 40 44 12 51 14 45 40Z",
  "M18 20H40V40H22Q18 40 18 36ZM40 24H45Q49 24 49 29T45 35H40V31H44V28H40Z",
  "M23 40 21 26H39L37 40ZM29 27V15H31V27ZM22 27 18 17 20 16 25 27ZM35 27 40 16 42 17 38 27ZM30 4A6 6 0 1 1 29.9 4ZM18 9A5 5 0 1 1 17.9 9ZM42 9A5 5 0 1 1 41.9 9Z",
];

/** Six windows, a door and a lamp. Each window has .pane-lit (data-i) and the lamp has .lampon, for the timeline to switch on. */
export function familyHouse(names) {
  const px = (i) => 34 + (i % 3) * 140, py = (i) => 116 + Math.floor(i / 3) * 172;
  return `<g class="fam street-dusk"><path d="M60 60V8h52v52zM368 60V8h52v52z" class="st-chimney"/><path d="M66 8V-6h14V8zM90 8V-6h14V8zM374 8V-6h14V8zM398 8V-6h14V8z" class="st-pot"/>
    <rect x="12" y="90" width="456" height="532" fill="#54449c"/><path d="M0 96 46 34H434L480 96Z" class="st-roof"/><path d="M12 96H468V104H12Z" class="st-shade"/>
    ${names.map((n, i) => `<g transform="translate(${px(i)} ${py(i)})"><rect x="-5" y="-5" width="142" height="112" fill="#b9aef0"/><rect width="132" height="102" class="st-glass"/>
      <g class="pane-lit" data-i="${i}" opacity="0"><rect width="132" height="102" fill="url(#litwin)"/>${i < 5 ? `<path d="${SILL[i]}" transform="translate(27 24) scale(1.3 1.95)" fill="#241d66" opacity="0"/>` : ""}</g><path d="M66 0V102M0 51H132" stroke="#b9aef0" stroke-width="5" class="pane-bars"/><g class="pane-who" data-i="${i}"></g>
      <text x="66" y="140" text-anchor="middle" class="pane-name" data-i="${i}">${n}</text></g>`).join("")}
    <g transform="translate(20 470)"><path d="M0 0H440V7H0z" class="st-shade"/><path d="M22 28 36 14H196L210 28Z" class="st-roof"/><rect x="30" y="28" width="172" height="86" fill="#b9aef0"/><rect x="37" y="35" width="158" height="72" fill="url(#litwin)"/><path d="M89.7 35v72M142.3 35v72M37 71h158" stroke="#b9aef0" stroke-width="5"/>
      <path d="M104 107c-6-24 3-35 11-41l-2-15 9 8h10l9-8-2 15c8 7 11 20 8 41Z" class="st-cat"/><rect x="24" y="114" width="184" height="38" class="st-shade"/>
      <path d="M300 152V46a37 37 0 0 1 74 0V152Z" fill="#b9aef0"/><path d="M307 152V52H367V152Z" fill="#a5305a"/><path d="M307 46a30 30 0 0 1 60 0Z" fill="url(#litwin)"/><rect x="327" y="96" width="20" height="5" rx="2" fill="#b9aef0"/><circle cx="357" cy="104" r="3.5" fill="#b9aef0"/>
      <circle cx="404" cy="50" r="95" fill="url(#lampglow)" class="lampon" opacity="0"/><path d="M390 36h28l-6-10h-16z" class="st-roof"/><path d="M393 36h22l-4 28h-14z" fill="#3d3190"/><path d="M393 36h22l-4 28h-14z" fill="#ffefd9" class="lampon" opacity="0"/><path d="M401 64h6v12h-6z" class="st-roof"/></g></g>`;
}

// ---------- Verdict icons, as in the checker ----------

export const ICON = {
  scam: `<svg viewBox="0 0 64 64"><path d="M20 3H44L61 20V44L44 61H20L3 44V20Z" fill="#fff"/><path d="M22 22 42 42M42 22 22 42" stroke="#b91c1c" stroke-width="8" stroke-linecap="round"/></svg>`,
  amber: `<svg viewBox="0 0 64 64"><path d="M32 5 61 57H3Z" fill="#1b1650" stroke="#1b1650" stroke-width="5" stroke-linejoin="round"/><path d="M32 22V40" stroke="#fcd34d" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="49" r="4" fill="#fcd34d"/></svg>`,
  green: `<svg viewBox="0 0 64 64"><circle cx="28" cy="28" r="19" fill="none" stroke="#14532d" stroke-width="7"/><path d="M42 42 58 58" stroke="#14532d" stroke-width="9" stroke-linecap="round"/></svg>`,
  tick: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#6d28d9"/><path d="M18 33 28 43 46 23" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
