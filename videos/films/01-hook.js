import { rooftops, room, family, FAMILY, scissors, cutLine, dish, WATER, tags } from "../kit/sets.js";

// Film 1: the main one. Somebody's fishing on your street; what Hookline is; know a hook when you see one.
export default {
  title: "Know a hook when you see one",
  tail: 4.2,
  lines: [
    { id: "fish", say: "Somebody's *fishing* on your street tonight." },
    { id: "bait", say: "The bait is a *message.*", gap: 0.35 },
    { id: "bank", say: "It looks like your bank.", gap: 0.4 },
    { id: "parcel", say: "Your parcel.", gap: 0.3 },
    { id: "child", say: "Your own child.", gap: 0.3 },
    { id: "once", say: "And it only has to catch you *once.*", gap: 0.45 },
    { id: "built", say: "So we built *Hookline.*", gap: 1.0 },
    { id: "sure", say: "Not sure about a message? *Check* it.", gap: 0.7 },
    { id: "secs", say: "In seconds, / you see what's wrong with it, / and what to do next.", gap: 0.5 },
    { id: "diff", say: "But here's what makes it different. You *practise.*", gap: 0.7 },
    { id: "ai", say: "An AI scammer messages / your practice phone, / and tries to catch you out.", gap: 0.3 },
    { id: "lost", say: "Get caught here, and you've lost nothing. You've learnt the *trick.*", gap: 0.5 },
    { id: "family", say: "Bring the family in, too. Six of you, one house, and a *safe* *word* only you know.", gap: 0.6 },
    { id: "radar", say: "And every Monday, / *Scam* *Radar* shows you / what's going round right now.", gap: 0.6 },
    { id: "next", say: "So the next time the bait drops,", gap: 0.8 },
    { id: "know", say: "you'll know a *hook* when you see one.", gap: 0.9 },
    { id: "end", say: "Hookline. Launches on the {1st|first} of March.", gap: 1.5, cap: false },
  ],
  build(S) {
    const { tl, v } = S;
    const V = (a, b) => S.v(a, b);

    // ---------- 1. The rooftops ----------
    const A = S.scene(0, S.at("bank") - 0.12, "sky-dusk");
    const a = rooftops(A);
    Object.assign(a.angler.p, { rod: -118, look: 0.6, eye: 0.75, lean: -4 });
    tl.fromTo(A.cam, V({ x: 700, y: 760, z: 1.5 }, { x: 1200, y: 330, z: 1.55 }), { ...V({ x: 540, y: 960, z: 1 }, { x: 960, y: 540, z: 1 }), duration: 2.1, ease: "power2.inOut" }, 0.25);
    tl.to(a.angler.p, { rod: -134, duration: 0.25 }, 0.3).to(a.angler.p, { rod: -32, lean: 5, duration: 0.24, ease: "power2.in" }, 0.58).to(a.angler.p, { rod: -40, lean: 0, duration: 0.6, ease: "elastic.out(1,.5)" }, 0.84);
    S.sfx("whoosh", 0.55, 0.8); S.sfx("reel", 0.85, 0.7);
    const bait = A.line(a.angler, { x: V(372, 925), y: V(560, 150), s: V(1.05, 0.95), swing: 0, bait: 0, dx: V(-290, -230), dy: 100, slack: 40 }, `<div class="bubble tight" style="width:${V(500, 420)}px;font-size:${V(42, 38)}px">Hi Mum, it's me 🙈<br>This is my new number</div>`);
    tl.to(bait.h, { y: V(860, 420), duration: 0.95, ease: "power2.in" }, 0.84).to(bait.h, { slack: 0, swing: 1, duration: 0.5 }, 1.7);
    tl.fromTo(bait.h, { baitS: 0 }, { baitS: 1, duration: 0.45, ease: "back.out(1.7)" }, S.at("bait")).set(bait.h, { bait: 1 }, S.at("bait") - 0.02);
    S.sfx("pop", S.at("bait"), 0.8); S.sfx("receive", S.at("bait", "message"), 0.7);
    tl.to(A.cam, { ...V({ x: 470, y: 1010, z: 1.22 }, { x: 990, y: 520, z: 1.16 }), duration: 1.5, ease: "sine.inOut" }, S.at("bait"));
    tl.to(a.angler.p, { head: 6, look: 1, eye: 0.6, duration: 0.5 }, S.at("bait") + 0.2);

    // ---------- 2. Three baits, three people ----------
    const near = [
      { id: "bank", next: "parcel", cast: "dad", wall: "#5b4bb5", text: "<b>Halden Bank:</b> £940 is leaving your account. Not you? Call us now", pose: { wide: 1, open: 0.35, mouthW: 15, smile: -4, browY: 1.2, browTilt: 0.7 } },
      { id: "parcel", next: "child", cast: "zoe", wall: "#b85a86", text: "<b>Larkway Parcels:</b> we missed you! Pay £1.45 to rebook 📦", pose: { smile: 12, browY: 0.8, browTilt: 0.2, rx: 96, ry: -110 } },
      { id: "child", next: null, cast: "nan", wall: "#3f6fb5", text: "Hi Mum, I'm in trouble. Please don't tell anyone x", pose: { browTilt: 1.1, browY: 0.9, smile: -9, lx: -40, ly: -70, rx: 40, ry: -70 } },
    ];
    near.forEach((n, i) => {
      const t0 = S.at(n.id) - 0.12, t1 = n.next ? S.at(n.next) - 0.12 : S.at("once") - 0.15;
      const sc = S.scene(t0, t1, "sky-dusk");
      room(sc, { wall: n.wall, win: V({ x: i % 2 ? 660 : 70, y: 700, w: 340, h: 440 }, { x: i % 2 ? 1560 : 1500, y: 130, w: 300, h: 400 }), lamp: V({ x: i % 2 ? 180 : 920, y: 690 }, { x: 1000, y: 210 }) });
      const p = sc.person(n.cast, { x: V(540, 1230), y: V(1660, 1180), s: V(1.95, 1.75), lookX: V(-0.1, -0.9), lookY: V(-1, -0.2), turn: V(0, -0.7), seed: 2.2 + i, ...n.pose });
      const l = sc.line(() => ({ x: V(600, 560), y: -300 }), { x: V(560, 560), y: -200, s: 1.15, dx: V(-400, -330), dy: 104, swing: 0.8 }, `<div class="bubble tight" style="width:${V(720, 700)}px;font-size:${V(50, 48)}px">${n.text}</div>`);
      tl.to(l.h, { y: V(230, 170), duration: 0.42, ease: "back.out(1.5)" }, t0);
      tl.fromTo(p.p, { headY: 22 }, { headY: 0, duration: 0.35, ease: "back.out(2)" }, t0 + 0.1);
      tl.fromTo(sc.cam, { z: 1.08 }, { z: 1, duration: 0.35, ease: "power3.out" }, t0).to(sc.cam, { z: 1.04, duration: t1 - t0 - 0.35, ease: "none" }, t0 + 0.35);
      S.sfx("whoosh", t0 - 0.06, 0.6); S.sfx("hit", t0, 0.55 + i * 0.1);
    });

    // ---------- 3. The hand and the hook ----------
    const B = S.scene(S.at("once") - 0.15, S.at("built") - 0.5, "sky-night");
    B.stars(30, V(900, 500));
    const eyes = B.angler({ x: V(860, 1500), y: V(760, 640), s: V(1.25, 1.15), flip: -1, bucket: 0, eye: 0.8, look: 0.4, rod: -52, o: 0.92 });
    const nan = B.person("nan", { x: V(330, 420), y: V(1680, 1250), s: V(1.7, 1.6), turn: 0.8, lookX: 0.9, lookY: -0.6, smile: -4, browTilt: 0.8, rx: 150, ry: 60, seed: 1 });
    const big = B.line(eyes, { x: V(600, 860), y: V(560, 250), s: V(1.3, 1.2), dx: V(-230, -200), dy: 116, swing: 0.6 }, `<div class="bubble tight" style="width:${V(430, 430)}px;font-size:${V(48, 46)}px">Quick, Mum. <span class="link">Tap here</span></div>`);
    tl.to(nan.p, { rx: V(210, 215), ry: V(-350, -330), duration: 1.25, ease: "sine.inOut" }, S.at("once"));
    tl.to(B.cam, { ...V({ x: 570, y: 900, z: 1.16 }, { x: 900, y: 500, z: 1.14 }), duration: 2, ease: "sine.in" }, S.at("once") - 0.1);
    const snap = S.at("once", "once") + 0.12;
    tl.to(eyes.p, { rod: -92, bend: 0.5, wide: 0.3, angry: 1, duration: 0.18 }, snap).to(big.h, { y: "-=1500", duration: 0.34, ease: "power3.in" }, snap + 0.05);
    tl.to(nan.p, { wide: 1, open: 0.8, smile: -6, mouthW: 18, browY: 1.4, duration: 0.14 }, snap).fromTo(B.cam, { shake: 0 }, { shake: 1, duration: 0.06 }, snap).to(B.cam, { shake: 0, duration: 0.35 }, snap + 0.1);
    S.sfx("reel", snap, 0.9); S.sfx("hit", snap, 1);
    const black = B.onTop(`<div class="fill" style="background:#0a0730"></div>`);
    tl.fromTo(black, { opacity: 0 }, { opacity: 1, duration: 0.22, ease: "none" }, snap + 0.3);

    // ---------- 4. The lights come on ----------
    const D = S.scene(S.at("built") - 0.5, S.at("sure") - 0.2, "sky-night");
    const dusk = D.el.insertBefore(Object.assign(document.createElement("div"), { className: "fill sky-dusk" }), D.world);
    const d = rooftops(D, { dark: true, bucket: 1 });
    tl.fromTo(dusk, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: "none" }, S.at("built") + 0.1);
    Object.assign(d.angler.p, { look: 0.5, eye: 0.7 });
    S.lights(d.street, S.at("built") - 0.1, { spread: 0.95 });
    tl.to(d.angler.p, { wide: 1, eye: 1.2, lean: 9, head: 10, rod: -64, look: 0.2, duration: 0.3, ease: "back.out(2)" }, S.at("built") + 0.35);
    tl.to(d.angler.p, { x: `+=${V(26, 24)}`, duration: 0.08, yoyo: true, repeat: 5, ease: "none" }, S.at("built") + 0.4);
    const word = D.onTop(`<div class="big" style="text-align:center">${S.brand.name}</div>`, { left: 0, width: V(1080, 1050), top: V(196, 250), fontSize: S.nameSize(V(196, 210)) });
    tl.set(S.bug, { opacity: 0 }, D.start).set(S.bug, { opacity: 1 }, D.end);
    S.pop(word, S.at("built", S.brand.name.split(" ")[0]), { sound: "chime", from: 0.7, dur: 0.55 });
    tl.fromTo(D.cam, { z: 1.12, y: V(1040, 590) }, { z: 1, y: V(960, 540), duration: 1.8, ease: "power2.out" }, D.start);

    // ---------- 5. Check it ----------
    const E = S.scene(S.at("sure") - 0.2, S.at("diff") - 0.2, "sky-dusk");
    S.push(E, "up");
    E.street({ y: V(2010, 1230), k: V(3, 2.2), n: V(4, 7), x: V(-200, -100) });
    const ph = S.phone(E, { x: V(540, 690), y: V(196, 44), w: V(860, 800), h: V(1096, 806), title: "The message you checked" });
    ph.screen.style.padding = V("28px 28px", "26px 30px"); ph.screen.style.gap = V("20px", "18px");
    ph.screen.innerHTML = `<div class="from"><span>M</span>Merrowby Water</div><div class="bubble" style="font-size:${V(47, 42)}px;line-height:${V(1.54, 1.5)}">${WATER}</div>`;
    const bub = ph.querySelector(".bubble"), T = tags(ph);
    [1, 2, 3].forEach((n) => (T[n].tag.style.opacity = 0));
    S.sfx("receive", S.at("sure") + 0.15, 0.8);
    S.scan(bub, S.at("sure", "check") - 0.1, 1.05);
    S.mark(T[1].mark, S.at("secs", "you") - 0.25, T[1].tag);
    S.mark(T[2].mark, S.at("secs", "see") + 0.12, T[2].tag);
    S.mark(T[3].mark, S.at("secs", "wrong") + 0.12, T[3].tag);
    const red = E.html(S.verdict("scam", "This looks like a scam", "Don't click, call or reply."), V({ left: 90, top: 902, width: 900 }, { left: 1130, top: 90, width: 740 }));
    const todo = E.html(`<div class="card" style="font-size:44px;font-weight:650;line-height:1.35"><b style="font-size:50px;font-weight:800">What to do now</b><br>1. Don't tap the link.<br>2. Forward the text to 7726.</div>`, V({ left: 90, top: 1092, width: 900 }, { left: 1130, top: 384, width: 740 }));
    todo.style.padding = "30px 46px";
    S.pop(red, S.at("secs", "it"), { sound: "stamp", from: 1.25, dur: 0.3 });
    S.rise(todo, S.at("secs", "what", 0) + 0.75, { sound: "pop", dy: 60 });
    tl.fromTo(E.cam, { z: 1 }, { z: 1.035, duration: 6, ease: "none" }, E.start);

    // ---------- 6. Practise ----------
    const F = S.scene(S.at("diff") - 0.2, S.at("ai") - 0.12, "sky-dusk");
    S.iris(F, S.W / 2, V(700, 450));
    const f = rooftops(F);
    Object.assign(f.angler.p, { look: 0.9, eye: 0.7 });
    tl.fromTo(F.cam, V({ x: 740, y: 830, z: 1.5 }, { x: 1230, y: 330, z: 1.5 }), { ...V({ x: 760, y: 800, z: 1.72 }, { x: 1260, y: 300, z: 1.75 }), duration: 2.4, ease: "none" }, F.start);
    tl.to(f.angler.p, { angry: 0.9, look: 0.2, head: -6, duration: 0.35 }, S.at("diff", "different"));
    // A practice phone drops over him, like a jar over a spider.
    const jar = F.onTop(`<div class="handset glow" style="background:none;border-width:26px"><div class="handset-bar" style="font-size:44px;font-weight:800">Practice</div><div style="flex:1;border-radius:0 0 60px 60px;box-shadow:inset 0 0 90px rgb(150 130 255 / .55)"></div></div>`, V({ left: 120, top: 210, width: 840, height: 1090 }, { left: 560, top: 30, width: 800, height: 820 }));
    tl.fromTo(jar, { y: V(-1500, -1000), opacity: 1 }, { y: 0, duration: 0.42, ease: "bounce.out" }, S.at("diff", "you") + 0.08);
    S.sfx("stamp", S.at("diff", "practise") - 0.02, 1);
    tl.to(f.angler.p, { wide: 1, eye: 1.2, angry: 0, lean: 7, duration: 0.2 }, S.at("diff", "practise"));

    const G = S.scene(S.at("ai") - 0.12, S.at("family") - 0.2, "sky-dusk");
    G.stars(40, V(800, 500));
    G.street({ y: V(1790, 1180), k: V(3, 2.2), n: V(4, 7), x: V(-60, 0) });
    const peek = G.angler({ x: V(560, 1290), y: V(640, 560), s: V(1.05, 1.25), flip: -1, bucket: 0, rodO: 0, look: 0.2, eye: 0.7, kick: 0, lean: 0 });
    const chat = S.phone(G, { x: V(540, 660), y: V(520, 40), w: V(850, 760), h: V(780, 808), title: "Practice" });
    chat.screen.style.justifyContent = "flex-end";
    chat.screen.style.gap = "20px";
    const t0 = G.start;
    tl.fromTo(chat, { y: 160, opacity: 0.6 }, { y: 0, opacity: 1, duration: 0.45, ease: "back.out(1.2)" }, t0);
    S.msg(chat.screen, t0 + 0.55, "Heyy it's me 🙈 dropped my phone, this is my new number x");
    S.dots(chat.screen, t0 + 1.35, 0.5, true);
    S.msg(chat.screen, t0 + 1.85, "Oh no! What do you need?", true);
    S.dots(chat.screen, t0 + 2.35, 0.55);
    S.msg(chat.screen, t0 + 2.9, "£85 for the repair. Can you pay it now?");
    S.msg(chat.screen, t0 + 4.0, "OK, how do I pay?", true);
    tl.to(peek.p, { look: 0.7, eye: 0.55, angry: 0.7, head: 7, duration: 0.4 }, t0 + 2.9);
    // The ending, in the site's own words.
    const caught = G.html(`<div class="card"><h2 style="font-size:${V(58, 50)}px">The scammer got you this time. Here's how they did it.</h2><div class="rows" style="display:grid;gap:20px;margin-top:30px;font-size:${V(46, 41)}px;font-weight:700;line-height:1.15">${["A number you don't know", "They never said their name", "A rush to get money"].map((x, i) => `<div style="display:flex;align-items:center;gap:22px"><span class="tag ${["t-violet", "t-blue", "t-red"][i]}" style="margin:0;flex:none;width:68px;height:68px">${i + 1}</span>${x}</div>`).join("")}</div></div>`, V({ left: 80, top: 660, width: 920 }, { left: 900, top: 190, width: 880 }));
    S.pop(caught, S.at("lost") + 0.1, { sound: "page", from: 0.8 });
    [...caught.querySelectorAll(".rows > div")].forEach((r, i) => { S.rise(r, S.at("lost", "lost") + 0.05 + i * 0.32, { dy: 30, sound: "mark", gain: 0.6, dur: 0.3 }); });
    tl.to(peek.p, { wide: 1, eye: 1.1, angry: 0, head: -4, look: -0.3, duration: 0.25 }, S.at("lost", "you've", 1));

    // ---------- 7. The family's house ----------
    const H = S.scene(S.at("family") - 0.2, S.at("radar") - 0.2, "sky-dusk");
    S.push(H, "left");
    H.street({ y: V(1500, 985), k: V(2.6, 2.1), n: V(4, 7), x: V(-200, -120) });
    const hk = V(1.84, 1.42), house = family(H, { x: V(98, 1120), y: V(236, 96), k: hk, people: FAMILY });
    const inA = S.at("family") + 0.1, six = S.at("family", "six");
    [0, 1].forEach((i) => house.home(i, inA + i * 0.35));
    [2, 3, 4, 5].forEach((i) => house.home(i, inA + 0.8 + (i - 2) * 0.24));
    [0, 3, 5].forEach((i) => tl.to(house.who[i].person.p, { rx: 150, ry: -330, happy: 1, smile: 22, duration: 0.3 }, six + 0.1).to(house.who[i].person.p, { rx: 185, duration: 0.16, yoyo: true, repeat: 5, ease: "sine.inOut" }, six + 0.4));
    house.lampOn(S.at("family", "safe"));
    tl.to(H.cam, { ...V({ x: 640, y: 1010, z: 1.12 }, { x: 1080, y: 560, z: 1.08 }), duration: 1.8, ease: "sine.inOut" }, S.at("family", "safe") - 0.3);
    if (S.wide) S.rise(H.html(`<div class="big" style="font-size:120px">Look out for each&nbsp;other</div>`, { left: 110, top: 220, width: 860 }), S.at("family") + 0.2);

    // ---------- 8. Scam Radar ----------
    const R = S.scene(S.at("radar") - 0.2, S.at("next") - 0.35, "sky-dusk");
    S.push(R, "up");
    R.stars(36, V(500, 300));
    const dd = dish(R, { ...V({ x: -10, y: 600, w: 1100 }, { x: 900, y: 190, w: 980 }), blips: [{ ring: "now", a: 57, n: 1 }, { ring: "now", a: 140, n: 2 }, { ring: "now", a: 90, n: 3 }, { ring: "still", a: 122 }, { ring: "still", a: 66 }, { ring: "still", a: 38 }, { ring: "soon", a: 150 }, { ring: "soon", a: 113 }] });
    R.street({ y: V(1830, 1080), k: V(3, 2.2), n: V(4, 7), x: V(-60, 0) }).parentNode.append(R.svg.lastElementChild);
    const when = dd.sweep(S.at("radar", "scam") - 0.3, 1.7);
    [57, 140, 90, 122, 66, 38, 150, 113].forEach((ang, i) => S.pop(dd.blips[i], when(ang), { sound: i < 3 ? "blip" : null, gain: 0.8, from: 0.2 }));
    const rt = R.html(`<div><div class="big" style="position:static;font-size:${V(150, 130)}px">Scam Radar</div><p style="color:#fff;font-size:${V(56, 46)}px;font-weight:750;margin-top:22px;line-height:1.2">This week's scams, every Monday</p></div>`, V({ position: "absolute", left: 80, top: 250, width: 920 }, { position: "absolute", left: 110, top: 170, width: 760 }));
    S.rise(rt, S.at("radar") + 0.05);

    // ---------- 9. Snip ----------
    const N = S.scene(S.at("next") - 0.35, S.at("end") - 0.25, "sky-dusk");
    S.iris(N, S.W / 2, V(700, 400));
    N.stars(40, V(700, 400));
    N.moon(V(800, 1420), V(480, 250), V(200, 165));
    N.street({ y: V(1500, 1120), k: V(3, 2.4), n: V(4, 7), x: V(-60, 80) });
    const seat = V({ x: 838, y: 730, s: 0.92 }, { x: 1520, y: 493, s: 0.82 });
    const an = N.angler({ ...seat, flip: -1, look: 0.7, eye: 0.7, rod: -30 });
    const hero = N.person("nan", { x: V(640, 960), y: V(1600, 1190), s: V(1.72, 1.6), turn: -0.6, lookX: -0.8, lookY: -0.2, smile: 8, lx: -150, ly: 90, seed: 0.4 });
    const prize = `<div class="bubble tight" style="width:${V(400, 420)}px;font-size:${V(44, 42)}px">You've won! 🎁<br><span class="link">Claim it now</span></div>`;
    const hang = V({ x: 232, y: 1030, s: 1.1, dx: -150, dy: 108 }, { x: 582, y: 560, s: 1.1, dx: -330, dy: 108 });
    const drop = N.line(an, { ...hang, y: V(300, 60), swing: 0.5 }, prize);
    const sn = scissors(N, () => ({ x: hero.handL?.x ?? 0, y: (hero.handL?.y ?? 0) - 10 }));
    sn.o = 0; sn.rot = -10; sn.s = V(1.25, 1.15);
    tl.to(drop.h, { y: hang.y, duration: 0.8, ease: "bounce.out" }, S.at("next", "bait") - 0.3);
    S.sfx("reel", S.at("next", "bait") - 0.35, 0.6);
    tl.to(hero.p, { lookX: -1, lookY: 0.2, lid: 0.55, browTilt: -0.6, browY: -0.1, smile: 2, headRot: -5, duration: 0.3 }, S.at("next", "drops") + 0.1);
    const cut = S.at("know", "hook") + 0.02;
    tl.set(sn, { o: 1 }, cut - 0.95).to(hero.p, { lx: V(-222, -225), ly: V(-330, -330), duration: 0.6, ease: "back.out(1.2)" }, cut - 0.95);
    tl.to(sn, { open: 0.05, duration: 0.08, ease: "none" }, cut).to(sn, { open: 0.7, duration: 0.2 }, cut + 0.2);
    S.sfx("snip", cut, 1);
    tl.to(hero.p, { happy: 1, smile: 24, browTilt: 0.2, browY: 0.8, headRot: 3, duration: 0.25 }, cut + 0.12);
    cutLine(N, drop, cut, prize, { ...hang, tip: V({ x: 380, y: 470 }, { x: 1120, y: 240 }) });
    // He leans on a line that isn't there any more, and goes over backwards.
    tl.to(an.p, { rod: -95, wide: 1, eye: 1.3, lean: 16, duration: 0.18 }, cut).to(an.p, { rot: 125, x: `+=${V(330, 380)}`, y: "-=120", duration: 0.42, ease: "power1.out" }, cut + 0.24).to(an.p, { y: "+=1500", rot: 250, duration: 0.7, ease: "power2.in" }, cut + 0.62);
    S.sfx("whistle", cut + 0.3, 0.7); S.sfx("thud", cut + 1.35, 0.8);
    tl.to(N.cam, { ...V({ x: 585, y: 1010, z: 1.1 }, { x: 980, y: 560, z: 1.06 }), duration: 1.2, ease: "sine.inOut" }, cut + 0.3);

    S.ending(S.at("end") - 0.25, { line: S.brand.tagline, small: "Scam checks, practice and a weekly Scam Radar" });

    S.mood("sneaky", 0); S.mood("tense", S.at("once") - 0.15); S.mood("hush", snap + 0.3); S.mood("bright", S.at("built") - 0.1); S.mood("sneaky", F.start); S.mood("bright", S.at("lost")); S.mood("sneaky", N.start); S.mood("bright", cut); S.mood("end", S.at("end") - 0.25);
  },
};
