// Places and props that several films share.
import { svg, group, familyHouse, Person, C } from "./art.js";
import { el } from "./stage.js";

export const WATER = `Merrowby Water: <span class="mark t-orange" data-m="1">you're owed a refund of £84.20.</span><span class="tag t-orange" data-t="1">1</span> Claim it <span class="mark t-red" data-m="2">before 6pm today</span><span class="tag t-red" data-t="2">2</span> or it will be cancelled: <span class="mark t-violet link" data-m="3">merrowby-water.claim-refund.example</span><span class="tag t-violet" data-t="3">3</span>`;
export const tags = (e) => Object.fromEntries([1, 2, 3, 4].map((n) => [n, { mark: e.querySelector(`[data-m="${n}"]`), tag: e.querySelector(`[data-t="${n}"]`) }]));

/** The Angler on the chimneys, the moon behind, the street below. Returns everything a film needs to move. */
export function rooftops(sc, { dark = false, bucket = 1, time = "dusk" } = {}) {
  const { S } = sc;
  sc.stars(46, S.v(900, 420));
  const moon = sc.moon(S.v(790, 1250), S.v(650, 262), S.v(235, 178));
  const street = sc.street({ y: S.v(1720, 1010), k: S.v(3, 2.2), n: S.v(4, 7), x: S.v(-60, 0), time });
  if (dark) street.querySelectorAll(".win").forEach((w) => { w.dataset.on = 0; w.setAttribute("opacity", 0); });
  const seat = S.v({ x: 838, y: 950, s: 0.95 }, { x: 1320, y: 434, s: 0.8 });
  const angler = sc.angler({ ...seat, flip: -1, bucket });
  return { moon, street, angler, seat };
}

/** Inside someone's home: a wall, a window on the dusk street and a lamp. */
export function room(sc, { wall = "#5b4bb5", win, lamp } = {}) {
  const { S } = sc;
  const g = sc.g();
  const w = win ?? S.v({ x: 90, y: 560, w: 360, h: 470 }, { x: 1470, y: 120, w: 330, h: 430 });
  svg("rect", { x: -400, y: -400, width: S.W + 800, height: S.H + 800, fill: wall }, g);
  if (win !== false) {
    const id = `w${Math.random().toString(36).slice(2, 7)}`;
    g.innerHTML += `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#2b2380"/><stop offset=".6" stop-color="#7a47b4"/><stop offset="1" stop-color="#ffb48f"/></linearGradient></defs>
      <rect x="${w.x - 18}" y="${w.y - 18}" width="${w.w + 36}" height="${w.h + 36}" rx="6" fill="#fff" opacity=".92"/><rect x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" fill="url(#${id})"/>
      <path d="M${w.x} ${w.y + w.h}v-90l40 -34 40 34v-20l70 -44 70 44v30l50 -40 50 40v80z" fill="#3a2b98"/>
      <path d="M${w.x + w.w / 2} ${w.y}v${w.h}M${w.x} ${w.y + w.h / 2}h${w.w}" stroke="#fff" stroke-width="12" opacity=".92"/><rect x="${w.x - 34}" y="${w.y + w.h + 14}" width="${w.w + 68}" height="24" rx="5" fill="#fff"/>`;
  }
  const l = lamp ?? S.v({ x: 900, y: 640 }, { x: 1180, y: 200 });
  if (lamp !== false) g.innerHTML += `<circle cx="${l.x}" cy="${l.y}" r="520" fill="url(#lampglow)"/><path d="M${l.x} -400V${l.y - 90}" stroke="#1b1650" stroke-width="7"/><path d="M${l.x - 100} ${l.y + 20}L${l.x - 52} ${l.y - 92}H${l.x + 52}L${l.x + 100} ${l.y + 20}Z" fill="#ffe2bf"/>`;
  return g;
}

/** The family's house, with a person in each window. `x`, `y` is its top left corner; k its size. */
export function family(sc, { x, y, k, people }) {
  const g = sc.g();
  const inner = group(familyHouse(people.map((p) => p.name)), g, { transform: `translate(${x} ${y}) scale(${k})` });
  const who = people.map((p, i) => {
    const holder = inner.querySelector(`.pane-who[data-i="${i}"]`);
    const id = `clip${sc.start.toFixed(2).replace(".", "")}${i}`;
    holder.innerHTML = `<clipPath id="${id}"><rect width="132" height="102"/></clipPath><g clip-path="url(#${id})"></g>`;
    const person = new Person(holder.lastElementChild, p.cast, { x: 66, y: 148, s: 0.3, seed: i * 1.3, ...p.pose });
    sc.S.tick((t) => t >= sc.start && t < sc.until && person.draw(t));
    holder.setAttribute("opacity", 0);
    return { person, holder, lit: inner.querySelector(`.pane-lit[data-i="${i}"]`) };
  });
  return {
    g, who, lamp: inner.querySelectorAll(".lampon"),
    /** Someone comes home: their light goes on and they look out. */
    home(i, t) {
      sc.S.tl.to(who[i].lit, { opacity: 1, duration: 0.12, ease: "none" }, t).to(who[i].holder, { opacity: 1, duration: 0.12 }, t + 0.05).fromTo(who[i].person.p, { y: 210 }, { y: 148, duration: 0.45, ease: "back.out(1.6)" }, t + 0.05);
      sc.S.sfx("light", t, 0.7);
    },
    lampOn(t) { sc.S.tl.to(inner.querySelectorAll(".lampon"), { opacity: 1, duration: 0.25, ease: "none" }, t); sc.S.sfx("chime", t, 0.7); },
  };
}
export const FAMILY = [
  { name: "Mum", cast: "mum" }, { name: "Dad", cast: "dad" }, { name: "Priya", cast: "priya" },
  { name: "Tom", cast: "tom" }, { name: "Nan", cast: "nan" }, { name: "Grandad", cast: "grandad" },
];

/** Scissors, held at a point the film chooses each frame. `open` is 0 (shut) to 1. */
export function scissors(sc, where) {
  const p = { open: 1, o: 1, rot: 0, s: 1 };
  const g = sc.g();
  g.innerHTML = `<g class="a"><path d="M-7 0 0 -120 11 0Z" fill="#e6e3ff"/><circle cx="-14" cy="38" r="24" fill="none" stroke="#e0663f" stroke-width="14"/></g><g class="b"><path d="M7 0 0 -120 -11 0Z" fill="#cfc6ff"/><circle cx="14" cy="38" r="24" fill="none" stroke="#e0663f" stroke-width="14"/></g><circle r="6" fill="#1b1650"/>`;
  const [a, b] = g.children;
  sc.S.tick((t) => {
    if (t < sc.start || t >= sc.until) return;
    const w = where();
    g.setAttribute("transform", `translate(${w.x} ${w.y}) rotate(${p.rot}) scale(${p.s})`);
    g.setAttribute("opacity", p.o);
    a.setAttribute("transform", `rotate(${22 * p.open})`); b.setAttribute("transform", `rotate(${-22 * p.open})`);
  });
  return p;
}

/** Cuts a line at time t: the bait drops where it hung, and what's left of the line whips back to the rod. */
export function cutLine(sc, l, t, markup, { x, y, s, dx, dy, tip }) {
  const { S } = sc, { tl } = S;
  tl.to(l.h, { swing: 0, duration: 0.35 }, t - 0.4).set(l.h, { o: 0 }, t);
  const fall = sc.html(`<div style="transform-origin:0 0;opacity:0"><div style="position:absolute;left:${dx * s}px;top:${dy * s}px">${markup}</div><svg width="10" height="10" style="position:absolute;overflow:visible"><g transform="scale(${s})">${l.hook.innerHTML}</g></svg></div>`, { left: x, top: y });
  tl.set(fall, { opacity: 1 }, t).to(fall, { y: 1500, rotation: -34, duration: 0.85, ease: "power2.in" }, t + 0.03);
  const end = { x, y: y - 60, k: 0 }, path = svg("path", { fill: "none", stroke: "#e6e3ff", "stroke-width": 4, opacity: 0 }, sc.svg);
  tl.to(end, { x: tip.x + 60, y: tip.y - 90, k: 1, duration: 0.42, ease: "power3.out" }, t);
  S.tick((now) => {
    const on = now >= t && now < t + 0.55, a = l.tipNow();
    path.setAttribute("opacity", on ? 0.9 : 0);
    if (on) path.setAttribute("d", `M${a.x} ${a.y}C${a.x - 60 * end.k} ${a.y + 160} ${end.x + 120 * end.k} ${end.y + 180 * end.k} ${end.x} ${end.y}`);
  });
}

/** Scam Radar's chart (app/radar/dish.tsx). Returns the blips so a film can switch them on. */
const WAYS = ["Texts", "Email", "Online", "Calls", "Door"];
export function dish(sc, { x, y, w, blips }) {
  const W = 1160, H = 600, CX = W / 2, EDGE = 480;
  const at = (a, r) => ({ left: `${((CX + r * Math.cos((a * Math.PI) / 180)) / W) * 100}%`, top: `${((H - r * Math.sin((a * Math.PI) / 180)) / H) * 100}%` });
  const spoke = [130.5, 103.5, 76.5, 49.5].map((a) => { const t = (a * Math.PI) / 180; return `<path opacity=".35" d="M${CX + 90 * Math.cos(t)} ${H - 90 * Math.sin(t)}L${CX + EDGE * Math.cos(t)} ${H - EDGE * Math.sin(t)}"/>`; }).join("");
  const d = sc.html(`<div class="dish"><div class="dish-face"><div class="dish-sweep"></div></div><svg viewBox="0 0 ${W} ${H}">${[300, 395, EDGE].map((r) => `<path d="M${CX - r} ${H}A${r} ${r} 0 0 1 ${CX + r} ${H}"/>`).join("")}${spoke}</svg></div>`, { left: x, top: y, width: w, height: (w * H) / W });
  WAYS.forEach((n, i) => { const a = 144 - i * 27, r = (a * Math.PI) / 180; Object.assign(el(`<span class="dish-way">${n}</span>`, d).style, { ...at(a, EDGE + 14), fontSize: `${w * 0.036}px`, translate: `${Math.cos(r) * 50 - 50}% ${-Math.sin(r) * 50 - 50}%` }); });
  const made = blips.map((b) => {
    const e = el(`<span class="blip is-${b.ring}">${b.n ?? ""}</span>`, d), s = w * (b.ring === "now" ? 0.082 : 0.032);
    Object.assign(e.style, { ...at(b.a, { now: 215, still: 348, soon: 438 }[b.ring] + (b.r ?? 0)), width: `${s}px`, height: `${s}px`, fontSize: `${s * 0.56}px` });
    return e;
  });
  return {
    el: d, blips: made,
    /** The light goes round once and each blip comes on as it passes. */
    sweep(t, dur = 1.6, sound = 0.8) {
      const s = d.querySelector(".dish-sweep"), tl = sc.S.tl;
      tl.set(s, { opacity: 1, rotation: -90 }, t).to(s, { rotation: 110, duration: dur, ease: "sine.inOut" }, t).to(s, { opacity: 0, duration: 0.3 }, t + dur - 0.3);
      if (sound) sc.S.sfx("sonar", t, sound);
      return (a) => t + dur * (0.1 + 0.72 * ((180 - a) / 180));
    },
  };
}
export { C };

/** The short "Learn the trick" films: a label in the corner until the ending, and the lesson on a card. */
export function series(S, until) {
  const e = el(`<div style="position:absolute;right:60px;top:104px;border-radius:99px;background:#ddd0ff;color:#1b1650;font-size:40px;font-weight:800;padding:12px 32px 14px;z-index:80">Learn the trick</div>`, S.root.parentElement);
  S.tl.set(e, { opacity: 0 }, until + 0.3);
}
export function lesson(sc, t, text, { top = 900, sound = "pop" } = {}) {
  const e = sc.onTop(`<div style="border-radius:54px;background:linear-gradient(115deg,#1e3a9e,#6322b8);color:#fff;padding:40px 54px 46px;font-size:70px;font-weight:800;line-height:1.08;letter-spacing:-.015em;box-shadow:0 30px 80px rgb(10 6 50 / .5);text-wrap:balance"><span style="display:block;font-size:40px;letter-spacing:0;color:#ffd3a0;margin-bottom:10px">The lesson</span>${text}</div>`, { left: 60, top, width: 960 });
  sc.S.rise(e, t, { sound, dy: 90 });
  return e;
}
