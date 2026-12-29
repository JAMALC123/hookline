import { series, lesson, room } from "../kit/sets.js";

// Learn the trick: the tiny fee. The fee is never the point; the card number is.
export default {
  title: "Why would a scammer want £1.45?",
  tail: 3.4,
  lead: 0.3,
  lines: [
    { id: "why", say: "Why would a scammer / want {£1.45|one pound forty-five}?" },
    { id: "dont", say: "They *don't.*", gap: 0.7 },
    { id: "small", say: "The small price *is* the trick. / It's too little to worry about.", gap: 0.55 },
    { id: "type", say: "So you type in your card.", gap: 0.45 },
    { id: "thats", say: "And *that's* what they came for.", gap: 0.7 },
    { id: "rings", say: "Next, somebody rings you up. / They say they're from your bank.", gap: 0.65 },
    { id: "know", say: "And they *know* your card number.", gap: 0.35 },
    { id: "so", say: "So if a parcel text wants money, / leave the link alone.", gap: 0.7 },
    { id: "look", say: "Find the delivery company *yourself.*", gap: 0.35 },
    { id: "end", say: "Learn the trick, and you'll see it coming.", gap: 1.2, cap: false },
  ],
  build(S) {
    const { tl } = S;
    series(S, S.at("end") - 0.2);
    const A = S.scene(0, S.at("rings") - 0.25, "sky-dusk");
    A.stars(40, 700); A.street({ y: 1960, k: 3, n: 4, x: -60 });
    const it = A.angler({ x: 560, y: 720, s: 1.12, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0.1, eye: 0.7, angry: 0.4 });
    const ph = S.phone(A, { x: 540, y: 470, w: 910, h: 830, title: "Larkway Parcels" });
    ph.screen.innerHTML = `<div class="bubble tight one" style="font-size:52px">We missed you! 📦 Pay <span class="mark t-orange m" style="font-weight:800">£1.45</span> to rebook your delivery: <span class="link">larkway-redeliver.example</span></div>`;
    S.sfx("receive", 0.02, 0.8);
    const coin = A.onTop(`<div style="display:grid;place-items:center;width:330px;height:330px;border-radius:50%;background:#ffd3a0;border:16px solid #c47c23;color:#1b1650;font-size:98px;font-weight:800;letter-spacing:-.03em;box-shadow:0 30px 70px rgb(10 6 50 / .5)">£1.45</div>`, { left: 375, top: 860 });
    S.pop(coin, S.at("why", "£145") - 0.1, { sound: "chime" });
    const no = S.at("dont", "don't");
    tl.to(coin, { x: -900, rotation: -300, duration: 0.6, ease: "power2.in" }, no - 0.08); S.sfx("whoosh", no - 0.05, 0.7);
    tl.to(it.p, { head: -12, look: 0.8, duration: 0.2 }, no - 0.08).to(it.p, { head: 0, look: 0.1, duration: 0.3 }, no + 0.5);
    S.mark(ph.querySelector(".m"), S.at("small", "small"));
    tl.to(it.p, { eye: 0.45, angry: 0.9, duration: 0.3 }, S.at("small", "trick"));
    const shrug = A.onTop(`<div class="note" style="font-size:54px;white-space:nowrap">"It's only £1.45..."</div>`, { left: 250, top: 1010 });
    S.pop(shrug, S.at("small", "too") - 0.05); S.hide(shrug, S.at("type") - 0.15);
    // The page behind the link.
    const form = A.html(`<div style="position:absolute;inset:0;background:#fff;color:#1b1650;padding:38px 44px"><p style="font-size:44px;font-weight:800">Larkway Parcels</p><p style="font-size:38px;font-weight:600;margin-top:6px">Pay £1.45 to rebook</p>${["Card number", "Expiry date", "3 numbers on the back"].map((l) => `<p style="font-size:34px;font-weight:700;margin-top:26px">${l}</p><div class="f" style="height:88px;border:4px solid #a9a1e6;border-radius:22px;margin-top:8px;font-size:48px;font-weight:700;padding:10px 26px;letter-spacing:.04em"></div>`).join("")}</div>`, {});
    ph.screen.append(form);
    tl.fromTo(form, { x: 910 }, { x: 0, duration: 0.35, ease: "power3.out" }, S.at("type") - 0.15);
    const fs = [...form.querySelectorAll(".f")], vals = ["•••• •••• •••• 4821", "•• / ••", "•••"], from = S.at("type", "type"), dur = S.at("thats") - from - 0.15;
    S.tick((t) => { const k = Math.max(0, Math.min(1, (t - from) / dur)) * 3; fs.forEach((f, i) => (f.textContent = vals[i].slice(0, Math.round(Math.max(0, Math.min(1, k - i)) * vals[i].length)))); });
    S.sfx("type", from, 1); S.sfx("type", from + 0.5, 1);
    const got = S.at("thats", "that's");
    S.sfx("hit", got, 0.9);
    // The hook takes the card, not the coin.
    const l = A.line(it, { x: 560, y: 640, s: 1.6, swing: 0.3, o: 0, dx: -190, dy: 60, baitS: 1 }, `<div style="width:560px;height:340px;border-radius:38px;background:linear-gradient(120deg,#0f8f8a,#1e3a9e);color:#fff;padding:150px 44px 0;box-shadow:0 26px 60px rgb(10 6 50 / .5)"><b style="font-size:56px;letter-spacing:.06em">•••• 4821</b><p style="font-size:34px;font-weight:650;margin-top:16px">YOUR CARD</p></div>`);
    tl.set(l.h, { o: 1 }, got - 0.1).fromTo(l.h, { y: 900 }, { y: 560, duration: 0.6, ease: "back.out(1.4)" }, got - 0.1);
    S.sfx("reel", got, 0.8);
    tl.to(it.p, { x: 780, look: 1, wide: 0.3, eye: 0.8, duration: 0.3 }, got - 0.1);
    tl.to(form, { opacity: 0.35, duration: 0.2 }, got);

    // ---------- The second scam ----------
    const B = S.scene(S.at("rings") - 0.25, S.at("so") - 0.25, "sky-dusk");
    S.push(B, "left");
    room(B, { wall: "#3f6fb5", win: false, lamp: { x: 250, y: 380 } });
    const g = B.person("grandad", { x: 265, y: 1650, s: 1.75, turn: 0.5, lookX: 0.8, browTilt: 0.8, browY: 0.5, smile: -4, rx: 118, ry: -330, phone: 1, phoneRot: 10, seed: 2 });
    const disc = B.g({ "clip-path": "url(#dd)" });
    B.svg.querySelector("defs").innerHTML += `<clipPath id="dd"><circle cx="760" cy="640" r="270"/></clipPath>`;
    disc.innerHTML = `<circle cx="760" cy="640" r="270" fill="#17124a"/>`;
    const c2 = B.angler({ x: 800, y: 900, s: 0.98, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0.6, eye: 0.6, angry: 0.8 }); disc.append(c2.el);
    const rim = B.g(); rim.innerHTML = `<circle cx="760" cy="640" r="270" fill="none" stroke="#6d5fc4" stroke-width="16"/>`;
    S.sfx("ring", B.start + 0.05, 0.6);
    const s1 = B.html(`<div class="bubble tight" style="font-size:50px;font-weight:700;width:490px">"It's your bank's fraud team"</div>`, { left: 556, top: 940 });
    S.pop(s1, S.at("rings", "they") - 0.05);
    const s2 = B.html(`<div class="bubble tight" style="font-size:50px;font-weight:700;width:490px">"Your card ends 4821, doesn't it?"</div>`, { left: 556, top: 1125 });
    S.pop(s2, S.at("know", "know") - 0.1);
    tl.to(g.p, { wide: 0.8, browY: 1, duration: 0.2 }, S.at("know", "know"));

    // ---------- What to do instead ----------
    const C = S.scene(S.at("so") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.push(C, "up");
    C.stars(30, 420); C.street({ y: 1960, k: 3, n: 4, x: -200 });
    const p2 = S.phone(C, { x: 540, y: 226, w: 860, h: 600, title: "Larkway Parcels" });
    p2.screen.innerHTML = `<div class="bubble tight" style="font-size:50px">We missed you! 📦 Pay £1.45 to rebook your delivery: <span class="link">larkway-redeliver.example</span></div>`;
    const x = C.html(`<div style="border-radius:44px;background:#b91c1c;color:#fff;font-size:62px;font-weight:800;padding:26px 54px;box-shadow:0 26px 60px rgb(60 10 30 / .4)">Don't tap</div>`, { left: 370, top: 640 });
    S.pop(x, S.at("so", "leave") - 0.05, { sound: "stamp", from: 1.35, dur: 0.3 }); tl.set(x, { rotation: -5 }, 0);
    lesson(C, S.at("look") - 0.15, "Parcel text wants money? Look up the company&nbsp;yourself.", { top: 900 });
    S.ending(S.at("end") - 0.2, { line: "Know a hook when you&nbsp;see&nbsp;one.", people: ["zoe", "grandad", "mum", "tom", "dad"] });
    S.mood("sneaky", 0); S.mood("hush", S.at("type") - 0.1); S.mood("tense", got - 0.05); S.mood("bright", S.at("so") - 0.25); S.mood("end", S.at("end") - 0.2);
  },
};
