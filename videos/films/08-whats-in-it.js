import { room, family, FAMILY } from "../kit/sets.js";

// Film 8: what you get, what it costs, and what's coming. Prices are the ones in lib/plans.ts: change them there first.
// Everything not built yet says "Coming later" on screen for as long as it shows.
export default {
  title: "What you get",
  tail: 4.2,
  lead: 0.4,
  lines: [
    { id: "what", say: "So what do you *get?* / Let's start with what's *free.*" },
    { id: "free", say: "Check a message. Play your first drill. / And if you've been scammed, / get help, step by step.", gap: 0.7 },
    { id: "good", say: "Want to get *good* at it?", gap: 0.65, cap: false },
    { id: "personal", say: "Personal is {£3.99|three ninety-nine} a month. / Unlimited checks. All ten drills. / And the whole Scam Radar.", gap: 0.35 },
    { id: "only", say: "But you're not only worried about *you,* are you?", gap: 0.7 },
    { id: "family", say: "*Family* covers up to six of you. / {£14.99|Fourteen ninety-nine} a month.", gap: 0.7 },
    { id: "each", say: "That's about {£2.50|two pounds fifty} *each.*", gap: 0.4 },
    { id: "lot", say: "Everyone gets the lot. / Plus your own family house, / and help choosing a safe word.", gap: 0.5 },
    { id: "still", say: "And we're still *building.*", gap: 0.7 },
    { id: "soon", say: "Training videos, from an ethical hacker. / Practice emails, for anyone who says yes. / And phone apps.", gap: 0.4 },
    { id: "end", say: "Hookline opens on the {1st|first} of March. Bring the family.", gap: 0.95, cap: false },
  ],
  build(S) {
    const { tl } = S, icon = S.constructor.icon;

    /** One front door in the street: it opens, someone's there, and the list comes out over it. */
    let doors = 0;
    const door = (from, to, { wall, wallD, paint, name, cast, pose, open }) => {
      const sc = S.scene(from, to, "sky-dusk"), g = sc.g();
      const bricks = Array.from({ length: 26 }, (_, r) => Array.from({ length: 9 }, (_, c) => ((r * 7 + c * 5) % 6 ? "" : `<rect x="${c * 150 - 60 + (r % 2) * 75}" y="${r * 78 - 40}" width="138" height="66" rx="8" fill="${wallD}"/>`)).join("")).join("");
      g.innerHTML = `<rect x="-300" y="-300" width="1700" height="2600" fill="${wall}"/>${bricks}
        <circle cx="905" cy="960" r="330" fill="url(#lampglow)"/><path d="M880 1010 868 930H942L930 1010Z" fill="#ffd3a0"/><path d="M856 930 905 880 954 930ZM880 1010H930V1026H880Z" fill="#17124a"/>
        <path d="M270 1990V1010a270 250 0 0 1 540 0V1990Z" fill="#fff" opacity=".95"/><path d="M306 1990V1010a234 216 0 0 1 468 0V1990Z" fill="#ffd9a8"/><path d="M306 1010a234 216 0 0 1 468 0Z" fill="#ffe2bf"/><path d="M306 1010H774" stroke="#fff" stroke-width="24"/>`;
      const inside = sc.g({ "clip-path": `url(#way${++doors})` });
      sc.svg.querySelector("defs").innerHTML += `<clipPath id="way${doors}"><path d="M306 1990V1022H774V1990Z"/></clipPath>`;
      const who = sc.person(cast, { x: 540, y: 1604, s: 1.32, smile: 18, seed: from, ...pose });
      inside.append(who.el);
      const leaf = sc.g(); leaf.innerHTML = `<rect x="306" y="1022" width="468" height="968" fill="${paint}"/><rect x="352" y="1080" width="164" height="250" rx="12" fill="#000" opacity=".14"/><rect x="564" y="1080" width="164" height="250" rx="12" fill="#000" opacity=".14"/><rect x="352" y="1500" width="376" height="500" rx="12" fill="#000" opacity=".14"/><rect x="480" y="1395" width="120" height="26" rx="13" fill="#ffd3a0"/><circle cx="726" cy="1420" r="17" fill="#ffd3a0"/>`;
      tl.fromTo(leaf, { scaleX: 1, svgOrigin: "306 1500" }, { scaleX: 0.12, svgOrigin: "306 1500", duration: 0.5, ease: "power2.inOut" }, open);
      S.sfx("click", open, 0.8); S.sfx("light", open + 0.2, 0.7);
      tl.fromTo(who.p, { rx: 142, ry: 104 }, { rx: 150, ry: -330, duration: 0.3 }, open + 0.35).to(who.p, { rx: 186, duration: 0.15, yoyo: true, repeat: 5, ease: "sine.inOut" }, open + 0.65).to(who.p, { rx: 142, ry: 104, duration: 0.35 }, open + 1.6);
      return { sc, who };
    };
    const list = (sc, items, top, gap = 128) => items.map(([t, at], i) => S.pop(sc.html(`<div class="note" style="font-size:52px;padding:20px 40px 20px 22px"><span style="width:76px;height:76px;flex:none">${icon.tick}</span>${t}</div>`, { left: 70, top: top + i * gap }), at, { sound: "pop", gain: 0.6 }));

    // ---------- 1. Free ----------
    const a = door(0, S.at("good") - 0.25, { wall: "#3d3190", wallD: "#463798", paint: "#35508f", cast: "zoe", open: S.at("what", "free") - 0.45 });
    const A = a.sc;
    const t0 = A.onTop(`<div class="big" style="font-size:168px">What do you&nbsp;get?</div>`, { left: 70, top: 226, width: 960 });
    tl.fromTo(t0, { scale: 1.06 }, { scale: 1, duration: 0.5 }, 0); S.out(t0, S.at("what", "let's") - 0.05);
    const t1 = A.html(`<div class="big" style="font-size:200px">Free</div>`, { left: 70, top: 206 });
    S.pop(t1, S.at("what", "free") - 0.1, { sound: "chime" });
    list(A, [["Check a message", S.at("free")], ["Play your first drill", S.at("free", "play")], ["Step-by-step help after a scam", S.at("free", "scammed") - 0.2]], 430);
    tl.fromTo(A.cam, { z: 1.1, y: 1060 }, { z: 1, y: 960, duration: 1.8, ease: "sine.inOut" }, 0);

    // ---------- 2. Personal ----------
    const b = door(S.at("good") - 0.25, S.at("only") - 0.25, { wall: "#5b3f9e", wallD: "#6749ab", paint: "#0f8f8a", cast: "dad", open: S.at("good", "good") - 0.1 });
    const B = b.sc; S.push(B, "left");
    const ask = B.html(`<div class="big" style="font-size:150px">Want to get good at&nbsp;it?</div>`, { left: 70, top: 226, width: 960 });
    S.rise(ask, S.at("good") - 0.1, { dy: 50 }); S.out(ask, S.at("personal") - 0.3, { dur: 0.2 });
    const p1 = B.html(`<div style="color:#fff"><p style="font-size:64px;font-weight:800">Personal</p><p style="font-size:190px;font-weight:800;letter-spacing:-.04em;line-height:1">£3.99<span style="font-size:60px;letter-spacing:0;font-weight:700"> a month</span></p></div>`, { left: 70, top: 206 });
    S.rise(p1, S.at("personal") - 0.1, { sound: "pop" });
    list(B, [["Unlimited checks", S.at("personal", "unlimited")], ["All 10 Spot the Scam drills", S.at("personal", "all")], ["The whole Scam Radar", S.at("personal", "and")]], 540, 126);

    // ---------- 3. Not only you ----------
    const C = S.scene(S.at("only") - 0.25, S.at("family") - 0.25, "sky-dusk");
    S.push(C, "up");
    room(C, { wall: "#3f6fb5", win: false, lamp: false });
    const dad = C.person("dad", { x: 540, y: 1720, s: 1.95, lookX: 0, lookY: -1, smile: 5, browTilt: 0.5, browY: 0.5, headRot: -3, lx: -30, ly: -20, rx: 60, ry: 0, seed: 2.2 });
    const heads = [["nan", 230, 500, 190], ["tom", 560, 390, 160], ["grandad", 865, 530, 190]].map(([c, x, y, r], i) => {
      const g = C.g(); g.innerHTML = `<circle r="${r}" fill="#fff"/><clipPath id="h${i}"><circle r="${r - 14}"/></clipPath><circle r="${r - 14}" fill="#ffd9a8"/><g clip-path="url(#h${i})"></g>`;
      const p = C.person(c, { x: 0, y: r * 2.05, s: r / 165, seed: i * 2, smile: 12 });
      g.querySelector("g").append(p.el);
      const o = { k: 0 }; tl.to(o, { k: 1, duration: 0.4, ease: "back.out(1.8)" }, S.at("only", "only") + i * 0.22); S.sfx("pop", S.at("only", "only") + i * 0.22, 0.5);
      S.tick((t) => g.setAttribute("transform", `translate(${x} ${y + Math.sin(t * 1.6 + i) * 10}) scale(${Math.max(0.001, o.k)})`));
      return p;
    });
    [[430, 800, 22], [480, 740, 14], [610, 770, 18], [700, 800, 14]].forEach(([x, y, r], i) => { const c = C.g(); c.innerHTML = `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`; tl.fromTo(c, { opacity: 0 }, { opacity: 1, duration: 0.15 }, S.at("only", "only") + i * 0.1); });
    tl.to(dad.p, { smile: 16, browTilt: 0.2, headRot: 3, duration: 0.4 }, S.at("only", "you") + 0.1);
    void heads;

    // ---------- 4. The family house ----------
    const H = S.scene(S.at("family") - 0.25, S.at("still") - 0.3, "sky-dusk");
    S.iris(H, 540, 900);
    H.stars(30, 400); H.street({ y: 1700, k: 2.6, n: 4, x: -200 });
    const hs = family(H, { x: 172, y: 560, k: 1.535, people: FAMILY });
    [4, 0, 5, 1, 2, 3].forEach((i, k) => hs.home(i, S.at("family", "up") - 0.1 + k * 0.17));
    const pr = H.html(`<div class="card" style="padding:26px 48px 34px"><div style="display:flex;align-items:baseline;justify-content:space-between"><b style="font-size:60px;font-weight:800">Family</b><span class="yr" style="font-size:40px;font-weight:700;color:#4338ca">or £129 a year</span></div><p style="font-size:158px;font-weight:800;letter-spacing:-.04em;line-height:1.02">£14.99<span style="font-size:54px;letter-spacing:0;font-weight:700"> a month</span></p></div>`, { left: 60, top: 206, width: 960 });
    S.rise(pr, S.at("family", "£1499") - 0.15, { dy: -80, sound: "pop" });
    const each = H.onTop(`<div style="border-radius:50%;width:330px;height:330px;background:#6d28d9;color:#fff;display:grid;place-content:center;text-align:center;font-weight:800;line-height:1.02;box-shadow:0 26px 70px rgb(10 6 50 / .5)"><span style="font-size:38px;font-weight:700">about</span><span style="font-size:104px;letter-spacing:-.03em">£2.50</span><span style="font-size:44px">each</span></div>`, { left: 700, top: 500 });
    S.pop(each, S.at("each", "£250") - 0.15, { sound: "stamp", from: 1.4, dur: 0.3 }); tl.set(each, { rotation: 7 }, 0); S.hide(each, S.at("lot") - 0.1, 0.15);
    [0, 1, 2, 3, 4, 5].forEach((i) => tl.to(hs.who[i].person.p, { happy: 1, smile: 22, duration: 0.2 }, S.at("lot", "lot") + i * 0.04).to(hs.who[i].person.p, { happy: 0, duration: 0.2 }, S.at("lot", "lot") + 1.2));
    S.out(pr, S.at("lot") - 0.2, { dy: -120, dur: 0.25 });
    ["Everything in Personal, for all six", "Your own family house", "A guide to choosing a safe word"].forEach((t, i) => S.pop(H.onTop(`<div class="note" style="font-size:50px;padding:18px 40px 18px 22px"><span style="width:72px;height:72px;flex:none">${icon.tick}</span>${t}</div>`, { left: 70, top: 206 + i * 126 }), [S.at("lot"), S.at("lot", "plus"), S.at("lot", "help") - 0.05][i]));
    hs.lampOn(S.at("lot", "safe") - 0.1);

    // ---------- 5. Still building: drawn as a plan, because it is one ----------
    const P = S.scene(S.at("still") - 0.3, S.at("end") - 0.2, "sky-night");
    S.push(P, "left");
    P.el.firstElementChild.style.background = "#1e3a9e linear-gradient(rgb(255 255 255 / .09) 3px, transparent 3px) 0 0 / 90px 90px";
    const gr = P.html(`<div style="position:absolute;inset:0;width:1080px;height:1920px;background:linear-gradient(90deg, rgb(255 255 255 / .09) 3px, transparent 3px) 0 0 / 90px 90px"></div>`, { left: 0, top: 0 });
    void gr;
    S.rise(P.html(`<div class="big" style="font-size:138px">Still building</div>`, { left: 70, top: 216, width: 980 }), P.start + 0.15, { dy: 50 });
    const pic = [
      `<rect x="6" y="14" width="88" height="62" rx="10"/><path d="M42 32v26l22-13Z" fill="#fff"/><path d="M28 90h44"/>`,
      `<rect x="6" y="18" width="88" height="62" rx="10"/><path d="M10 26l40 30 40-30"/>`,
      `<rect x="26" y="6" width="48" height="88" rx="10"/><path d="M44 80h12M36 34l10 10 18-18"/>`,
    ];
    [["Training videos", "from an ethical hacker", S.at("soon")], ["Practice emails", "only if you say yes", S.at("soon", "practice")], ["Phone apps", "", S.at("soon", "and")]].forEach(([t, m, at], i) => {
      const e = P.html(`<div style="width:940px;height:266px;display:flex;align-items:center;gap:44px;padding:0 44px;color:#fff;position:relative"><svg width="940" height="266" style="position:absolute;inset:0"><rect class="ln" x="5" y="5" width="930" height="256" rx="44" fill="rgb(255 255 255 / .1)" stroke="#cfe0ff" stroke-width="6" stroke-dasharray="26 18"/></svg><svg width="150" height="150" viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="flex:none">${pic[i]}</svg><div style="font-size:64px;font-weight:800;line-height:1.05">${t}${m ? `<small style="display:block;font-size:42px;font-weight:600;margin-top:8px">${m}</small>` : ""}<br style="display:${m ? "none" : "block"}"><span style="display:inline-block;margin-top:14px;background:#ddd0ff;color:#1b1650;border-radius:99px;font-size:34px;font-weight:750;padding:6px 24px">Coming later</span></div></div>`, { left: 70, top: 400 + i * 296 });
      S.rise(e, at - 0.12, { dy: 60, sound: "page" });
    });

    S.ending(S.at("end") - 0.2, { line: "Bring the family.", cta: "Opens 1 March 2027", small: "Free to try. Nothing to pay today.", people: ["dad", "nan", "priya", "tom", "grandad"] });
    S.mood("bright", 0); S.mood("sneaky", S.at("good") - 0.25); S.mood("bright", S.at("personal") - 0.1); S.mood("hush", S.at("only") - 0.25); S.mood("warm", S.at("family") - 0.25); S.mood("bright", S.at("still") - 0.3); S.mood("end", S.at("end") - 0.2);
  },
};
