import { series, lesson } from "../kit/sets.js";

// Learn the trick: reading a web address. A little quiz, then the rule.
export default {
  title: "Which link is real?",
  tail: 3.4,
  lead: 0.3,
  lines: [
    { id: "which", say: "One of these links is *fake.* / Which one?" },
    { id: "count", say: "Three... two... one.", gap: 0.55 },
    { id: "second", say: "It's the *second* one.", gap: 0.5 },
    { id: "how", say: "Here's how to tell. / Find the first single *slash.*", gap: 0.65 },
    { id: "before", say: "Now look at the part / just *before* it.", gap: 0.6 },
    { id: "owns", say: "That's who really owns the website.", gap: 0.7 },
    { id: "rest", say: "Everything in front of that / is just *decoration.*", gap: 0.65 },
    { id: "still", say: "Still not sure? Leave it alone, / and type in the address you know.", gap: 0.7 },
    { id: "end", say: "Learn the trick, and you'll see it coming.", gap: 1.3, cap: false },
  ],
  build(S) {
    const { tl } = S, icon = S.constructor.icon;
    series(S, S.at("end") - 0.2);
    const A = S.scene(0, S.at("how") - 0.25, "sky-dusk");
    A.stars(40, 700); A.street({ y: 1960, k: 3, n: 4, x: -60 });
    const him = A.angler({ x: 700, y: 1250, o: 0, s: 1.05, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0, eye: 0.7, angry: 0.3 });
    const q = A.html(`<div class="big" style="font-size:150px">Which one is&nbsp;fake?</div>`, { left: 66, top: 226, width: 960 });
    const row = (sc, n, inner, top) => sc.html(`<div class="card" style="padding:34px 40px;width:960px;display:flex;align-items:center;gap:32px;box-shadow:0 26px 70px rgb(10 6 50 / .4)"><span style="flex:none;width:104px;height:104px;border-radius:50%;background:#1b1650;color:#fff;display:grid;place-items:center;font-size:60px;font-weight:800">${n}</span><span style="font-size:58px;font-weight:750;line-height:1.16;letter-spacing:-.01em">${inner}</span></div>`, { left: 60, top });
    const r1 = row(A, 1, "merrowby-water.example<br>/refund", 780), r2 = row(A, 2, "merrowby-water.<br>refund-desk.example/claim", 1040);
    tl.fromTo([r1, r2], { scale: 0.96 }, { scale: 1, duration: 0.4 }, 0); S.sfx("pop", 0.02, 0.6);
    tl.set(him.p, { o: 1 }, S.at("which", "fake") - 0.1).to(him.p, { y: 1010, duration: 0.45, ease: "back.out(1.4)" }, S.at("which", "fake") - 0.1);
    const num = A.onTop(`<div style="display:grid;place-items:center;width:300px;height:300px;border-radius:50%;background:#ffd3a0;color:#1b1650;font-size:210px;font-weight:800;line-height:1;box-shadow:0 26px 70px rgb(10 6 50 / .5)"></div>`, { left: 390, top: 236 });
    const c = ["three", "two", "one"].map((w) => S.at("count", w));
    S.tick((t) => { num.textContent = t < c[1] - 0.03 ? "3" : t < c[2] - 0.03 ? "2" : "1"; num.style.visibility = t >= c[0] - 0.03 ? "visible" : "hidden"; });
    S.hide(q, c[0] - 0.2, 0.15);
    c.forEach((t) => { tl.fromTo(num, { opacity: 1, scale: 0.5 }, { scale: 1, duration: 0.25, ease: "back.out(2)", immediateRender: false }, t - 0.03); S.sfx("tick", t, 1); });
    tl.to(num, { opacity: 0, scale: 0.6, duration: 0.15 }, S.at("second") - 0.1);
    tl.to(him.p, { look: 0.8, duration: 0.15, yoyo: true, repeat: 5 }, c[0]);
    const s = S.at("second", "second");
    const bad = A.onTop(`<div style="border-radius:40px;background:#b91c1c;color:#fff;font-size:64px;font-weight:800;padding:20px 50px;box-shadow:0 26px 60px rgb(60 10 30 / .4)">Fake</div>`, { left: 760, top: 990 });
    S.pop(bad, s - 0.05, { sound: "stamp", from: 1.4, dur: 0.28 }); tl.set(bad, { rotation: 6 }, 0);
    tl.to(r1, { opacity: 0.45, duration: 0.25 }, s); tl.to(him.p, { wide: 1, eye: 1.25, angry: 0, duration: 0.15 }, s);

    // ---------- How to tell ----------
    const B = S.scene(S.at("how") - 0.25, S.at("still") - 0.25, "sky-night");
    S.push(B, "left");
    B.stars(50, 1300);
    const line = (n, front, owner, end, top, col) => {
      const e = B.html(`<div style="font-weight:800;letter-spacing:-.02em;font-size:61px;line-height:1.36;color:#fff;white-space:nowrap"><p style="font-size:42px;letter-spacing:0;font-weight:750;color:#cfc6ff;margin-bottom:10px">${n}</p><span class="fr">${front}</span><span class="ow" style="position:relative;display:inline-block;border-radius:20px;padding:4px 18px 10px;margin:0 -18px"><i style="position:absolute;inset:0;border-radius:20px;background:${col};transform-origin:100% 50%"></i><span class="tx" style="position:relative">${owner}</span></span><span class="sl" style="display:inline-block;padding:0 6px;margin-left:14px">/</span><span class="fr">${end}</span></div>`, { left: 76, top, width: 960 });
      S.rise(e, B.start + 0.2, { dy: 40 });
      return e;
    };
    const L1 = line("Real", "", "merrowby-water.example", "refund", 300, "#bbf7d0"), L2 = line("Fake", "merrowby-water.<br>", "refund-desk.example", "claim", 660, "#fecaca");
    const sl = S.at("how", "slash"), bf = S.at("before", "before");
    [L1, L2].forEach((e, i) => {
      const slash = e.querySelector(".sl"), bar = e.querySelector("i"), t2 = bf - 0.05 + i * 0.35;
      tl.to(slash, { color: "#ffd3a0", scale: 1.7, duration: 0.2, ease: "back.out(2)" }, sl - 0.05 + i * 0.2).to(slash, { scale: 1.25, duration: 0.2 }, sl + 0.3 + i * 0.2);
      tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.inOut" }, t2).to(e.querySelector(".tx"), { color: "#1b1650", duration: 0.2 }, t2 + 0.1);
      S.sfx("tick", sl + i * 0.2, 0.9); S.sfx("mark", t2, 0.9);
      e.querySelectorAll(".fr").forEach((f) => tl.to(f, { opacity: 0.4, duration: 0.3 }, S.at("rest")));
    });
    const own = L2.querySelector(".ow");
    const o1 = B.html(`<div style="font-size:50px;font-weight:750;color:#bbf7d0">The water company</div>`, { left: 78, top: 466 }), o2 = B.html(`<div style="font-size:50px;font-weight:750;color:#fecaca">Somebody else</div>`, { left: 78, top: 910 });
    S.rise(o1, S.at("owns", "who") - 0.1, { dy: 20, sound: "pop" }); S.rise(o2, S.at("owns", "owns") - 0.05, { dy: 20, sound: "wrong", gain: 0.6 });
    tl.fromTo(own, { scale: 1 }, { scale: 1.05, duration: 0.16, yoyo: true, repeat: 1 }, S.at("owns", "owns"));
    const h2 = B.angler({ x: 830, y: 1900, s: 1.0, flip: -1, bucket: 1, look: 0.7, eye: 0.8, rod: -58 });
    tl.to(h2.p, { y: 1290, duration: 0.45, ease: "back.out(1.3)" }, S.at("owns", "owns") - 0.1);
    tl.to(h2.p, { wide: 1, eye: 1.2, head: 8, duration: 0.2 }, S.at("rest", "decoration") - 0.1);
    tl.fromTo(L2.querySelector(".fr"), { x: 0, rotation: 0 }, { x: 6, duration: 0.05, yoyo: true, repeat: 7 }, S.at("rest", "decoration") - 0.1);

    // ---------- Still not sure ----------
    const C = S.scene(S.at("still") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.push(C, "up");
    C.stars(30, 420); C.street({ y: 1960, k: 3, n: 4, x: -200 });
    const w = C.html(`<div class="card" style="width:960px;padding:40px 44px"><div style="display:flex;align-items:center;gap:24px;height:140px;border:6px solid #818cf8;border-radius:70px;background:#f5f7ff;padding:0 44px;font-size:60px;font-weight:700"><span class="ty"></span><i class="cur" style="width:6px;height:70px;background:#6d28d9;margin-left:-16px"></i></div><p style="font-size:48px;font-weight:700;margin-top:30px;display:flex;align-items:center;gap:20px"><span style="width:68px;height:68px;flex:none">${icon.tick}</span>The address you already know</p></div>`, { left: 60, top: 330 });
    S.rise(w, C.start + 0.15, { dy: 60 });
    const ty = w.querySelector(".ty"), cur = w.querySelector(".cur"), full = "merrowby-water.example", t0 = S.at("still", "type") - 0.1;
    S.tick((t) => { ty.textContent = full.slice(0, Math.max(0, Math.min(full.length, Math.floor((t - t0) * 20)))); cur.style.opacity = Math.floor(t * 2.5) % 2; });
    S.sfx("type", t0, 1); S.sfx("type", t0 + 0.5, 1);
    lesson(C, S.at("still", "address") - 0.1, "Read the part just before the first single slash.", { top: 850 });
    S.ending(S.at("end") - 0.2, { line: "Know a hook when you&nbsp;see&nbsp;one.", people: ["tom", "amina", "zoe", "dad", "nan"] });
    S.mood("sneaky", 0); S.mood("tense", c[0] - 0.1); S.mood("sneaky", S.at("second")); S.mood("bright", S.at("how") - 0.25); S.mood("end", S.at("end") - 0.2);
  },
};
