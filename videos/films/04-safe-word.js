import { room, family, FAMILY } from "../kit/sets.js";

// Film 4: the family. A copied voice, and the one thing it can't copy.
export default {
  title: "It sounded just like her",
  tail: 4.2,
  lead: 1.5,
  lines: [
    { id: "nan1", voice: "nan", label: "Nan", say: "Hello?" },
    { id: "clone", voice: "clone", fx: "phone", label: "The caller", say: "Nan? It's me. I've had an accident. / I need money, really quickly. / Please don't tell Mum.", gap: 0.35 },
    { id: "isnt", say: "It sounds just like her. It *isn't.*", gap: 0.6 },
    { id: "copy", say: "Scammers can copy a voice / from a few seconds of video.", gap: 0.4 },
    { id: "cant", say: "They *can't* copy a word / only your family knows.", gap: 0.4 },
    { id: "nan2", voice: "nan", label: "Nan", say: "What's our word, love?", gap: 0.6 },
    { id: "clone2", voice: "clone", fx: "phone", label: "The caller", say: "Our... word?", gap: 0.8 },
    { id: "safe", say: "That's a family *safe* *word.* / {Hookline's|Hookline's} family plan / helps you agree one / in about five minutes.", gap: 2.0 },
    { id: "six", say: "There's room for six of you. / You practise together, / and check any message you like.", gap: 0.55 },
    { id: "sees", say: "Your family never sees what you check. / You're looking *out* for each other, / not looking *in.*", gap: 0.45 },
    { id: "price", say: "That's {£14.99|fourteen ninety-nine} a month / for the *whole* family.", gap: 0.55 },
    { id: "ask", say: "So ask them tonight. What's *our* word?", gap: 0.6 },
    { id: "end", say: "Hookline. Look out for each other.", gap: 1.0, cap: false },
  ],
  build(S) {
    const { tl } = S;
    const wall = "#4b6cb7";

    // ---------- 1. The call ----------
    const A = S.scene(0, S.at("isnt", "isn't") - 0.1, "sky-dusk");
    room(A, { wall, win: { x: 80, y: 330, w: 320, h: 420 }, lamp: { x: 560, y: 262 } });
    const nan = A.person("nan", { x: 400, y: 1660, s: 1.9, smile: 12, lookX: 0.5, lookY: 0.7, turn: 0.4, rx: 100, ry: 40, seed: 0.5 }).says("nan1");
    const ph = S.phone(A, { x: 820, y: 250, w: 400, h: 560, title: "", glow: true });
    ph.style.borderWidth = "14px"; ph.style.borderRadius = "60px"; ph.bar.style.display = "none";
    ph.screen.style.cssText += ";background:linear-gradient(#1e3a8a,#3730a3 50%,#5b21b6);color:#fff;align-items:center;text-align:center;border-radius:46px;padding:56px 20px;gap:18px";
    ph.screen.innerHTML = `<div class="av" style="flex:none;width:170px;height:170px;border-radius:50%;background:#e59a3c;display:grid;place-items:center;font-size:90px;font-weight:800">?</div><p style="font-size:44px;font-weight:800;line-height:1.05">Unknown number</p><p class="st" style="font-size:34px;font-weight:600;color:#cfc6ff"></p>`;
    const st = ph.querySelector(".st"), up = S.at("nan1") - 0.35;
    S.tick((t) => (st.textContent = t < up ? "is calling…" : `00:0${Math.min(9, Math.floor(t - up))}`));
    S.sfx("ring", 0.05, 0.8);
    tl.fromTo(ph, { rotation: -3 }, { rotation: 3, duration: 0.05, yoyo: true, repeat: 19, ease: "none" }, 0.02).to(ph, { rotation: 0, duration: 0.08 }, 1.05);
    S.sfx("click", up, 0.7);
    tl.to(nan.p, { phone: 1, rx: 118, ry: -330, phoneRot: 10, headRot: 5, lookX: 0.1, lookY: 0, duration: 0.35, ease: "back.out(1.2)" }, up - 0.1);
    // The caller's voice, as a wave on the phone.
    const wave = (sc, parent, ids, n = 15) => { const w = document.createElement("div"); w.style.cssText = "display:flex;gap:7px;align-items:center;height:130px;margin-top:10px"; w.innerHTML = Array(n).fill(`<i style="width:12px;border-radius:9px;background:#fff"></i>`).join(""); parent.append(w); S.tick((t) => { const v = S.loud(ids, t); [...w.children].forEach((b, i) => (b.style.height = `${12 + v * 105 * Math.abs(Math.sin(t * 13 + i * 1.7)) * (1 - Math.abs(i - (n - 1) / 2) / n)}px`)); }); return w; };
    wave(A, ph.screen, ["clone"]);
    const c = S.line("clone").start;
    tl.to(nan.p, { browTilt: 1, browY: 0.9, smile: -7, wide: 0.5, duration: 0.25 }, S.at("clone", "accident") - 0.2);
    tl.to(nan.p, { lx: -40, ly: -90, headRot: 1, duration: 0.4 }, S.at("clone", "need"));
    tl.to(A.cam, { x: 500, y: 930, z: 1.13, duration: S.end("clone") - c, ease: "sine.inOut" }, c);
    tl.to(nan.p, { lookX: 0.9, duration: 0.2 }, S.at("clone", "please"));

    // ---------- 2. Who's really calling ----------
    const B = S.scene(S.at("isnt", "isn't") - 0.1, S.at("cant") - 0.25, "sky-night");
    B.stars(40, 900);
    const it = B.angler({ x: 760, y: 1110, s: 1.5, flip: -1, bucket: 0, rodO: 0, look: 0.2, eye: 0.7, angry: 0.7, kick: 0.4 });
    S.sfx("hit", B.start, 1); tl.fromTo(B.cam, { z: 1.35 }, { z: 1, duration: 0.4, ease: "power3.out" }, B.start);
    const vid = B.html(`<div style="border:14px solid #120e3d;border-radius:44px;background:linear-gradient(#ffb48f,#d97c9d);overflow:hidden;box-shadow:0 30px 80px rgb(10 6 50 / .6)"><svg viewBox="0 0 330 420" width="330" height="420"></svg><div style="background:#120e3d;color:#fff;font-size:32px;font-weight:750;padding:12px 18px 18px;display:flex;justify-content:space-between;white-space:nowrap"><span>My holiday</span><span>0:07</span></div></div>`, { left: 80, top: 250 });
    const { Person } = S.constructor.art, pr = new Person(vid.querySelector("svg"), "priya", { x: 165, y: 520, s: 0.95, smile: 20, mouthW: 26, seed: 1 });
    S.tick((t) => { if (t >= B.start && t < B.until) { pr.p.open = 0.25 + 0.45 * Math.abs(Math.sin(t * 9)); pr.draw(t); } });
    S.pop(vid, S.at("copy") - 0.05, { sound: "pop" });
    const beam = B.html(`<div style="display:flex;gap:12px;align-items:center;height:150px">${Array(17).fill(`<i style="width:14px;border-radius:9px;background:#ffd3a0"></i>`).join("")}</div>`, { left: 100, top: 880 });
    S.tick((t) => [...beam.children].forEach((b, i) => (b.style.height = `${14 + 110 * Math.abs(Math.sin(t * 10 - i * 0.6)) * Math.max(0, Math.sin(((i + 1) / 18) * Math.PI))}px`)));
    S.rise(beam, S.at("copy", "voice"), { dy: 0, sound: "scan" });
    tl.to(it.p, { wide: 0.4, look: 0.9, head: 8, duration: 0.3 }, S.at("copy", "voice"));

    // ---------- 3. The word ----------
    const C = S.scene(S.at("cant") - 0.25, S.at("safe") - 0.25, "sky-dusk");
    S.push(C, "right");
    room(C, { wall, win: { x: 80, y: 330, w: 320, h: 420 }, lamp: { x: 560, y: 262 } });
    const n2 = C.person("nan", { x: 430, y: 1660, s: 1.9, smile: -3, browTilt: 0.5, lookX: 0.3, phone: 1, rx: 118, ry: -330, phoneRot: 10, turn: 0.2, lid: 0.9, lx: -120, ly: 60, seed: 0.5 }).says("nan2");
    const idea = S.at("cant", "word");
    tl.to(n2.p, { lid: 0.62, browTilt: -0.7, browY: 0.2, smile: 7, headRot: -4, lookX: 0.8, duration: 0.3 }, idea);
    S.sfx("light", idea, 0.6);
    const lock = C.html(`<div class="bubble tight" style="font-size:54px;font-weight:800;display:flex;align-items:center;gap:22px;border-radius:50px"><svg width="72" height="80" viewBox="0 0 24 26"><path d="M7 12V8a5 5 0 0 1 10 0v4" fill="none" stroke="#1b1650" stroke-width="3"/><rect x="3" y="11" width="18" height="14" rx="3.500" fill="#6d28d9"/><circle cx="12" cy="17" r="2.200" fill="#fff"/></svg>Our word: ••••••• •••••••</div>`, { left: 90, top: 440 });
    S.pop(lock, idea + 0.1, { sound: "pop" }); S.hide(lock, S.at("nan2") - 0.1);
    const call = C.angler({ x: 860, y: 830, s: 0.92, flip: -1, bucket: 0, rodO: 0, o: 0, look: 0.6, eye: 0.7, angry: 0.6, kick: 0.6 });
    const disc = C.g(); disc.innerHTML = `<circle cx="790" cy="560" r="270" fill="#17124a"/><circle cx="790" cy="560" r="270" fill="none" stroke="#6d5fc4" stroke-width="14"/>`;
    call.el.before(disc);
    const cl = C.svg.querySelector("defs"); cl.innerHTML += `<clipPath id="disc"><circle cx="790" cy="560" r="264"/></clipPath>`;
    const wrap = C.g({ "clip-path": "url(#disc)" }); wrap.append(call.el);
    const show = S.at("nan2") - 0.15;
    tl.fromTo([disc, wrap], { opacity: 0 }, { opacity: 1, duration: 0.15 }, show).set(call.p, { o: 1 }, show).fromTo(call.p, { y: 1000 }, { y: 830, duration: 0.35, ease: "back.out(1.4)" }, show);
    tl.to(call.p, { wide: 1, eye: 1.3, angry: 0, duration: 0.12 }, S.end("nan2") - 0.1);
    S.sfx("hit", S.end("nan2") + 0.05, 0.5);
    // It goes through its notes, finds nothing, and hangs up.
    const notes = [0, 1, 2, 3, 4].map((i) => C.html(`<div style="width:130px;height:92px;border-radius:12px;background:#fff;box-shadow:0 10px 20px rgb(0 0 0 / .3);padding:16px"><i style="display:block;height:10px;border-radius:5px;background:#b7aef0;margin-bottom:12px"></i><i style="display:block;height:10px;width:60%;border-radius:5px;background:#b7aef0"></i></div>`, { left: 720, top: 640, opacity: 0 }));
    const fl = S.end("clone2") + 0.1;
    notes.forEach((e, i) => { tl.set(e, { opacity: 1 }, fl + i * 0.13).to(e, { x: [-330, 190, -210, 120, -90][i], y: [-380, -430, -520, -330, -560][i], rotation: [-190, 220, -130, 160, -240][i], duration: 0.8, ease: "power2.out" }, fl + i * 0.13).to(e, { y: "+=300", opacity: 0, duration: 0.4, ease: "power1.in" }, fl + 0.65 + i * 0.13); S.sfx("page", fl + i * 0.13, 0.45); });
    [0, 1, 2, 3].forEach((i) => tl.to(call.p, { look: i % 2 ? 1 : -1, head: i % 2 ? 8 : -8, duration: 0.14 }, fl + i * 0.17));
    const bye = fl + 0.98;
    tl.to([disc, wrap], { opacity: 0, scale: 0.2, transformOrigin: "790px 560px", svgOrigin: "790 560", duration: 0.2, ease: "power2.in" }, bye);
    S.sfx("hangup", bye, 0.8);
    tl.to(n2.p, { smile: 24, happy: 1, browY: 0.7, browTilt: 0, headRot: 3, rx: 130, ry: 20, phoneRot: -8, duration: 0.3 }, bye + 0.12);

    // ---------- 4. The house ----------
    const H = S.scene(S.at("safe") - 0.25, S.at("price") - 0.25, "sky-dusk");
    S.push(H, "left");
    H.stars(30, 400);
    H.street({ y: 1500, k: 2.6, n: 4, x: -200 });
    const hs = family(H, { x: 98, y: 236, k: 1.84, people: FAMILY });
    hs.home(4, S.at("safe") - 0.1); hs.home(2, S.at("safe") + 0.25);
    hs.lampOn(S.at("safe", "word"));
    tl.fromTo(H.cam, { x: 600, y: 1000, z: 1.2 }, { x: 540, y: 960, z: 1, duration: 2.2, ease: "sine.inOut" }, S.at("safe", "agree") - 0.4);
    [0, 1, 3, 5].forEach((i, k) => hs.home(i, S.at("six") - 0.1 + k * 0.22));
    const chip = (t, x, y, at, out) => { const e = H.onTop(`<div class="note" style="font-size:46px;padding:20px 34px 20px 22px;white-space:nowrap"><span style="width:62px;height:62px">${S.constructor.icon.tick}</span>${t}</div>`, { left: x, top: y }); S.pop(e, at); if (out) S.out(e, out, { dy: 0, dur: 0.18 }); };
    chip("Practise together", 110, 330, S.at("six", "practise"), S.at("sees") - 0.05);
    chip("Check any message", 400, 660, S.at("six", "check"), S.at("sees") - 0.05);
    [0, 1, 2, 3, 4, 5].forEach((i) => tl.to(hs.who[i].person.p, { lookX: [1, 0, -1][i % 3], lookY: i < 3 ? 1 : -1, smile: 20, duration: 0.3 }, S.at("sees", "looking")));
    [0, 3, 5].forEach((i) => tl.to(hs.who[i].person.p, { rx: 150, ry: -330, happy: 1, duration: 0.3 }, S.at("sees", "not")).to(hs.who[i].person.p, { rx: 185, duration: 0.16, yoyo: true, repeat: 5 }, S.at("sees", "not") + 0.3));

    // ---------- 5. The price ----------
    const P = S.scene(S.at("price") - 0.25, S.at("ask") - 0.3, "sky-dusk");
    S.push(P, "up");
    P.stars(30, 400); P.street({ y: 1960, k: 3, n: 4, x: -60 });
    const card = P.html(`<div class="card" style="padding:60px 64px"><p style="font-size:62px;font-weight:800">Family</p><p style="font-size:190px;font-weight:800;letter-spacing:-.04em;line-height:1;margin-top:10px">£14.99<span style="font-size:58px;letter-spacing:0;font-weight:700"> a month</span></p><p style="font-size:46px;font-weight:650;margin-top:16px">Or £129 a year, which saves £50.88</p><div style="display:grid;gap:18px;margin-top:34px;font-size:45px;font-weight:700;line-height:1.15">${["Up to 6 people", "Every drill, unlimited checks", "Scam Radar, every Monday", "Safe word guide and fridge card"].map((x) => `<div class="r" style="display:flex;align-items:center;gap:24px"><span style="width:62px;height:62px;flex:none">${S.constructor.icon.tick}</span>${x}</div>`).join("")}</div><p style="margin-top:32px"><span class="pill" style="font-size:42px">Plans open 1 March 2027</span></p></div>`, { left: 60, top: 236, width: 960 });
    S.rise(card, P.start + 0.12, { dy: 120, sound: "pop" });
    [...card.querySelectorAll(".r")].forEach((r, i) => S.rise(r, S.at("price", "month") + i * 0.2, { dy: 24, dur: 0.3, sound: "tick", gain: 0.7 }));

    // ---------- 6. Ask them tonight ----------
    const Q = S.scene(S.at("ask") - 0.3, S.at("end") - 0.2, "sky-dusk");
    S.iris(Q, 540, 800);
    room(Q, { wall: "#5b4bb5", win: { x: 370, y: 270, w: 340, h: 380 }, lamp: false });
    const l = Q.person("nan", { x: 300, y: 1660, s: 1.6, turn: 0.7, lookX: 0.9, smile: 16, seed: 0.3 });
    const r = Q.person("priya", { x: 790, y: 1640, s: 1.6, turn: -0.7, lookX: -0.9, smile: 14, seed: 1.7 });
    const say = Q.html(`<div class="bubble tight" style="font-size:66px;font-weight:800;border-radius:60px 60px 60px 14px;padding:36px 48px">What's our word?</div>`, { left: 120, top: 700 });
    S.pop(say, S.at("ask", "what's") - 0.05, { sound: "pop" });
    tl.to(r.p, { happy: 1, smile: 24, open: 0.5, headRot: 6, duration: 0.25 }, S.at("ask", "word") + 0.1).to(l.p, { happy: 1, smile: 24, headRot: -4, duration: 0.25 }, S.at("ask", "word") + 0.3);

    S.ending(S.at("end") - 0.2, { line: "Look out for each&nbsp;other.", small: "The family plan opens 1 March 2027", cta: "What's your family's word?", people: ["dad", "nan", "priya", "tom", "grandad"] });
    S.mood("hush", 0); S.mood("tense", S.at("clone", "accident") - 0.2); S.mood("sneaky", B.start); S.mood("warm", S.at("cant") - 0.25); S.mood("hush", S.end("nan2") - 0.1); S.mood("sneaky", fl); S.mood("bright", bye + 0.15); S.mood("warm", S.at("ask") - 0.3); S.mood("end", S.at("end") - 0.2);
  },
};
