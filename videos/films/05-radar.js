import { room, dish, scissors, cutLine, tags } from "../kit/sets.js";

// Film 5: Scam Radar. The bait changes every week, so the lesson does too.
const HOTEL = `Hello Sam, this is reception, about <span class="mark t-orange" data-m="1">your stay on 9 January.</span><span class="tag t-orange" data-t="1">1</span> Your booking isn't confirmed yet. <span class="mark t-violet" data-m="2">Please check your card at stay-confirm.example</span><span class="tag t-violet" data-t="2">2</span> or <span class="mark t-red" data-m="3">we'll release your room tonight.</span><span class="tag t-red" data-t="3">3</span>`;
const SHORT = `<div class="bubble tight" style="width:430px;font-size:42px"><b>Hotel reception:</b> confirm your card or lose your room</div>`;
export default {
  title: "New bait. Same hook.",
  tail: 4,
  lines: [
    { id: "round", say: "There's a scam going round this week. / Would you *know* it?" },
    { id: "change", say: "Scammers change the story all the time.", gap: 0.55 },
    { id: "bait", say: "New bait. *Same* *hook.*", gap: 0.5 },
    { id: "radar", say: "So every Monday, there's *Scam* *Radar.*", gap: 0.55 },
    { id: "now", say: "The scams going round *right* *now.*", gap: 1.3 },
    { id: "what", say: "What they look like. / Why they work. / And what to do.", gap: 0.35 },
    { id: "take", say: "Take this one. It knows your hotel booking.", gap: 0.6 },
    { id: "card", say: "It wants your card.", gap: 0.45 },
    { id: "room", say: "And it says you'll lose your room / tonight.", gap: 0.4 },
    { id: "real", say: "Would you have checked? / Now you *will.*", gap: 0.5 },
    { id: "few", say: "It takes a few minutes. / Then you're the one / who warns everybody else.", gap: 0.6 },
    { id: "next", say: "So when the new bait drops,", gap: 1.0 },
    { id: "seen", say: "you've already *seen* it.", gap: 0.5 },
    { id: "end", say: "Scam Radar. Every Monday.", gap: 1.35, cap: false },
  ],
  build(S) {
    const { tl } = S;

    // ---------- 1. The same bait, at every window ----------
    const A = S.scene(0, S.at("change") - 0.2, "sky-dusk");
    A.stars(46, 900);
    A.moon(2310, 620, 220);
    A.street({ y: 1720, k: 3, n: 8, x: -60 });
    const an = A.angler({ x: 2330, y: 950, s: 0.95, flip: -1, look: 0.4, eye: 0.7, rod: -40 });
    [[330, 900], [905, 830], [1450, 900]].forEach(([x, y], i) => {
      const t = [0.02, 0.62, 1.15][i];
      const l = A.line(() => ({ x: x + 120, y: -200 }), { x, y: i ? -260 : 560, s: 1.05, dx: -215, dy: 104, swing: 0.9 }, SHORT);
      tl.to(l.h, { y, duration: 0.5, ease: "back.out(1.3)" }, t);
      S.sfx("reel", t, 0.5); S.sfx("receive", t + 0.3, 0.6);
    });
    const know = S.at("round", "would");
    const own = A.line(an, { x: 1880, y: 640, s: 1.05, dx: -215, dy: 104, swing: 0.8 }, SHORT);
    tl.fromTo(A.cam, { x: 500, y: 960, z: 1.06 }, { x: 1300, duration: know - 0.35, ease: "sine.inOut" }, 0).to(A.cam, { x: 2130, z: 1.08, y: 900, duration: 0.75, ease: "power2.inOut" }, know - 0.4);
    tl.to(own.h, { y: 860, duration: 0.6, ease: "bounce.out" }, know + 0.05);
    tl.to(an.p, { look: 0.9, head: 8, eye: 0.6, duration: 0.3 }, S.at("round", "know"));

    // ---------- 2. New bait, same hook ----------
    const B = S.scene(S.at("change") - 0.2, S.at("radar") - 0.3, "sky-night");
    S.push(B, "down");
    B.stars(50, 1500);
    const big = B.angler({ x: 760, y: 1500, s: 2.0, flip: -1, bucket: 0, rodO: 0, look: 0.6, eye: 0.7, angry: 0.5, kick: 0, o: 0.95 });
    const baits = ["<b>Larkway Parcels:</b> pay £1.45 to rebook 📦", "Hi Mum, new number! Can you help? x", "<b>Hotel reception:</b> confirm your card", "January sale! 90% off, ends tonight", "Earn £300 a day from your sofa 💼", "<b>Halden Bank:</b> your account is at risk"];
    const l = B.line(() => ({ x: 420, y: -200 }), { x: 390, y: 330, s: 2.1, dx: -128, dy: 72, swing: 0.45, rot: 0 }, `<div style="position:relative;width:700px">${baits.map((b) => `<div class="bubble tight" style="position:absolute;left:0;top:0;width:640px;font-size:58px;line-height:1.25;padding:96px 40px 40px;opacity:0">${b}</div>`).join("")}</div>`);
    const c0 = S.at("change") - 0.05, step = (S.at("bait", "same") - 0.1 - c0) / baits.length;
    [...l.box.querySelectorAll(".bubble")].forEach((e, i) => {
      const t = c0 + i * step, last = i === baits.length - 1;
      tl.fromTo(e, { opacity: 0, scale: 0.4, rotation: -8 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.2, ease: "back.out(1.8)" }, t);
      tl.to(e, { opacity: 0, y: 420, rotation: 26, duration: 0.24, ease: "power2.in" }, t + step - (last ? 0.05 : 0.1));
      S.sfx("pop", t, 0.55);
      tl.to(big.p, { look: i % 2 ? 0.7 : 0.35, head: i % 2 ? 4 : -2, duration: 0.15 }, t);
    });
    const same = S.at("bait", "same");
    tl.to(l.h, { s: 3.1, y: 440, x: 420, swing: 0, duration: 0.35, ease: "back.out(1.7)" }, same - 0.05);
    S.sfx("hit", same, 0.9);
    tl.to(big.p, { eye: 0.45, angry: 1, look: 0.7, duration: 0.2 }, same);

    // ---------- 3. The radar ----------
    const R = S.scene(S.at("radar") - 0.3, S.at("what") - 0.25, "sky-dusk");
    S.iris(R, 540, 1100);
    R.stars(40, 700);
    const mon = R.html(`<div style="color:#ffd3a0;font-size:62px;font-weight:800">Every Monday</div>`, { left: 74, top: 214 });
    const h = R.html(`<div class="big" style="font-size:168px;white-space:nowrap">Scam Radar</div>`, { left: 66, top: 288, width: 980 });
    S.rise(mon, S.at("radar", "monday") - 0.2, { dy: 40 }); S.rise(h, S.at("radar", "scam") - 0.12, { dy: 60, sound: "hit" });
    const B1 = [{ a: 144, ring: "now", n: 2 }, { a: 90, ring: "now", n: 3 }, { a: 63, ring: "now", n: 1 }, { a: 117, ring: "still" }, { a: 40, ring: "still" }, { a: 134, ring: "still", r: 16 }, { a: 75, ring: "still", r: -10 }, { a: 104, ring: "soon" }, { a: 56, ring: "soon", r: -8 }];
    const d = dish(R, { x: -10, y: 600, w: 1100, blips: B1 });
    R.street({ y: 1860, k: 2.8, n: 4, x: -200 });
    d.blips.forEach((e) => (e.style.opacity = 0));
    const when = d.sweep(S.at("radar") + 0.15, 1.7);
    B1.forEach((b, i) => { tl.fromTo(d.blips[i], { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.5)" }, when(b.a)); });
    d.sweep(S.at("now") - 0.2, 1.7, 0.4);
    // The three stories step out of their lights.
    const list = [["Fake calls from your bank's fraud team", 1], ["Messages about your hotel booking", 2], ["Fake shops in the January sales", 3]];
    const go = S.at("now") - 0.1;
    tl.to([mon, h], { opacity: 0, y: -50, duration: 0.2 }, go);
    list.forEach(([t, n], i) => {
      const e = R.onTop(`<div class="note" style="font-size:47px;padding:24px 36px 24px 26px;width:940px"><span class="blip is-now" style="position:static;translate:none;width:84px;height:84px;font-size:46px;flex:none;box-shadow:none">${n}</span>${t}</div>`, { left: 70, top: 214 + i * 148 });
      S.pop(e, go + 0.12 + i * 0.32, { sound: "pop", from: 0.5 });
    });
    R.onTop(`<div class="src" style="color:#fff">From the week of 28 December 2026</div>`, { left: 80, top: 1262, opacity: 0 });
    tl.to(R.over.lastElementChild, { opacity: 0.9, duration: 0.3 }, go + 0.5);

    // ---------- 4. One of them, taken apart ----------
    const M = S.scene(S.at("what") - 0.25, S.at("few") - 0.25, "sky-dusk");
    S.push(M, "left");
    M.stars(30, 420);
    M.street({ y: 1960, k: 3, n: 4, x: -60 });
    const ph = S.phone(M, { x: 540, y: 206, w: 920, h: 1090, title: "Scam Radar" });
    ph.screen.style.padding = "32px 28px"; ph.screen.style.gap = "22px";
    ph.screen.innerHTML = `<div class="from"><span style="background:#ffe9c4;color:#1b1650">2</span>Your hotel booking</div><div class="bubble" style="font-size:47px;line-height:1.56">${HOTEL}</div>`;
    const T = tags(ph), bub = ph.querySelector(".bubble");
    [1, 2, 3].forEach((n) => (T[n].tag.style.opacity = 0));
    // "What they look like. Why they work. And what to do." The three parts of a story light up in turn.
    const parts = ["What it looks like", "Why it works", "What to do"].map((t, i) => {
      const e = M.onTop(`<div class="note" style="font-size:50px;padding:24px 44px 24px 28px"><span style="width:70px;height:70px;flex:none">${S.constructor.icon.tick}</span>${t}</div>`, { left: [96, 250, 400][i], top: 820 + i * 144 });
      S.pop(e, S.at("what", ["what", "why", "and"][i]) - 0.03, { sound: "pop" });
      return e;
    });
    parts.forEach((e, i) => S.out(e, S.at("take") - 0.25 + i * 0.05, { dy: 60, dur: 0.18 }));
    tl.fromTo(bub, { scale: 1 }, { scale: 1.02, duration: 0.15, yoyo: true, repeat: 1 }, S.at("take"));
    const why = [[1, "t-orange", "It knows about your booking", "Details can leak. Knowing them proves nothing.", S.at("take", "knows"), S.at("card") - 0.08], [2, "t-violet", "It wants your card, by a link", "You've already booked. The link isn't the hotel's.", S.at("card", "wants") - 0.1, S.at("room") - 0.08], [3, "t-red", "It rushes you", "So you don't ring the hotel first.", S.at("room", "says") - 0.1, S.at("real") - 0.05]];
    why.forEach(([n, c, a, b, t, out]) => {
      S.mark(T[n].mark, t, T[n].tag);
      const e = M.onTop(`<div class="note"><span class="tag ${c}">${n}</span><div>${a}<small>${b}</small></div></div>`, { left: 80, top: 1070, width: 920 });
      S.pop(e, t + 0.25, { sound: null, from: 0.8 }); S.out(e, out, { dy: 0, dur: 0.15 });
    });
    const todo = M.onTop(`<div class="note" style="background:#dcfce7;color:#052e16"><span style="width:84px;height:84px;flex:none">${S.constructor.icon.green ?? S.constructor.icon.tick}</span><div>What to do<small>Ring the hotel, on the number from its own website.</small></div></div>`, { left: 80, top: 1070, width: 920 });
    S.pop(todo, S.at("real", "now") - 0.15, { sound: "win", gain: 0.6, from: 0.8 });

    // ---------- 5. You warn everybody else ----------
    const F = S.scene(S.at("few") - 0.25, S.at("next") - 0.25, "sky-dusk");
    S.push(F, "up");
    room(F, { wall: "#3f6fb5", win: { x: 690, y: 250, w: 310, h: 380 }, lamp: false });
    const zoe = F.person("zoe", { x: 250, y: 1700, s: 1.45, phone: 1, glow: 0.8, rx: 70, ry: -120, lookX: 0.6, lookY: 0.4, smile: 18, turn: 0.4, seed: 0.4 });
    const chat = S.phone(F, { x: 680, y: 206, w: 700, h: 1010, title: "Family 🏡" });
    chat.screen.style.padding = "30px 24px"; chat.screen.style.gap = "18px"; chat.screen.style.justifyContent = "flex-end";
    const nm = (n, c) => `<b style="display:block;font-size:32px;color:${c};margin-bottom:2px">${n}</b>`;
    const w = S.at("few", "warns");
    S.sfx("type", S.at("few") + 0.4, 0.8); S.dots(chat.screen, S.at("few") + 0.1, S.at("few", "then") - S.at("few") - 0.1, true);
    S.msg(chat.screen, S.at("few", "then"), "Heads up! If a hotel messages asking for your card, don't tap it. Ring them x", true);
    S.msg(chat.screen, w - 0.2, `${nm("Grandad", "#852a46")}Ooh. I had one of those this morning`);
    S.msg(chat.screen, w + 0.5, `${nm("Mum", "#b94d2b")}Same! Thank you 😮`);
    [...chat.screen.children].forEach((e) => (e.style.fontSize = "43px"));
    tl.to(zoe.p, { happy: 1, smile: 24, headRot: -5, browY: 0.8, duration: 0.25 }, w + 0.35);

    // ---------- 6. The new bait drops ----------
    const Z = S.scene(S.at("next") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.iris(Z, 540, 800);
    Z.stars(46, 900); Z.moon(790, 620, 220); Z.street({ y: 1720, k: 3, n: 4, x: -60 });
    const ag = Z.angler({ x: 850, y: 950, s: 0.95, flip: -1, look: 0.8, eye: 0.7, rod: -42 });
    const spot = { x: 350, y: 660, s: 1.05, dx: -215, dy: 104 };
    const drop = Z.line(ag, { ...spot, y: -200, swing: 0.5 }, SHORT);
    tl.to(drop.h, { y: 660, duration: 0.6, ease: "bounce.out" }, S.at("next", "bait") - 0.1);
    S.sfx("reel", S.at("next", "bait") - 0.1, 0.7);
    const gd = Z.person("grandad", { x: 600, y: 2400, s: 1.6, turn: -0.4, lookX: -0.8, lookY: -0.5, lid: 0.7, browTilt: -0.5, smile: 6, seed: 1.2 });
    tl.to(gd.p, { y: 1690, duration: 0.5, ease: "back.out(1.3)" }, S.at("next", "drops") - 0.05);
    const cut = S.at("seen", "seen") + 0.12;
    tl.to(gd.p, { lx: -170, ly: -400, duration: 0.4, ease: "power2.out" }, cut - 0.55);
    const sc = scissors(Z, () => ({ x: gd.handL?.x ?? 0, y: (gd.handL?.y ?? 0) - 50 }));
    Object.assign(sc, { s: 1.25, o: 0 });
    tl.set(sc, { o: 1 }, cut - 0.6).to(sc, { open: 0, duration: 0.07, ease: "power3.in" }, cut - 0.05).to(sc, { open: 0.8, duration: 0.2 }, cut + 0.15);
    S.sfx("snip", cut - 0.04, 1);
    cutLine(Z, drop, cut, SHORT, { ...spot, tip: { x: 460, y: 700 } });
    tl.to(gd.p, { happy: 1, smile: 24, headRot: 4, lookX: 0, duration: 0.25 }, cut + 0.1);
    tl.to(ag.p, { wide: 1, eye: 1.25, lean: 10, head: 12, angry: 0, duration: 0.18 }, cut + 0.08);

    S.ending(S.at("end") - 0.2, { line: "New bait. Same hook. You've&nbsp;seen&nbsp;it.", small: "Scam Radar, every Monday", people: ["mum", "grandad", "zoe", "tom", "nan"] });
    S.mood("sneaky", 0); S.mood("tense", S.at("change") - 0.2); S.mood("hush", same); S.mood("bright", S.at("radar") - 0.3); S.mood("sneaky", S.at("what") - 0.25); S.mood("bright", S.at("real", "now") - 0.1); S.mood("warm", S.at("few") - 0.25); S.mood("sneaky", S.at("next") - 0.25); S.mood("bright", cut); S.mood("end", S.at("end") - 0.2);
  },
};
