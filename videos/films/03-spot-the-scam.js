import { rooftops, room } from "../kit/sets.js";

// Film 3: Spot the Scam. Beat the practice scammer, and why practice matters.
const DRILLS = [["🙋‍♀️", "New number"], ["📦", "Parcel fee"], ["💷", "Tax refund"], ["🏦", "Bank call"], ["📺", "Failed payment"], ["💌", "Romance"], ["📈", "Investment"], ["💼", "Easy job"], ["🚲", "Keen buyer"], ["💡", "Energy refund"]];
export default {
  title: "Go on. Beat this scammer.",
  tail: 4,
  lines: [
    { id: "go", say: "Go on. *Beat* this scammer." },
    { id: "only", say: "It's only practice. The scammer's an AI, / and it reacts to everything you type.", gap: 0.5 },
    { id: "ask", say: "Ask it the right question...", gap: 1.5 },
    { id: "squirm", say: "and watch it *squirm.*", gap: 0.25 },
    { id: "this", say: "This is *Spot* *the* *Scam.* / Ten drills, on a practice phone.", gap: 2.0 },
    { id: "parcel", say: "A parcel with a fee.", gap: 0.45 },
    { id: "bank", say: "A bank that rings you up.", gap: 0.28 },
    { id: "friend", say: "A new friend, who needs a favour.", gap: 0.28 },
    { id: "caught", say: "Get caught, and nothing's lost. / You see exactly how it was done.", gap: 0.55 },
    { id: "real", say: "Because when the real one comes, / you don't want it to be your *first.*", gap: 0.8 },
    { id: "end", say: "Your first drill is free. It takes about three minutes.", gap: 1.0, cap: false },
  ],
  build(S) {
    const { tl } = S;

    // ---------- 1. The chat ----------
    const A = S.scene(0, S.at("this") - 0.25, "sky-dusk");
    A.stars(40, 700);
    A.street({ y: 1960, k: 3, n: 4, x: -60 });
    const it = A.angler({ x: 560, y: 690, s: 1.12, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0.1, eye: 0.7, angry: 0.7 });
    const ph = S.phone(A, { x: 540, y: 470, w: 910, h: 830, title: "Practice" });
    ph.screen.style.justifyContent = "flex-end"; ph.screen.style.gap = "22px";
    tl.fromTo(A.cam, { z: 1.3, y: 620 }, { z: 1, y: 960, duration: 1.0, ease: "power3.inOut" }, 0.55);
    S.sfx("hit", 0.02, 0.6);
    ph.screen.innerHTML = `<div class="bubble tight">Hiya, it's me! Dropped my phone in the sink, so this is my new number</div>`;
    S.sfx("receive", 0.05, 0.7);
    S.dots(ph.screen, S.at("only") + 0.1, 0.6, true);
    S.msg(ph.screen, S.at("only") + 0.7, "Oh no! Who's this?", true);
    S.dots(ph.screen, S.at("only") + 1.4, 0.7);
    S.msg(ph.screen, S.at("only") + 2.1, "Guess who 😄 Are you busy? I need a quick favour");
    tl.to(it.p, { look: 0.6, head: 6, duration: 0.3 }, S.at("only") + 1.4).to(it.p, { look: 0, head: 0, duration: 0.3 }, S.at("only") + 2.3);
    const q = S.at("ask", "right") + 0.1;
    S.dots(ph.screen, S.at("ask") - 0.3, q - S.at("ask") + 0.3, true);
    S.sfx("type", S.at("ask") - 0.25, 1); S.sfx("type", S.at("ask") + 0.25, 1);
    S.msg(ph.screen, q, "What was our first dog called?", true);
    // It has no idea.
    tl.to(it.p, { wide: 1, eye: 1.25, angry: 0, duration: 0.15 }, q + 0.35);
    const sq = S.at("squirm");
    S.dots(ph.screen, q + 0.75, sq + 0.95 - q - 0.75);
    [0, 1, 2, 3].forEach((i) => tl.to(it.p, { look: i % 2 ? 1.1 : -1.1, head: i % 2 ? 7 : -7, duration: 0.16 }, q + 0.9 + i * 0.34));
    tl.to(it.p, { x: "+=9", duration: 0.05, yoyo: true, repeat: 19, ease: "none" }, sq);
    S.msg(ph.screen, sq + 0.95, "why are you quizzing me 😂");
    [[330, 210], [800, 260], [700, 160]].forEach(([x, y], i) => { const d = A.html(`<svg width="44" height="60" viewBox="0 0 44 60"><path d="M22 2C34 24 42 32 42 42a20 18 0 0 1 -40 0C2 32 10 24 22 2Z" fill="#a9d8ff"/></svg>`, { left: x, top: y }); tl.fromTo(d, { opacity: 0, y: 0 }, { opacity: 1, y: 30, duration: 0.2 }, sq + i * 0.22).to(d, { y: 170, opacity: 0, duration: 0.6, ease: "power1.in" }, sq + 0.25 + i * 0.22); });
    const won = A.html(`<div class="verdict green" style="border:7px solid #166534;justify-content:center"><div style="font-size:100px;line-height:1">🎉</div><div><b style="font-size:62px">You spotted the scam, so you win!</b></div></div>`, { left: 70, top: 1010, width: 940 });
    const w = sq + 1.95;
    S.pop(won, w, { sound: "win", from: 0.6 });
    tl.to(it.p, { y: "+=420", duration: 0.45, ease: "back.in(1.4)" }, w + 0.15).to(it.p, { o: 0, duration: 0.12 }, w + 0.42);
    S.sfx("poof", w + 0.35, 0.6);

    // ---------- 2. Ten drills ----------
    const B = S.scene(S.at("this") - 0.25, S.at("parcel") - 0.12, "sky-dusk");
    S.push(B, "up");
    B.el.firstElementChild.style.background = "linear-gradient(115deg,#1e3a9e,#3d2aa3 45%,#6322b8)";
    const h = B.html(`<div class="big" style="font-size:136px;white-space:nowrap">Spot the Scam</div>`, { left: 66, top: 222, width: 980 });
    S.rise(h, S.at("this") - 0.1);
    DRILLS.forEach(([e, t], i) => {
      const c = B.html(`<div style="display:flex;align-items:center;gap:22px;border-radius:38px;background:#fff;height:156px;padding:0 24px;font-size:42px;font-weight:800;line-height:1.05;letter-spacing:-.01em;box-shadow:0 18px 40px rgb(10 6 50 / .3)"><span style="font-size:76px;line-height:1">${e}</span>${t}</div>`, { left: 62 + (i % 2) * 484, top: 410 + Math.floor(i / 2) * 176, width: 470 });
      S.pop(c, S.at("this", "spot") + 0.1 + i * 0.11, { sound: "pop", gain: 0.4, from: 0.6, dur: 0.35 });
    });

    // ---------- 3. Three of them ----------
    const P = S.scene(S.at("parcel") - 0.12, S.at("bank") - 0.12, "sky-dusk");
    room(P, { wall: "#b85a86", win: { x: 70, y: 700, w: 330, h: 420 }, lamp: { x: 900, y: 660 } });
    const zoe = P.person("zoe", { x: 560, y: 1650, s: 1.95, lookX: -0.2, lookY: -1, rx: 100, ry: -100, phone: 1, glow: 0.8, smile: 10, browY: 0.8, seed: 0.6 });
    const m1 = P.html(`<div class="bubble tight" style="font-size:52px;width:820px"><b>Larkway Parcels:</b> we missed you! Pay £1.45 to rebook: <span class="link">larkway-redeliver.example</span></div>`, { left: 110, top: 250 });
    S.pop(m1, P.start + 0.08, { sound: "receive", from: 0.7 });
    tl.to(zoe.p, { lid: 0.6, browTilt: -0.7, browY: 0.1, smile: -2, headRot: -6, duration: 0.25 }, S.at("parcel", "fee") - 0.05);

    const K = S.scene(S.at("bank") - 0.12, S.at("friend") - 0.12, "sky-dusk");
    K.el.firstElementChild.style.background = "linear-gradient(#1e3a8a,#3730a3 50%,#5b21b6)";
    const call = K.html(`<div style="text-align:center;color:#fff"><p style="font-size:44px;font-weight:650;color:#cfc6ff">Practice call</p><div class="av" style="width:290px;height:290px;margin:56px auto 0;border-radius:50%;background:#6d28d9;display:grid;place-items:center;font-size:150px;font-weight:800">H</div><p style="font-size:88px;font-weight:800;margin-top:48px;line-height:1">Halden Bank</p><p style="font-size:46px;font-weight:600;margin-top:20px;color:#e6e3ff">is calling…</p><div style="display:flex;justify-content:space-around;margin-top:96px">${[["#b91c1c", 135], ["#166534", 0]].map(([c, r]) => `<span style="width:170px;height:170px;border-radius:50%;background:${c};display:grid;place-items:center"><svg width="92" height="92" viewBox="0 0 24 24" style="rotate:${r}deg"><path d="M6.6 10.8a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1 11.400 11.400 0 0 0 .6 3.600 1 1 0 0 1-.25 1Z" fill="#fff"/></svg></span>`).join("")}</div></div>`, { left: 90, top: 250, width: 900 });
    tl.fromTo(call.querySelector(".av"), { boxShadow: "0 0 0 0px rgba(255,255,255,.4)" }, { boxShadow: "0 0 0 90px rgba(255,255,255,0)", duration: 0.9, repeat: 2, ease: "power1.out" }, K.start);
    tl.fromTo(call, { rotation: -1.2 }, { rotation: 1.2, duration: 0.06, yoyo: true, repeat: 21, ease: "none" }, K.start).to(call, { rotation: 0, duration: 0.1 }, K.start + 1.35);
    S.sfx("ring", K.start, 0.7);

    const R = S.scene(S.at("friend") - 0.12, S.at("caught") - 0.2, "sky-dusk");
    room(R, { wall: "#3f6fb5", win: { x: 680, y: 700, w: 330, h: 420 }, lamp: { x: 330, y: 640 } });
    const dad = R.person("dad", { x: 520, y: 1650, s: 1.95, lookX: 0.1, lookY: -0.9, smile: 18, rx: 100, ry: -100, phone: 1, glow: 0.8, seed: 2.6 });
    const m2 = R.html(`<div class="bubble tight" style="font-size:52px;width:760px"><b>Ellis:</b> 3 weeks of chatting to you, best of my year 💜</div>`, { left: 110, top: 210 });
    const m3 = R.html(`<div class="bubble tight" style="font-size:52px;width:700px">Could you help me with something small?</div>`, { left: 110, top: 450 });
    S.pop(m2, R.start + 0.08, { sound: "receive", from: 0.7 }); S.pop(m3, S.at("friend", "needs") - 0.05, { sound: "receive", from: 0.7 });
    tl.to(dad.p, { browY: 0.4, browTilt: 0.8, smile: 0, headRot: 6, duration: 0.3 }, S.at("friend", "needs") + 0.1);

    // ---------- 4. How it was done ----------
    const E = S.scene(S.at("caught") - 0.2, S.at("real") - 0.3, "sky-dusk");
    S.push(E, "left");
    E.stars(40, 600);
    E.street({ y: 1960, k: 3, n: 4, x: -200 });
    const card = E.html(`<div class="card"><h2 style="font-size:70px">The scammer got you this time. Here's how they did it.</h2><div class="rows" style="display:grid;gap:26px;margin-top:40px;font-size:50px;font-weight:750;line-height:1.14">${["Someone close to you, on a number you don't know", "They never said their own name", "A rush to get money from you"].map((x, i) => `<div style="display:flex;align-items:center;gap:26px"><span class="tag ${["t-violet", "t-blue", "t-red"][i]}" style="margin:0;flex:none;width:80px;height:80px;font-size:44px">${i + 1}</span>${x}</div>`).join("")}</div></div>`, { left: 60, top: 240, width: 960 });
    S.pop(card, E.start + 0.12, { sound: "page", from: 0.85 });
    [...card.querySelectorAll(".rows > div")].forEach((r, i) => S.rise(r, S.at("caught", "nothing's") + i * 0.5, { dy: 30, sound: "mark", gain: 0.8, dur: 0.3 }));
    const lesson = E.html(`<div style="border-radius:50px;background:linear-gradient(115deg,#1e3a9e,#6322b8);color:#fff;padding:38px 50px;font-size:52px;font-weight:800;line-height:1.14;box-shadow:0 30px 70px rgb(10 6 50 / .4)"><span style="display:block;font-size:38px;color:#fcd34d;margin-bottom:8px">The lesson</span>If someone has a "new number", ring the old one.</div>`, { left: 60, top: 1010, width: 960 });
    S.rise(lesson, S.at("caught", "done") - 0.35, { sound: "pop", dy: 80 });

    // ---------- 5. The real one ----------
    const Z = S.scene(S.at("real") - 0.3, S.at("end") - 0.2, "sky-dusk");
    S.iris(Z, 540, 800);
    const z = rooftops(Z);
    Object.assign(z.angler.p, { look: 0.7, eye: 0.7, rod: -34 });
    const l = Z.line(z.angler, { x: 330, y: 560, s: 1.05, dx: -260, dy: 100, swing: 0.8, baitS: 1 }, `<div class="bubble tight" style="width:470px;font-size:42px">Hi, it's me! New number x</div>`);
    tl.to(l.h, { y: 900, duration: 0.9, ease: "bounce.out" }, S.at("real", "real") - 0.1);
    S.sfx("reel", S.at("real", "real") - 0.1, 0.6);
    const tom = Z.person("tom", { x: 640, y: 2350, s: 1.65, turn: -0.5, lookX: -0.9, lookY: -0.4, lid: 0.7, browTilt: -0.5, smile: 6, seed: 1.1, lx: -60, ly: -40, rx: 60, ry: -44 });
    tl.to(tom.p, { y: 1650, duration: 0.55, ease: "back.out(1.3)" }, S.at("real", "you") - 0.2);
    tl.to(tom.p, { smile: 20, browY: 0.7, browTilt: 0, lookX: 0, lookY: 0, turn: 0, happy: 0, duration: 0.25 }, S.at("real", "first") - 0.05);
    tl.to(z.angler.p, { wide: 0.9, eye: 1.2, head: 9, lean: 6, duration: 0.25 }, S.at("real", "first") + 0.1);
    tl.to(Z.cam, { x: 560, y: 1000, z: 1.07, duration: 2.6, ease: "sine.inOut" }, Z.start);

    S.ending(S.at("end") - 0.2, { line: "Practise on ours, before&nbsp;you meet theirs.", small: "Your first drill is free. About 3 minutes.", people: ["mum", "tom", "nan", "zoe", "dad"] });
    S.mood("sneaky", 0); S.mood("hush", q + 0.35); S.mood("sneaky", sq); S.mood("bright", w - 0.02); S.mood("sneaky", S.at("parcel") - 0.12); S.mood("bright", S.at("caught") - 0.2); S.mood("tense", S.at("real") - 0.3); S.mood("end", S.at("end") - 0.2);
  },
};
