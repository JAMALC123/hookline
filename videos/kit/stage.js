// The film kit: turns a script into a timeline that can be drawn at any moment, so every frame comes out the same each time.
// A film (films/*.js) has lines (what's said) and build(S) (what's seen). render.mjs drives this page.
import { svg, group, street, DEFS, Person, Angler, HOOK, ICON } from "./art.js";
const gsap = globalThis.gsap;
gsap?.defaults({ ease: "power2.out", duration: 0.4 });

export const el = (html, parent, css = {}) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  const e = t.content.firstElementChild;
  Object.assign(e.style, css);
  parent?.append(e);
  return e;
};
const px = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" && !["opacity", "zIndex", "fontWeight", "lineHeight"].includes(k) ? `${v}px` : v]));

class Scene {
  constructor(S, start, end, sky) {
    this.S = S;
    this.start = start;
    this.end = end;
    /** A scene stays up a moment longer, underneath, while the next one arrives on top of it. */
    this.until = end + 0.65;
    this.el = el(`<div class="fill scene" style="visibility:hidden"><div class="fill ${sky}"></div><div class="fill world" style="transform-origin:0 0"><svg class="fill" viewBox="0 0 ${S.W} ${S.H}" preserveAspectRatio="xMidYMid slice">${DEFS}</svg></div><div class="fill over"></div></div>`, S.root);
    this.world = this.el.querySelector(".world");
    this.svg = this.world.querySelector("svg");
    this.over = this.el.querySelector(".over");
    /** The camera: which point of the picture is in the middle, and how close. */
    this.cam = { x: S.W / 2, y: S.H / 2, z: 1, shake: 0 };
    S.tick((t) => {
      const on = t >= this.start && t < this.until;
      this.el.style.visibility = on ? "visible" : "hidden";
      if (!on) return;
      const { x, y, z, shake } = this.cam;
      const sx = shake * Math.sin(t * 71) * 9, sy = shake * Math.cos(t * 83) * 9;
      this.world.style.transform = `translate(${S.W / 2 + sx}px, ${S.H / 2 + sy}px) scale(${z}) translate(${-x}px, ${-y}px)`;
    });
  }
  g(attrs = {}) { return svg("g", attrs, this.svg); }
  person(cast, pose) {
    const p = new Person(this.svg, cast, pose);
    this.S.tick((t) => {
      if (t < this.start || t >= this.until) return;
      p.talk = p.voice ? this.S.loud(p.voice, t) : 0;
      p.draw(t);
    });
    p.says = (...ids) => { p.voice = [...(p.voice ?? []), ...ids]; return p; };
    return p;
  }
  angler(pose) {
    const a = new Angler(this.svg, pose);
    this.S.tick((t) => t >= this.start && t < this.until && a.draw(t));
    return a;
  }
  /** The terrace, standing on `y`. `k` is how many pixels one drawing unit is. */
  street({ y, k, x = 0, ...rest }) {
    // The outer group is free for the timeline to move; the inner one holds the street in place.
    const outer = this.g();
    group(street(rest), outer, { transform: `translate(${x} ${y - 232 * k}) scale(${k})` });
    return outer;
  }
  moon(x, y, r = 120) {
    return group(`<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#moonglow)"/><circle cx="${x}" cy="${y}" r="${r}" fill="#efeaff"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.2}" r="${r * 0.2}" fill="#dcd4fb"/><circle cx="${x + r * 0.36}" cy="${y + r * 0.3}" r="${r * 0.28}" fill="#dcd4fb"/><circle cx="${x + r * 0.24}" cy="${y - r * 0.5}" r="${r * 0.12}" fill="#dcd4fb"/>`, this.svg);
  }
  stars(n = 40, maxY = 700) {
    const g = this.g();
    const dots = Array.from({ length: n }, (_, i) => {
      const f = (a) => (Math.sin((i + 1) * a) * 43758.5453) % 1;
      const u = Math.abs(f(12.9898)), v = Math.abs(f(78.233)), w = Math.abs(f(37.719));
      return [svg("circle", { cx: (u * this.S.W).toFixed(0), cy: (v * maxY).toFixed(0), r: (1.6 + w * 2.8).toFixed(1), fill: "#efeaff" }, g), w * 6];
    });
    this.S.tick((t) => t >= this.start && t < this.until && dots.forEach(([c, s]) => c.setAttribute("opacity", (0.45 + 0.4 * Math.sin(t * 1.3 + s)).toFixed(2))));
    return g;
  }
  /** A fishing line from the rod's tip to a hook, with something on it. `h` is where the hook hangs, before it swings. */
  line(from, h, bait) {
    const path = svg("path", { fill: "none", stroke: "#e6e3ff", "stroke-width": 4, opacity: 0.9 }, this.svg);
    const box = bait && el(`<div style="position:absolute;transform-origin:0 0">${bait}</div>`, this.world);
    // The hook goes in front of its bait, so it needs a drawing of its own on top.
    const front = group("", bait ? el(`<svg class="fill" viewBox="0 0 ${this.S.W} ${this.S.H}">${DEFS.replace("hookmetal", "hm2")}</svg>`, this.world) : this.svg);
    const hook = group(HOOK, front);
    const tipOf = () => (typeof from === "function" ? from() : from.tip);
    const l = { tipNow: tipOf, h: { x: 0, y: 0, s: 1, swing: 1, slack: 0, o: 1, bait: 1, baitS: 1, dx: -54, dy: 66, rot: 0, ...h }, path, hook, box, pos: { x: 0, y: 0 } };
    this.S.tick((t) => {
      if (t < this.start || t >= this.until) return;
      const p = l.h, tip = tipOf();
      const a = Math.sin(t * 2.1) * 7 * p.swing, len = Math.max(10, p.y - tip.y);
      const hx = p.x + Math.sin((a * Math.PI) / 180) * Math.min(220, len * 0.4), hy = p.y;
      l.pos = { x: hx, y: hy };
      path.setAttribute("d", `M${tip.x} ${tip.y}Q${(tip.x + hx) / 2 - p.slack * 0.4} ${(tip.y + hy) / 2 + p.slack} ${hx} ${hy - 18 * p.s}`);
      path.setAttribute("opacity", p.o * 0.9);
      hook.setAttribute("transform", `translate(${hx} ${hy}) rotate(${-a * 0.8 + p.rot}) scale(${p.s})`);
      hook.setAttribute("opacity", p.o);
      if (box) {
        box.style.transform = `translate(${hx + p.dx * p.s}px, ${hy + p.dy * p.s}px) rotate(${-a * 0.55 + p.rot}deg) scale(${p.baitS})`;
        box.style.opacity = p.bait * p.o;
      }
    });
    return l;
  }
  html(markup, css = {}) { return el(markup, this.world, px({ position: "absolute", ...css })); }
  /** The same, but it stays put when the camera moves. */
  onTop(markup, css = {}) { return el(markup, this.over, px({ position: "absolute", ...css })); }
}

export class Stage {
  static art = { Person, Angler };
  static icon = ICON;
  constructor(film, timing, brand, wide) {
    this.film = film;
    this.brand = brand;
    this.wide = wide;
    [this.W, this.H] = wide ? [1920, 1080] : [1080, 1920];
    const s = document.getElementById("stage");
    Object.assign(s.style, { width: `${this.W}px`, height: `${this.H}px` });
    this.root = el(`<div class="fill"></div>`, s);
    this.tl = gsap.timeline({ paused: true });
    this.ticks = [];
    this.cues = [];
    this.moods = [];
    this.lines = timing.lines;
    this.duration = timing.lines.at(-1).end + (film.tail ?? 3);
    this.bug = el(`<div id="bug">${brand.name}</div>`, s, px(wide ? { left: 70, top: 52, fontSize: 44 } : { left: 64, top: 112, fontSize: 50 }));
    film.build(this);
    this.captions(s);
    this.tl.set({}, {}, this.duration);
  }
  /** One value for upright video, another for widescreen. */
  v(tall, wide) { return this.wide ? wide : tall; }
  tick(fn) { this.ticks.push(fn); }
  line(id) { const l = this.lines.find((x) => x.id === id); if (!l) throw new Error(`No line ${id}`); return l; }
  /** When a line starts, or when a word in it is said: at("bank", "parcel"). */
  at(id, word, n = 0) {
    const l = this.line(id);
    if (word === undefined) return l.start;
    // The films say "hookline" for our own name, whatever brand.json calls it.
    if (word === "hookline") word = this.brand.name.split(" ")[0].toLowerCase();
    const w = l.words.filter((x) => x.text.toLowerCase().replace(/[^\p{L}\p{N}£']/gu, "").startsWith(String(word).toLowerCase()))[n];
    if (!w) throw new Error(`No word ${word} in ${id}`);
    return w.start;
  }
  end(id) { return this.line(id).end; }
  scene(start, end, sky = "sky-dusk") { return new Scene(this, start, end, sky); }
  sfx(name, t, gain = 1) { this.cues.push({ name, t: Math.max(0, t), gain }); }
  /** The music's mood from this moment on. */
  mood(name, t) { this.moods.push({ name, t }); }
  loud(ids, t) {
    for (const id of ids) {
      const l = this.line(id);
      if (t >= l.start && t < l.end) return Math.min(1, (l.env[Math.floor((t - l.start) * 30)] ?? 0) * 1.25);
    }
    return 0;
  }
  /** Our name at this size, or smaller if a new name is longer than the one the films were drawn with. */
  nameSize(size) { return `${Math.round(size * Math.min(1, 8.5 / this.brand.name.length))}px`; }
  /** The name in the corner is white; over a morning sky it has to be dark. */
  dark(from, to) { this.tl.set(this.bug, { color: "#1b1650" }, from).set(this.bug, { color: "#fff" }, to); }
  /** Move the captions for a while, when the place they usually sit is where the action is. */
  capAt(from, to, top) { (this.capMoves ??= []).push({ from, to, top }); }
  // ---------- Ways into a scene ----------
  iris(sc, x, y, dur = 0.5) {
    const c = { r: 0 }, R = Math.hypot(this.W, this.H);
    this.tl.fromTo(c, { r: 0 }, { r: R, duration: dur, ease: "power2.in", onUpdate() {} }, sc.start);
    this.tick((t) => { if (t >= sc.start && t < sc.until) sc.el.style.clipPath = t < sc.start + dur ? `circle(${c.r}px at ${x}px ${y}px)` : "none"; });
    this.sfx("whoosh", sc.start - 0.05, 0.55);
  }
  push(sc, dir = "up", dur = 0.45) {
    const from = { up: [0, this.H], down: [0, -this.H], left: [this.W, 0], right: [-this.W, 0] }[dir];
    this.tl.fromTo(sc.el, { x: from[0], y: from[1] }, { x: 0, y: 0, duration: dur, ease: "power3.out" }, sc.start);
    this.sfx("whoosh", sc.start - 0.05, 0.6);
  }
  fade(sc, dur = 0.4) { this.tl.fromTo(sc.el, { opacity: 0 }, { opacity: 1, duration: dur, ease: "none" }, sc.start); }

  // ---------- Parts of the product ----------
  phone(sc, { x, y, w = 760, h = 1040, title, glow = true, over = false }) {
    const e = (over ? sc.onTop : sc.html).call(sc, `<div class="handset ${glow ? "glow" : ""}"><div class="handset-bar">${title}</div><div class="handset-screen"></div></div>`, { left: x - w / 2, top: y, width: w, height: h });
    e.screen = e.querySelector(".handset-screen");
    e.bar = e.querySelector(".handset-bar");
    return e;
  }
  pop(e, t, { sound = "pop", gain = 0.7, from = 0.5, dur = 0.42 } = {}) {
    this.tl.fromTo(e, { opacity: 0, scale: from }, { opacity: 1, scale: 1, duration: dur, ease: "back.out(1.8)" }, t);
    if (sound) this.sfx(sound, t, gain);
    return e;
  }
  rise(e, t, { sound, dy = 80, dur = 0.5, gain = 0.6 } = {}) {
    this.tl.fromTo(e, { opacity: 0, y: dy }, { opacity: 1, y: 0, duration: dur, ease: "power3.out" }, t);
    if (sound) this.sfx(sound, t, gain);
    return e;
  }
  out(e, t, { dy = -60, dur = 0.3 } = {}) { this.tl.to(e, { opacity: 0, y: dy, duration: dur, ease: "power2.in" }, t); }
  hide(e, t, dur = 0.25) { this.tl.to(e, { opacity: 0, duration: dur }, t); }
  /** Typing dots, from t to t + dur. They take up room only while they show. */
  dots(screen, t, dur, me = false) {
    const e = el(`<div class="${me ? "me" : "bubble"} dots"><i></i><i></i><i></i></div>`, screen, { display: "none" });
    this.tick((now) => {
      const on = now >= t && now < t + dur;
      e.style.display = on ? "flex" : "none";
      if (on) [...e.children].forEach((d, i) => (d.style.transform = `translateY(${-Math.max(0, Math.sin((now - t) * 7 - i * 0.8)) * 14}px)`));
    });
    return e;
  }
  /** A message in a chat, taking up room only from t. */
  msg(screen, t, html, me = false, sound = me ? "send" : "receive") {
    const e = el(`<div class="${me ? "me" : "bubble tight"}">${html}</div>`, screen, { display: "none" });
    this.tick((now) => (e.style.display = now >= t ? "" : "none"));
    this.tl.fromTo(e, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.32, ease: "back.out(1.6)" }, t);
    if (sound) this.sfx(sound, t, 0.75);
    return e;
  }
  /** The light that passes down a message while it's checked. */
  scan(bubble, t, dur = 1.1) {
    const s = el(`<div class="scan" style="opacity:0"></div>`, bubble);
    bubble.style.overflow = "hidden";
    this.tl.set(s, { opacity: 1 }, t).fromTo(s, { top: -260 }, { top: () => bubble.offsetHeight - 260, duration: dur, ease: "sine.inOut" }, t).to(s, { opacity: 0, duration: 0.2 }, t + dur);
    this.sfx("scan", t, 0.8);
  }
  mark(e, t, tag) {
    this.tl.fromTo(e, { "--p": 0 }, { "--p": 1, duration: 0.35, ease: "power1.inOut" }, t);
    if (tag) this.tl.fromTo(tag, { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.2)" }, t + 0.22);
    this.sfx("mark", t, 0.8);
  }
  verdict(level, headline, sub) {
    return `<div class="verdict ${level === "scam" ? "" : level}">${ICON[level]}<div><b>${headline}</b><span>${sub}</span></div></div>`;
  }
  press(btn, t) {
    this.tl.to(btn, { y: 11, boxShadow: "0 3px 0 #b7791f, 0 8px 14px rgb(20 12 70 / .3)", duration: 0.09, ease: "none" }, t).to(btn, { y: 0, boxShadow: "0 14px 0 #b7791f, 0 32px 54px rgb(20 12 70 / .3)", duration: 0.16 }, t + 0.13);
    this.sfx("click", t, 0.9);
  }
  /** The windows along a street come on (or go off), rippling out from x. */
  lights(streetG, t, { spread = 1, sound = true, x = 0 } = {}) {
    const wins = [...streetG.querySelectorAll(".win")];
    wins.forEach((w, i) => {
      if (w.dataset.on === "1") return;
      const at = t + (((i * 7) % wins.length) / wins.length) * spread;
      this.tl.fromTo(w, { opacity: 0 }, { opacity: 1, duration: 0.12, ease: "none" }, at);
    });
    if (sound) this.sfx("lights", t, 0.9);
  }
  /** The last few seconds of every film: the street in the morning, the name, and what to do. */
  ending(t, { line, small, cta, people = ["dad", "nan", "mum", "tom", "grandad"] } = {}) {
    const { brand: b } = this;
    const sc = this.scene(t, this.duration + 1, "sky-morning");
    this.iris(sc, this.W / 2, this.v(1100, 700), 0.6);
    const k = this.v(2.5, 1.55);
    const st = sc.street({ y: this.v(1760, 1010), k, n: this.v(4, 9), time: "morning", x: this.v(-60, -60) });
    this.tl.fromTo(st, { y: 110 }, { y: 0, duration: 1.2, ease: "power3.out" }, t);
    this.tl.set(this.bug, { opacity: 0 }, t + 0.3);
    people.forEach((c, i) => {
      const s = this.v(0.74, 0.62), gap = this.v(205, 190);
      const y = this.v(1935, 1130), who = sc.person(c, { x: this.W / 2 + (i - (people.length - 1) / 2) * gap, y: y + 500, s, seed: i * 1.9, smile: 18, mouthW: 24 });
      this.tl.to(who.p, { y: y + (i % 2) * 14, duration: 0.6, ease: "back.out(1.5)" }, t + 0.5 + Math.abs(i - 2) * 0.1);
      if (i === 1 || i === 3) { const k = i === 1 ? "l" : "r", d = i === 1 ? -1 : 1; this.tl.to(who.p, { [`${k}x`]: 150 * d, [`${k}y`]: -340, happy: 1, duration: 0.3 }, t + 1.2).to(who.p, { [`${k}x`]: 190 * d, duration: 0.18, yoyo: true, repeat: 7, ease: "sine.inOut" }, t + 1.5); }
    });
    const w = this.v(960, 1300);
    const box = sc.onTop(`<div style="position:absolute;text-align:center;color:#1b1650"><div class="n" style="font-weight:800;letter-spacing:-.035em;line-height:1"></div><div class="l" style="font-weight:750;line-height:1.12;letter-spacing:-.015em;text-wrap:balance"></div><div class="c"></div><div class="s"></div></div>`, { left: (this.W - w) / 2, top: this.v(330, 96), width: w });
    const [n, l, c, s] = box.children;
    n.textContent = b.name;
    Object.assign(n.style, { fontSize: this.nameSize(this.v(190, 170)) });
    l.innerHTML = line;
    Object.assign(l.style, { fontSize: this.v("74px", "68px"), marginTop: this.v("40px", "26px") });
    c.innerHTML = `<span class="pill" style="font-size:${this.v(52, 46)}px;padding:24px 52px;background:#1b1650;color:#fff">${cta ?? `Launches ${b.launch}`}</span>`;
    Object.assign(c.style, { marginTop: this.v("56px", "30px") });
    s.innerHTML = [b.url, small].filter(Boolean).join("<br>");
    Object.assign(s.style, { fontSize: this.v("46px", "38px"), fontWeight: 700, marginTop: this.v("38px", "20px"), lineHeight: 1.35, textWrap: "balance" });
    this.tl.fromTo(n, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.7)" }, t + 0.3);
    this.rise(l, t + 0.6); this.rise(c, t + 0.9); this.rise(s, t + 1.1);
    this.sfx("chime", t + 0.3, 0.9);
    return sc;
  }

  // ---------- Captions ----------
  captions(root) {
    const cap = el(`<div id="cap"></div>`, root, px(this.v({ top: 1330 }, { top: 868 })));
    const size = this.v(66, 50), max = this.v(24, 38);
    const chunks = [];
    for (const l of this.lines) {
      if (l.cap === false) continue;
      // Up to two lines of text at a time, breaking where the voice would.
      let cur = [], len = 0;
      const flush = () => { if (cur.length) chunks.push({ words: cur, line: l }); cur = []; len = 0; };
      l.words.forEach((w, i) => {
        if (len + w.text.length > max * 2 - 6) flush();
        cur.push(w); len += w.text.length + 1;
        const rest = l.words.slice(i + 1).reduce((n, x) => n + x.text.length + 1, 0);
        if (w.brk || /[.?!:]["”’]?$/.test(w.text) || (/[,;]$/.test(w.text) && len > max * 0.9 && rest > 8)) flush();
      });
      flush();
    }
    chunks.forEach((c, i) => {
      const next = chunks[i + 1], last = c.words.at(-1).end;
      const from = c.words[0].start - 0.06, to = Math.min(next ? next.words[0].start - 0.06 : Infinity, last + 0.55);
      const who = c.line.label ? `<span class="who">${c.line.label}</span>` : "";
      const e = el(`<div class="plate" style="font-size:${size}px;max-width:${this.v(940, 1300)}px;display:none">${who}${c.words.map((w) => `<span class="w${w.key ? " key" : ""}">${w.text}</span>`).join(" ")}</div>`, cap);
      const ws = [...e.querySelectorAll(".w")];
      // Shrink the plate to the words, so two short lines don't sit in a wide box.
      e.style.display = "";
      const b = ws.map((w) => w.getBoundingClientRect()), wide = Math.max(...b.map((r) => r.right)) - Math.min(...b.map((r) => r.left));
      e.style.width = `${Math.ceil(wide) + 86}px`;
      e.style.display = "none";
      this.tick((t) => {
        const on = t >= from && t < to;
        e.style.display = on ? "" : "none";
        if (!on) return;
        const k = Math.min(1, (t - from) / 0.14);
        e.style.transform = `translateY(${(1 - k) * 18}px) scale(${0.96 + k * 0.04})`;
        e.style.opacity = 0.3 + k * 0.7;
        ws.forEach((x, j) => x.classList.toggle("on", t >= c.words[j].start - 0.05));
      });
    });
    const usual = cap.style.top;
    this.tick((t) => (cap.style.top = this.capMoves?.find((m) => t >= m.from && t < m.to)?.top?.toString().concat("px") ?? usual));
  }
  seek(t) {
    this.tl.seek(t, false);
    for (const f of this.ticks) f(t);
  }
}
