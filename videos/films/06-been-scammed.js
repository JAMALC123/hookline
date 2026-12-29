import { room } from "../kit/sets.js";

// Film 6: the free help for somebody who has just been scammed. Slow, kind and useful even if they never visit us.
// Every step here is in lib/worst-day.ts, where the sources and the re-check date are.
export default {
  title: "Been scammed? Do this now",
  tail: 4.4,
  lead: 0.5,
  lines: [
    { id: "click", say: "You clicked. You paid. / And your stomach's just dropped." },
    { id: "breathe", say: "Breathe.", gap: 0.8 },
    { id: "crime", say: "This is a *crime.* It isn't your *fault.*", gap: 1.1 },
    { id: "here", say: "Here's what to do, right now.", gap: 0.7 },
    { id: "one", say: "One. Stop all contact. / Hang up, and don't send any more.", gap: 0.55 },
    { id: "two", say: "Two. Ring your bank. / In the UK, dial *{159|one five nine},* / or use the number on your card.", gap: 0.6 },
    { id: "say", say: "Say: I've been scammed. / Ask them to stop the payment.", gap: 0.4 },
    { id: "three", say: "Three. Lock them out. / Change your passwords, *email* first.", gap: 0.6 },
    { id: "rest", say: "Then Hookline takes you through the rest, one step at a time.", gap: 0.7 },
    { id: "parts", say: "Reporting it. / Asking for your money back. / And getting some support.", gap: 0.35 },
    { id: "free", say: "It's *free,* for anyone. No account needed.", gap: 0.6 },
    { id: "save", say: "So save this video. / Somebody you love might need it one day.", gap: 0.7 },
    { id: "end", say: "Hookline. Look out for each other.", gap: 0.95, cap: false },
  ],
  build(S) {
    const { tl } = S, icon = S.constructor.icon;

    // ---------- 1. The moment it lands ----------
    const A = S.scene(0, S.at("here") - 0.3, "sky-night");
    room(A, { wall: "#2f2a78", win: { x: 80, y: 300, w: 320, h: 420 }, lamp: false });
    // The room starts dark and the morning comes in as the voice says to breathe.
    const warm = A.g(); warm.innerHTML = `<rect x="-400" y="-400" width="1900" height="2800" fill="#8a78d8"/><circle cx="240" cy="520" r="900" fill="url(#lampglow)"/><g transform="translate(80 300)"><rect x="-18" y="-18" width="356" height="456" rx="6" fill="#fff"/><rect width="320" height="420" fill="#ffd9b8"/><circle cx="215" cy="190" r="62" fill="#fff3df"/><path d="M0 420v-90l40 -34 40 34v-20l70 -44 70 44v30l50 -40 50 40v80z" fill="#c8674f"/><path d="M160 0v420M0 210h320" stroke="#fff" stroke-width="12"/><rect x="-34" y="434" width="388" height="24" rx="5" fill="#fff"/></g>`;
    tl.fromTo(warm, { opacity: 0 }, { opacity: 1, duration: 3.4, ease: "sine.inOut" }, S.at("breathe") - 0.1);
    const dad = A.person("dad", { x: 560, y: 1660, s: 1.95, phone: 1, glow: 1, rx: 96, ry: -110, lookX: 0.4, lookY: 0.9, smile: 2, seed: 2.4 });
    const paid = A.html(`<div class="note" style="font-size:54px;border-radius:50px"><span style="width:84px;height:84px;flex:none">${icon.tick}</span><div>Payment sent<small>£380.00</small></div></div>`, { left: 470, top: 300 });
    S.pop(paid, S.at("click", "paid") - 0.05, { sound: "send" });
    const sink = S.at("click", "stomach's");
    tl.to(dad.p, { wide: 0.7, browTilt: 1.1, browY: 1, smile: -10, duration: 0.25 }, sink - 0.1).to(dad.p, { headY: 16, rx: 120, ry: 40, lookY: 0.2, duration: 0.6, ease: "sine.inOut" }, sink + 0.2);
    tl.to(paid, { y: 90, opacity: 0, duration: 0.9, ease: "power1.in" }, sink + 0.3);
    S.sfx("heart", sink - 0.1, 0.9); S.sfx("heart", sink + 0.8, 0.8);
    tl.to(dad.p, { lx: -30, ly: -20, phone: 0, glow: 0, duration: 0.5 }, sink + 0.3);
    // Breathe in, breathe out.
    const br = S.at("breathe");
    const ring = A.html(`<div style="width:560px;height:560px;border-radius:50%;background:radial-gradient(circle,rgb(255 233 219 / .0) 45%,rgb(255 233 219 / .55) 100%)"></div>`, { left: 280, top: 700, opacity: 0 });
    A.svg.before(ring);
    tl.to(dad.p, { lid: 0, wide: 0, browTilt: 0.3, browY: 0.4, smile: 0, headY: -14, duration: 1.0, ease: "sine.inOut" }, br).to(dad.p, { headY: 6, browTilt: 0.2, browY: 0, smile: 6, duration: 1.2, ease: "sine.inOut" }, br + 1.05);
    tl.to(dad.p, { lid: 1, lookX: 0, lookY: 0, headY: 0, lx: -142, ly: 104, smile: 9, browTilt: 0.35, duration: 0.6 }, S.at("crime", "it") - 0.2);
    const kind = A.onTop(`<div class="big" style="font-size:104px;line-height:1.04">It isn't<br>your fault.</div>`, { left: 480, top: 330, width: 560 });
    S.rise(kind, S.at("crime", "it") - 0.1, { dy: 30, dur: 0.6 });
    tl.fromTo(A.cam, { z: 1.12, y: 1000 }, { z: 1, y: 960, duration: S.at("here") - 0.3, ease: "sine.inOut" }, 0);

    // ---------- The steps. The same card each time: a big number, what to do, and a picture of it. ----------
    const step = (from, to, n, title, more, dir = "left") => {
      const sc = S.scene(from, to, "sky-morning");
      S.push(sc, dir, 0.6);
      sc.street({ y: 1960, k: 3, n: 4, x: -60, time: "morning" });
      const top = sc.html(`<div style="display:flex;align-items:center;gap:36px;color:#1b1650"><span style="flex:none;display:grid;place-items:center;width:170px;height:170px;border-radius:50%;background:#1b1650;color:#fff;font-size:104px;font-weight:800">${n}</span><b style="font-size:88px;line-height:1;font-weight:800;letter-spacing:-.025em">${title}</b></div>`, { left: 66, top: 222, width: 960 });
      S.rise(top, from + 0.2, { dy: 50 });
      if (more) S.rise(sc.html(`<p style="font-size:50px;font-weight:650;line-height:1.25;color:#1b1650">${more}</p>`, { left: 70, top: 1196, width: 940 }), from + 1.3, { dy: 30 });
      return sc;
    };

    const H = S.scene(S.at("here") - 0.3, S.at("one") - 0.3, "sky-morning");
    S.iris(H, 540, 900, 0.7);
    H.street({ y: 1960, k: 3, n: 4, x: -200, time: "morning" });
    const head = H.html(`<div class="big" style="color:#1b1650;font-size:150px">Do this right&nbsp;now</div>`, { left: 70, top: 330, width: 960 });
    S.rise(head, H.start + 0.25);
    ["Stop all contact", "Ring your bank", "Lock them out"].forEach((t, i) => S.pop(H.html(`<div class="note" style="font-size:58px;padding:26px 44px 26px 28px;box-shadow:0 20px 50px rgb(120 70 60 / .22)"><span class="tag" style="background:#1b1650">${i + 1}</span>${t}</div>`, { left: 72, top: 720 + i * 158 }), H.start + 0.75 + i * 0.22, { sound: "pop", gain: 0.5 }));

    const s1 = step(S.at("one") - 0.3, S.at("two") - 0.3, 1, "Stop all contact");
    const p1 = S.phone(s1, { x: 540, y: 470, w: 780, h: 800, title: "Fraud team", glow: false });
    p1.screen.style.gap = "20px";
    p1.screen.innerHTML = `<div class="bubble tight" style="font-size:44px">Great, that's gone through 👍</div><div class="bubble tight" style="font-size:44px">One more payment and your money's protected</div><div class="bubble tight" style="font-size:44px">Hello? Are you there?</div>`;
    const bl = s1.html(`<div style="border-radius:44px;background:#b91c1c;color:#fff;font-size:66px;font-weight:800;padding:30px 60px;box-shadow:0 26px 60px rgb(60 10 30 / .4)">Blocked</div>`, { left: 372, top: 830 });
    const cut = S.at("one", "hang");
    tl.to(p1.screen, { filter: "grayscale(1)", opacity: 0.55, duration: 0.4 }, cut + 0.1);
    S.pop(bl, cut + 0.05, { sound: "stamp", from: 1.35, dur: 0.35, gain: 0.7 }); tl.set(bl, { rotation: -5 }, 0);
    S.sfx("hangup", cut - 0.1, 0.6);

    const s2 = step(S.at("two") - 0.3, S.at("three") - 0.3, 2, "Ring your bank");
    const pad = S.phone(s2, { x: 540, y: 470, w: 640, h: 830, title: "Call", glow: false });
    pad.screen.style.cssText += ";align-items:center;padding:34px 40px;gap:20px";
    pad.screen.innerHTML = `<div class="num" style="height:150px;font-size:150px;font-weight:800;line-height:1;letter-spacing:.02em"></div><div style="display:grid;grid-template-columns:repeat(3,136px);gap:18px 30px">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<b data-k="${k}" style="display:grid;place-items:center;height:116px;border-radius:58px;background:#fff;font-size:62px;font-weight:700">${k}</b>`).join("")}</div><div style="width:150px;height:112px;border-radius:56px;background:#166534;display:grid;place-items:center"><svg width="70" height="70" viewBox="0 0 24 24"><path d="M6.6 10.8a15 15 0 0 0 6.600 6.600l2.200-2.200a1 1 0 0 1 1-.25 11.400 11.400 0 0 0 3.600.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.500a1 1 0 0 1 1 1 11.400 11.400 0 0 0 .6 3.600 1 1 0 0 1-.25 1Z" fill="#fff"/></svg></div>`;
    const num = pad.querySelector(".num"), keys = ["159", "159", "159"].map((w, i) => S.at("two", "159") + i * 0.27);
    S.tick((t) => (num.textContent = "159".slice(0, keys.filter((k) => t >= k).length)));
    "159".split("").forEach((k, i) => { const b = pad.querySelector(`[data-k="${k}"]`); tl.to(b, { backgroundColor: "#c4b5fd", scale: 1.1, duration: 0.08 }, keys[i]).to(b, { backgroundColor: "#fff", scale: 1, duration: 0.2 }, keys[i] + 0.12); S.sfx("click", keys[i], 0.8); });
    const cardPic = s2.html(`<div style="width:470px;height:296px;border-radius:34px;background:linear-gradient(120deg,#5b21b6,#1e3a9e);color:#fff;padding:0;box-shadow:0 26px 60px rgb(27 22 80 / .4);overflow:hidden"><div style="height:64px;margin-top:34px;background:#120e3d"></div><p style="font-size:30px;font-weight:650;margin:30px 34px 6px">Need help? Call us:</p><p style="margin:0 34px;font-size:44px;font-weight:800;letter-spacing:.04em">020 7946 0000</p></div>`, { left: 560, top: 1010 });
    S.pop(cardPic, S.at("two", "number") - 0.1, { sound: "pop" }); tl.set(cardPic, { rotation: 5 }, 0);
    S.hide(cardPic, S.at("say") - 0.1);
    const say = s2.html(`<div class="me" style="position:absolute;width:760px;font-size:66px;font-weight:800;line-height:1.15;border-radius:56px 56px 14px 56px;padding:40px 48px;box-shadow:0 26px 60px rgb(27 22 80 / .4)">I've been scammed.<span class="stop" style="display:block;font-size:50px;font-weight:650;margin-top:16px;opacity:0">Please stop the payment.</span></div>`, { left: 250, top: 960 });
    S.pop(say, S.at("say", "i've") - 0.05, { sound: "pop" });
    tl.to(say.querySelector(".stop"), { opacity: 1, duration: 0.3 }, S.at("say", "stop") - 0.2);

    const s3 = step(S.at("three") - 0.3, S.at("rest") - 0.3, 3, "Lock them out");
    const lock = s3.html(`<svg width="420" height="470" viewBox="0 0 42 47"><path class="sh" d="M10 22V13a11 11 0 0 1 22 0v9" fill="none" stroke="#1b1650" stroke-width="5"/><rect x="3" y="20" width="36" height="25" rx="6" fill="#6d28d9"/><circle cx="21" cy="30.500" r="3.800" fill="#fff"/><path d="M21 31v7" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/></svg>`, { left: 330, top: 450 });
    S.pop(lock, s3.start + 0.45, { sound: null });
    tl.fromTo(lock.querySelector(".sh"), { y: -6 }, { y: 0, duration: 0.22, ease: "power3.in" }, S.at("three", "lock") + 0.35); S.sfx("stamp", S.at("three", "lock") + 0.5, 0.6);
    ["Email", "Bank", "Everything else"].forEach((t, i) => S.pop(s3.html(`<div class="note" style="font-size:50px;padding:20px 34px 20px 24px;box-shadow:0 20px 50px rgb(120 70 60 / .22)"><span class="tag" style="background:${i ? "#6d5fc4" : "#1b1650"}">${i + 1}</span>${t}${i ? "" : `<span style="font-weight:600;font-size:40px;color:#5b21b6">&nbsp;first</span>`}</div>`, { left: 90 + i * 70, top: 960 + i * 118 }), S.at("three", ["email", "email", "email"][i]) - 0.55 + i * 0.3, { sound: "pop", gain: 0.5 }));

    // ---------- The rest of it ----------
    const R = S.scene(S.at("rest") - 0.3, S.at("save") - 0.3, "sky-morning");
    S.push(R, "up", 0.6);
    R.street({ y: 1960, k: 3, n: 4, x: -200, time: "morning" });
    const g = S.phone(R, { x: 540, y: 212, w: 880, h: 1080, title: "Straight after a scam", glow: false });
    g.screen.style.cssText += ";background:#fff3ea;padding:34px 34px;gap:18px";
    const STEPS = ["Stop all contact", "Call your bank", "Lock them out of your accounts", "Report it", "Ask for your money back", "Protect your identity", "Get some support"];
    g.screen.innerHTML = STEPS.map((t, i) => `<div class="r" style="display:flex;align-items:center;gap:26px;border-radius:32px;background:#fff;padding:18px 26px;font-size:46px;font-weight:750;line-height:1.1;height:112px"><span style="position:relative;flex:none;width:68px;height:68px;border-radius:50%;background:#ddd0ff;display:grid;place-items:center;font-size:38px;font-weight:800">${i + 1}<i style="position:absolute;inset:0;opacity:0">${icon.tick}</i></span>${t}</div>`).join("");
    const rows = [...g.screen.children];
    rows.forEach((r, i) => S.rise(r, R.start + 0.35 + i * 0.09, { dy: 40 }));
    const tickAt = (i, t) => { tl.to(rows[i].querySelector("i"), { opacity: 1, duration: 0.15 }, t).fromTo(rows[i], { scale: 1 }, { scale: 1.03, duration: 0.14, yoyo: true, repeat: 1 }, t); S.sfx("tick", t, 0.8); };
    [0, 1, 2].forEach((i) => tickAt(i, S.at("rest", "takes") + i * 0.3));
    tickAt(3, S.at("parts", "reporting")); tickAt(4, S.at("parts", "money")); tickAt(5, S.at("parts", "and") - 0.15); tickAt(6, S.at("parts", "support"));
    const fr = R.onTop(`<div style="border-radius:60px;background:#1b1650;color:#fff;padding:34px 60px;text-align:center;box-shadow:0 30px 70px rgb(27 22 80 / .45)"><b style="display:block;font-size:104px;line-height:1;font-weight:800">Free</b><span style="font-size:46px;font-weight:650">for anyone, no account needed</span></div>`, { left: 150, top: 640, width: 780 });
    S.pop(fr, S.at("free", "free") - 0.12, { sound: "chime", gain: 0.6 });
    tl.to(g, { opacity: 0.5, duration: 0.25 }, S.at("free", "free") - 0.12);

    // ---------- Save this ----------
    const V = S.scene(S.at("save") - 0.3, S.at("end") - 0.25, "sky-morning");
    S.push(V, "left", 0.6);
    room(V, { wall: "#e9b99c", win: false, lamp: false });
    V.svg.insertAdjacentHTML("beforeend", `<circle cx="540" cy="900" r="900" fill="url(#lampglow)"/>`);
    const q = V.person("mum", { x: 300, y: 1560, s: 1.95, turn: 0.6, lookX: 0.9, smile: 10, browTilt: 0.3, rx: 170, ry: 20, seed: 0.4 });
    const m = V.person("grandad", { x: 800, y: 1540, s: 1.95, turn: -0.3, lookY: 0.5, smile: -5, browTilt: 0.9, browY: 0.5, seed: 1.6 });
    V.svg.append(q.el);
    const you = S.at("save", "love");
    tl.to(m.p, { smile: 14, browTilt: 0.2, lookX: -0.8, lookY: 0, headRot: -5, duration: 0.5 }, you).to(q.p, { headRot: 5, smile: 20, duration: 0.5 }, you);
    const sv = V.onTop(`<div class="note" style="font-size:62px;padding:30px 54px 30px 36px;box-shadow:0 20px 50px rgb(120 70 60 / .3)"><svg width="72" height="88" viewBox="0 0 18 22"><path d="M2 1h14v20l-7-5.500L2 21Z" fill="#6d28d9"/></svg>Save this video</div>`, { left: 236, top: 290 });
    S.pop(sv, S.at("save", "save") - 0.05, { sound: "pop" });

    S.dark(H.start + 0.15, S.duration);
    S.ending(S.at("end") - 0.25, { line: "Been scammed? It&nbsp;isn't your&nbsp;fault.", small: "Step-by-step help, free for anyone", people: ["amina", "grandad", "mum", "nan", "dad"] });
    S.mood("hush", 0); S.mood("calm", br - 0.1); S.mood("warm", S.at("rest") - 0.3); S.mood("end", S.at("end") - 0.25);
  },
};
