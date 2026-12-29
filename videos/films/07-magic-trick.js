import { rooftops, room, family, FAMILY } from "../kit/sets.js";

// Film 7: why Hookline is different. A scam is a trick, and everybody else only tells you to be careful.
export default {
  title: "A scam is just a magic trick",
  tail: 4,
  lead: 1.2,
  lines: [
    { id: "trick", say: "A scam is just a *magic* *trick.*" },
    { id: "here", say: "You're looking over *here...*", gap: 0.55 },
    { id: "there", say: "and it's happening over *there.*", gap: 0.3 },
    { id: "nobody", say: "And nobody ever showed you how it's done.", gap: 0.75 },
    { id: "never", say: "So it was never / that you weren't clever enough. / You just hadn't *seen* *the* *trick.*", gap: 0.55 },
    { id: "careful", say: "Everybody tells you to be careful. / Hookline shows you *how.*", gap: 0.6 },
    { id: "check", say: "*Check* a message, / and see what gave it away.", gap: 0.65 },
    { id: "practise", say: "*Practise* on an AI scammer, / until saying no feels easy.", gap: 0.4 },
    { id: "learn", say: "*Learn* this week's tricks, every Monday.", gap: 0.4 },
    { id: "bring", say: "And bring the whole *family.*", gap: 0.4 },
    { id: "once", say: "Because once you know / how a trick's done...", gap: 0.7 },
    { id: "again", say: "it's never quite magic again.", gap: 0.9 },
    { id: "end", say: "Hookline. Know a hook when you see one.", gap: 1.35, cap: false },
  ],
  build(S) {
    const { tl } = S;
    // A stage: curtains, a spotlight and boards. The curtains part at `open`.
    const theatre = (sc, { open, w = 1080 } = {}) => {
      const g = sc.g();
      g.innerHTML = `<defs><linearGradient id="cur" x2="1"><stop stop-color="#5a1236"/><stop offset=".25" stop-color="#a5385a"/><stop offset=".5" stop-color="#6d1840"/><stop offset=".75" stop-color="#b84468"/><stop offset="1" stop-color="#5a1236"/></linearGradient><linearGradient id="beam" x2="0" y2="1"><stop stop-color="#ffe9c4" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9c4" stop-opacity=".12"/></linearGradient><radialGradient id="pool"><stop stop-color="#ffe9c4" stop-opacity=".85"/><stop offset="1" stop-color="#ffe9c4" stop-opacity="0"/></radialGradient></defs>
        <rect x="-300" y="-300" width="1700" height="2600" fill="#17124a"/><rect x="-300" y="-300" width="1700" height="1860" fill="#241c66"/>
        <path d="M-300 1500H1400V2400H-300Z" fill="#4a2b63"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${540 + (i - 2.5) * 260} 1500L${540 + (i - 2.5) * 460} 2400" stroke="#341d49" stroke-width="7"/>`).join("")}<path d="M-300 1500H1400" stroke="#7a47a0" stroke-width="10"/>`;
      return g;
    };
    const curtains = (sc) => {
      const g = sc.g();
      const half = (d) => `<g class="c${d}">${[0, 1, 2, 3].map((i) => `<path d="M${d > 0 ? 540 + i * 150 : 540 - (i + 1) * 150} -200h150v1720q-75 56 -150 0Z" fill="url(#cur)"/>`).join("")}</g>`;
      g.innerHTML = half(-1) + half(1) + `<path d="M-60 -200H1140V${190}${[0, 1, 2, 3, 4, 5].map(() => `q-100 90 -200 0`).join("")}Z" fill="#8c2a4e"/><path d="M1140 190${[0, 1, 2, 3, 4, 5].map(() => `q-100 90 -200 0`).join("")}" fill="none" stroke="#ffd3a0" stroke-width="12"/>`;
      return [...g.querySelectorAll("g")];
    };
    const spot = (sc, x, y, w = 330) => { const g = sc.g(); g.innerHTML = `<path d="M-50 -1700L50 -1700L${w} 0L${-w} 0Z" fill="url(#beam)" opacity=".55"/><ellipse rx="${w}" ry="${w * 0.2}" fill="url(#pool)"/>`; g.setAttribute("transform", `translate(${x} ${y})`); return g; };

    // ---------- 1. Curtain up ----------
    const A = S.scene(0, S.at("never") - 0.3, "sky-night");
    theatre(A);
    const sp = { x: 540, y: 1600 }, light = spot(A, 540, 1600, 360);
    S.tick((t) => { if (t < A.until) light.setAttribute("transform", `translate(${sp.x} ${sp.y}) `); });
    const mag = A.angler({ x: 540, y: 1330, s: 1.5, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0, eye: 0.7, angry: 0.4 });
    // His other hand, and what it's really doing.
    const wallet = A.g(); wallet.innerHTML = `<g><rect x="-95" y="-60" width="190" height="120" rx="18" fill="#7a4a2c"/><path d="M-95 -14H95" stroke="#5e371f" stroke-width="8"/><rect x="-60" y="-92" width="130" height="70" rx="8" fill="#0f8f8a"/><text x="5" y="-46" font-family="Hyper" font-size="40" font-weight="800" fill="#fff" text-anchor="middle">£</text><rect x="-95" y="-24" width="190" height="84" rx="16" fill="#8f5a37"/><circle cx="62" cy="16" r="13" fill="#ffd3a0"/></g>`;
    const wp = { x: 860, y: 1480, o: 0, rot: 0 };
    const thread = A.g(); thread.innerHTML = `<path fill="none" stroke="#e6e3ff" stroke-width="4"/>`;
    S.tick((t) => { if (t >= A.until) return; wallet.setAttribute("transform", `translate(${wp.x} ${wp.y}) rotate(${wp.rot})`); wallet.setAttribute("opacity", wp.o); thread.firstChild.setAttribute("d", `M640 ${1180}Q${(640 + wp.x) / 2} ${1180 + 180} ${wp.x - 60} ${wp.y - 70}`); thread.setAttribute("opacity", wp.o); });
    const prize = A.html(`<div style="width:430px;text-align:center;border-radius:46px;background:linear-gradient(#fff1dc,#ffb48f);color:#1b1650;padding:38px 26px;font-weight:800;box-shadow:0 0 120px rgb(255 220 120 / .7)"><div style="font-size:60px;line-height:1">🎁</div><div style="font-size:62px;line-height:1.02;margin-top:12px">You've won!</div><div style="font-size:40px;font-weight:650;margin-top:10px">Only 2 minutes left</div></div>`, { left: 60, top: 560 });
    const cur = curtains(A);
    const intro = A.html(`<div class="big" style="font-size:150px;text-align:center;text-shadow:0 8px 40px rgb(40 0 30 / .6)">Want to see a trick?</div>`, { left: 90, top: 560, width: 900 });
    tl.to(intro, { opacity: 0, scale: 1.12, duration: 0.25 }, 0.55);
    tl.to(cur[0], { x: -560, duration: 1.05, ease: "power2.inOut" }, 0.5).to(cur[1], { x: 560, duration: 1.05, ease: "power2.inOut" }, 0.5);
    S.sfx("whoosh", 0.5, 0.8); S.sfx("light", 1.05, 0.9);
    tl.fromTo(light, { opacity: 0 }, { opacity: 1, duration: 0.15 }, 1.05);
    tl.fromTo(mag.p, { head: 24, lean: 8 }, { head: 0, lean: 0, duration: 0.6, ease: "back.out(1.6)" }, S.at("trick", "magic") - 0.3);
    const here = S.at("here", "here") - 0.1;
    S.pop(prize, here, { sound: "chime", from: 0.1 });
    tl.to(sp, { x: 280, duration: 0.45, ease: "power2.inOut" }, S.at("here") - 0.05);
    tl.to(mag.p, { look: 1, head: -6, x: 600, duration: 0.4 }, S.at("here") - 0.05);
    [[70, 480], [480, 520], [40, 900], [500, 880]].forEach(([x, y], i) => { const st = A.html(`<svg width="70" height="70" viewBox="0 0 24 24"><path d="M12 1l2.600 8.400L23 12l-8.400 2.600L12 23l-2.600-8.400L1 12l8.400-2.600Z" fill="#ffe9c4"/></svg>`, { left: x, top: y }); tl.fromTo(st, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.25, yoyo: true, repeat: 5, repeatDelay: 0.12 }, here + 0.1 + i * 0.13); });
    const there = S.at("there", "there") - 0.25;
    tl.set(wp, { o: 1 }, S.at("there") - 0.1).to(wp, { x: 830, y: 1090, rot: -14, duration: 1.1, ease: "power1.inOut" }, S.at("there")).to(sp, { x: 830, duration: 0.18, ease: "power3.out" }, there);
    S.sfx("reel", S.at("there"), 0.4); S.sfx("light", there, 0.8);
    tl.to(mag.p, { look: -0.9, wide: 1, eye: 1.25, angry: 0, head: 8, duration: 0.14 }, there + 0.1);
    tl.to(prize, { opacity: 0.35, scale: 0.92, duration: 0.2 }, there);
    const nb = S.at("nobody");
    tl.to(sp, { x: 540, duration: 0.5 }, nb).to(prize, { opacity: 0, y: 60, duration: 0.25 }, nb + 0.05).to(wp, { y: 1480, o: 0, duration: 0.4 }, nb + 0.1);
    tl.to(mag.p, { x: 540, look: 0, wide: 0, eye: 0.6, angry: 0.8, head: 0, duration: 0.4 }, nb + 0.1);
    const secret = A.onTop(`<div class="big" style="font-size:128px;text-align:center">How's it done?</div>`, { left: 40, top: 330, width: 1000 });
    S.rise(secret, nb + 0.45, { dy: 40 });
    tl.to(mag.p, { head: -10, duration: 0.16, yoyo: true, repeat: 3, ease: "sine.inOut" }, S.at("nobody", "showed"));
    tl.to(cur[0], { x: 0, duration: 0.5, ease: "power2.in" }, S.at("never") - 0.75).to(cur[1], { x: 0, duration: 0.5, ease: "power2.in" }, S.at("never") - 0.75);
    S.sfx("thud", S.at("never") - 0.28, 0.6);

    // ---------- 2. It was never you ----------
    const B = S.scene(S.at("never") - 0.3, S.at("careful") - 0.3, "sky-dusk");
    S.fade(B, 0.35);
    room(B, { wall: "#5b4bb5", win: { x: 690, y: 300, w: 310, h: 410 }, lamp: false });
    const nan = B.person("nan", { x: 540, y: 1650, s: 1.95, smile: -7, browTilt: 1, browY: 0.4, lookY: 0.9, lx: -46, ly: 30, rx: 46, ry: 30, seed: 1.4 });
    const up = S.at("never", "seen");
    tl.to(nan.p, { lookY: 0, browTilt: 0.4, smile: 2, duration: 0.5 }, S.at("never", "weren't")).to(nan.p, { smile: 20, browTilt: 0, browY: 0.9, headRot: -4, duration: 0.35 }, up);
    const idea = B.html(`<svg width="190" height="230" viewBox="0 0 38 46" style="overflow:visible"><circle cx="19" cy="17" r="32" fill="url(#lampglow)"/><path d="M19 3a14 14 0 0 1 8 25.500c-1.500 1.200-2 2.500-2 4.500H13c0-2-.5-3.300-2-4.500A14 14 0 0 1 19 3Z" fill="#ffe2a8"/><path d="M13.500 36h11M14.500 40h9" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/></svg>`, { left: 445, top: 560 });
    S.pop(idea, up, { sound: "light", gain: 1 });
    tl.fromTo(B.cam, { z: 1.14, y: 1040 }, { z: 1, y: 960, duration: 3.2, ease: "sine.inOut" }, B.start);

    // ---------- 3. Careful of what? ----------
    const C = S.scene(S.at("careful") - 0.3, S.at("check") - 0.25, "sky-dusk");
    S.push(C, "up");
    C.stars(30, 500); C.street({ y: 1960, k: 3, n: 4, x: -60 });
    const signs = [["Be careful!", 110, 260, -5], ["Stay alert!", 470, 470, 4], ["Watch out!", 130, 690, -3], ["Be careful!", 440, 900, 5]].map(([t, x, y, r], i) => {
      const e = C.html(`<div style="border:10px solid #fff;border-radius:34px;background:#5b4bb5;color:#fff;font-size:76px;font-weight:800;padding:26px 46px;white-space:nowrap">${t}</div>`, { left: x, top: y });
      tl.set(e, { rotation: r }, 0); S.pop(e, S.at("careful") + i * 0.24, { sound: "pop", gain: 0.5 }); return e;
    });
    const how = S.at("careful", "hookline");
    signs.forEach((e, i) => tl.to(e, { y: 1500, rotation: "+=40", duration: 0.55, ease: "power2.in" }, how - 0.12 + i * 0.05));
    S.sfx("whoosh", how - 0.1, 0.7);
    const word = C.html(`<div class="big" style="text-align:center;font-size:${S.nameSize(190)}">${S.brand.name}</div>`, { left: 0, top: 480, width: 1080 });
    const word2 = C.html(`<div class="big" style="text-align:center;font-size:118px;color:#ffd3a0">shows you how</div>`, { left: 0, top: 700, width: 1080 });
    S.rise(word, how + 0.05, { dy: 90, sound: "hit" }); S.rise(word2, S.at("careful", "shows"), { dy: 60 });

    // ---------- 4. Four ways, one after another ----------
    const quick = (id, next, wall, n, title) => {
      const sc = S.scene(S.at(id) - 0.25, next, "sky-dusk");
      S.push(sc, "left", 0.38);
      sc.el.firstElementChild.style.background = wall;
      const h = sc.html(`<div class="big" style="font-size:150px">${title}</div>`, { left: 70, top: 212, width: 980 });
      S.rise(h, S.at(id) - 0.12, { dy: 60, sound: "pop" });
      return sc;
    };
    const Q1 = quick("check", S.at("practise") - 0.25, "linear-gradient(160deg,#1e3a9e,#5b21b6)", 1, "Check it");
    const p1 = S.phone(Q1, { x: 540, y: 410, w: 860, h: 640, title: "The message you checked" });
    p1.screen.innerHTML = `<div class="bubble" style="font-size:50px;line-height:1.55"><b>Halden Bank:</b> someone is <span class="mark t-red">taking your money right now.</span> <span class="mark t-violet">Move it to a safe account</span></div>`;
    p1.screen.querySelectorAll(".mark").forEach((m, i) => S.mark(m, S.at("check", "see") - 0.35 + i * 0.4));
    const v1 = Q1.html(S.verdict("scam", "This looks like a scam", "Don't click, call or reply."), { left: 70, top: 1000, width: 940 });
    S.pop(v1, S.at("check", "gave") - 0.1, { sound: "stamp", from: 1.2, dur: 0.28 });

    const Q2 = quick("practise", S.at("learn") - 0.25, "linear-gradient(160deg,#5b21b6,#a5385a)", 2, "Practise it");
    const p2 = S.phone(Q2, { x: 540, y: 410, w: 860, h: 880, title: "Practice" });
    p2.screen.style.justifyContent = "flex-end";
    S.msg(p2.screen, S.at("practise") + 0.05, "Hi, it's the fraud team. Can you read me the code we just sent?");
    S.msg(p2.screen, S.at("practise", "until") - 0.35, "No. I'll ring my bank myself.", true);
    S.msg(p2.screen, S.at("practise", "saying") + 0.05, "But there's no time!");
    S.msg(p2.screen, S.at("practise", "easy") - 0.2, "Still no 😊", true);

    const Q3 = quick("learn", S.at("bring") - 0.25, "linear-gradient(160deg,#1d1a63,#7a47b4)", 3, "Learn it");
    ["Fake calls from your bank's fraud team", "Messages about your hotel booking", "Fake shops in the January sales"].forEach((t, i) => S.pop(Q3.html(`<div class="note" style="font-size:54px;padding:38px 42px 38px 32px;width:940px"><span class="blip is-now" style="position:static;translate:none;width:110px;height:110px;font-size:60px;flex:none;box-shadow:none">${i + 1}</span>${t}</div>`, { left: 70, top: 440 + i * 224 }), S.at("learn", "this") - 0.1 + i * 0.26, { sound: "pop", gain: 0.6 }));
    const cap3 = Q3.html(`<p style="font-size:46px;font-weight:700;color:#ffd3a0">Scam Radar, every Monday</p>`, { left: 78, top: 1140 });
    S.rise(cap3, S.at("learn", "monday") - 0.2, { dy: 20 });

    const Q4 = S.scene(S.at("bring") - 0.25, S.at("once") - 0.3, "sky-dusk");
    S.push(Q4, "left", 0.38);
    Q4.stars(30, 400); Q4.street({ y: 1500, k: 2.6, n: 4, x: -200 });
    const hs = family(Q4, { x: 98, y: 236, k: 1.84, people: FAMILY });
    [4, 1, 0, 2, 5, 3].forEach((i, k) => hs.home(i, S.at("bring") - 0.05 + k * 0.17));
    hs.lampOn(S.at("bring", "family") + 0.2);
    [0, 3, 5].forEach((i) => tl.to(hs.who[i].person.p, { rx: 150, ry: -330, happy: 1, duration: 0.3 }, S.at("bring", "family")).to(hs.who[i].person.p, { rx: 185, duration: 0.16, yoyo: true, repeat: 5 }, S.at("bring", "family") + 0.3));

    // ---------- 5. The same trick again, for people who know it ----------
    const Z = S.scene(S.at("once") - 0.3, S.at("end") - 0.2, "sky-night");
    theatre(Z);
    spot(Z, 540, 1240, 330);
    const m2 = Z.angler({ x: 540, y: 1000, s: 1.12, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0, eye: 0.7, angry: 0.4 });
    const z2 = Z.html(`<div style="width:340px;text-align:center;border-radius:40px;background:linear-gradient(#fff1dc,#ffb48f);color:#1b1650;padding:28px 20px;font-weight:800;box-shadow:0 0 120px rgb(255 220 120 / .6)"><div style="font-size:48px;line-height:1">🎁</div><div style="font-size:52px;line-height:1.02;margin-top:8px">You've won!</div></div>`, { left: 70, top: 500 });
    const cz = curtains(Z);
    tl.to(cz[0], { x: -560, duration: 0.8, ease: "power2.inOut" }, Z.start + 0.02).to(cz[1], { x: 560, duration: 0.8, ease: "power2.inOut" }, Z.start + 0.02);
    S.sfx("whoosh", Z.start, 0.6);
    S.pop(z2, S.at("once", "trick's") - 0.2, { sound: "chime", from: 0.1, gain: 0.5 });
    // The front row: they've seen it before.
    const row = ["mum", "grandad", "nan", "tom"].map((c, i) => Z.person(c, { x: 135 + i * 270, y: 2500, s: 1.02, smile: 6, lid: 0.72, browTilt: -0.4, lookY: -0.8, lookX: [0.7, 0.2, -0.2, -0.7][i], lx: 40, ly: 10, rx: -40, ry: 20, seed: i * 1.7 }));
    row.forEach((p, i) => tl.to(p.p, { y: 1740 + (i % 2) * 24, duration: 0.5, ease: "back.out(1.3)" }, S.at("once") + 0.1 + i * 0.09));
    const seen = S.at("again") - 0.55;
    row.forEach((p, i) => {
      const b = Z.html(`<div style="width:236px;text-align:center;border-radius:26px;background:#fff;color:#1b1650;font-size:46px;font-weight:800;line-height:1.02;padding:22px 10px;box-shadow:0 18px 40px rgb(0 0 0 / .4)">${["Seen it", "Trick!", "Nice try", "Seen it"][i]}</div>`, { left: 135 + i * 270 - 118, top: 1185 + (i % 2) * 24 });
      tl.fromTo(b, { y: 340, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "back.out(1.5)" }, seen + i * 0.13);
      tl.to(p.p, { lx: -122, ly: -372, rx: 122, ry: -372, happy: i % 2, smile: 18, duration: 0.35 }, seen + i * 0.13);
      S.sfx("pop", seen + i * 0.13, 0.5);
    });
    tl.to(m2.p, { wide: 1, eye: 1.3, angry: 0, head: 10, duration: 0.15 }, seen + 0.3);
    tl.to(m2.p, { x: 620, duration: 0.1, yoyo: true, repeat: 1 }, seen + 0.35);
    tl.to(z2, { y: 700, rotation: 40, opacity: 0, duration: 0.5, ease: "power2.in" }, seen + 0.45);
    const bow = S.at("again", "magic");
    tl.to(m2.p, { x: 1500, lean: 10, duration: 0.65, ease: "power2.in" }, bow - 0.1); S.sfx("whoosh", bow, 0.5); S.sfx("poof", bow + 0.45, 0.6);
    // The captions sit where the row's faces are, so lift them for this scene.
    S.capAt(S.at("once") - 0.1, S.at("end") - 0.2, 214);

    S.ending(S.at("end") - 0.2, { line: "Know a hook when you&nbsp;see&nbsp;one.", people: ["tom", "mum", "nan", "grandad", "amina"] });
    S.mood("sneaky", 0); S.mood("hush", there); S.mood("sneaky", nb); S.mood("warm", S.at("never") - 0.3); S.mood("tense", S.at("careful") - 0.3); S.mood("bright", how - 0.05); S.mood("sneaky", S.at("once") - 0.3); S.mood("bright", bow); S.mood("end", S.at("end") - 0.2);
  },
};
