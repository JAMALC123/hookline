import { rooftops, room, WATER, tags } from "../kit/sets.js";
import { el } from "../kit/stage.js";

// Film 2: Check. One scam text, taken apart, then the checker doing it for you.
export default {
  title: "This text looks fine. It isn't.",
  tail: 4,
  lines: [
    { id: "fine", say: "This text looks fine. It *isn't.*" },
    { id: "apart", say: "Let's take it apart.", gap: 0.35 },
    { id: "one", say: "One. Money you weren't expecting. / It gets your hopes up, / so you act before you think.", gap: 0.6 },
    { id: "two", say: "Two. A deadline. / It's there to stop you asking anyone.", gap: 0.55 },
    { id: "three", say: "Three. The link. It starts with the company's name. / But the part that counts / is at the *end.*", gap: 0.55 },
    { id: "else", say: "And that belongs to somebody else.", gap: 0.4 },
    { id: "tired", say: "That's a lot to spot when you're tired, or worried, or in a hurry.", gap: 0.7 },
    { id: "let", say: "So let *Hookline* look.", gap: 0.5 },
    { id: "paste", say: "Paste the message, or add a screenshot.", gap: 0.35 },
    { id: "see", say: "You see the warning signs, why they matter, / and what to do next.", gap: 1.35 },
    { id: "guess", say: "Got a message you're not sure about? / Don't guess. *Check* *it.*", gap: 0.7 },
    { id: "end", say: "Your first check is free.", gap: 0.95, cap: false },
  ],
  build(S) {
    const { tl } = S;

    // ---------- 1. A text arrives ----------
    const A = S.scene(0, S.at("three", "but") - 0.25, "sky-dusk");
    A.stars(30, 420);
    A.street({ y: 2010, k: 3, n: 4, x: -200 });
    const ang = A.angler({ x: 560, y: 1060, s: 1, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0.2, eye: 0.7 });
    const ph = S.phone(A, { x: 540, y: 392, w: 900, h: 890, title: "New message" });
    ph.screen.style.padding = "34px 30px"; ph.screen.style.gap = "24px";
    ph.screen.innerHTML = `<div class="from"><span>M</span>Merrowby Water</div><div class="bubble" style="font-size:51px;line-height:1.62">${WATER}</div>`;
    const bub = ph.querySelector(".bubble"), T = tags(ph);
    [1, 2, 3].forEach((n) => (T[n].tag.style.opacity = 0));
    tl.fromTo(ph, { rotation: -2.5 }, { rotation: 2.5, duration: 0.05, yoyo: true, repeat: 9, ease: "none" }, 0.02).to(ph, { rotation: 0, duration: 0.1 }, 0.55);
    S.sfx("buzz", 0, 0.8);
    S.sfx("receive", 0.1, 0.7);
    // He comes up behind the phone on "isn't".
    tl.to(ang.p, { y: 640, duration: 0.5, ease: "back.out(1.4)" }, S.at("fine", "isn't") - 0.1);
    S.sfx("whoosh", S.at("fine", "isn't") - 0.15, 0.5);
    tl.fromTo(A.cam, { z: 1.09, y: 900 }, { z: 1, y: 960, duration: 2.4, ease: "power2.out" }, 0);
    tl.to(ang.p, { look: -0.4, head: -5, duration: 0.3 }, S.at("apart"));

    const note = (n, colour, title, more, t, out) => {
      const e = A.onTop(`<div class="note"><span class="tag ${colour}">${n}</span><div>${title}<small>${more}</small></div></div>`, { left: 90, top: 1098, width: 900 });
      S.pop(e, t, { sound: null, from: 0.8 });
      if (out) S.out(e, out, { dy: 0, dur: 0.18 });
    };
    S.mark(T[1].mark, S.at("one", "money"), T[1].tag);
    note(1, "t-orange", "Refund", "A surprise gets your hopes up", S.at("one", "money") + 0.25, S.at("two") - 0.1);
    tl.to(ang.p, { wide: 0.6, look: 0.3, duration: 0.2 }, S.at("one", "money"));
    S.mark(T[2].mark, S.at("two", "a"), T[2].tag);
    note(2, "t-red", "Urgency", "No time to think, or ask", S.at("two", "a") + 0.25, S.at("three") - 0.1);
    tl.to(ang.p, { wide: 1, eye: 1, y: 700, head: 6, duration: 0.3 }, S.at("two", "a"));
    S.mark(T[3].mark, S.at("three", "the"), T[3].tag);
    note(3, "t-violet", "Odd link", "Whose website is it, really?", S.at("three", "the") + 0.25);
    tl.to(ang.p, { eye: 1.2, y: 770, head: -8, duration: 0.3 }, S.at("three", "the"));

    // ---------- 2. The link, close up ----------
    const L = S.scene(S.at("three", "but") - 0.25, S.at("tired") - 0.25, "sky-night");
    S.iris(L, 540, 900);
    L.stars(50, 1200);
    const link = L.html(`<div style="font-weight:800;letter-spacing:-.02em;color:#fff;line-height:1.05"><div class="a" style="font-size:104px;color:#a9a1e6">merrowby-water.</div><div class="b" style="font-size:112px;display:inline-block;margin-top:26px;padding:14px 26px 22px;margin-left:-26px;border-radius:26px;position:relative"><i style="position:absolute;inset:0;border-radius:26px;background:#ddd6fe;transform-origin:0 50%"></i><span style="position:relative">claim-refund<br>.example</span></div></div>`, { left: 96, top: 330, width: 930 });
    const [a, b] = link.children;
    S.rise(a, L.start + 0.12, { dy: 40 }); S.rise(b, L.start + 0.25, { dy: 40 });
    const end = S.at("three", "end");
    tl.fromTo(b.querySelector("i"), { scaleX: 0 }, { scaleX: 1, duration: 0.35, ease: "power2.inOut" }, end - 0.1).to(b, { color: "#1b1650", duration: 0.2 }, end);
    tl.to(a, { opacity: 0.45, duration: 0.3 }, end);
    S.sfx("mark", end - 0.1, 1);
    const lab = L.html(`<div style="color:#fff;font-size:46px;font-weight:700">Just decoration</div>`, { left: 100, top: 258 });
    const lab2 = L.html(`<div style="color:#fff;font-size:46px;font-weight:700">Who really owns it</div>`, { left: 100, top: 790 });
    S.rise(lab, end - 0.55, { dy: 20 }); S.rise(lab2, end + 0.25, { dy: 20 });
    // The owner turns up, caught in the light.
    const own = L.angler({ x: 720, y: 2250, s: 1.25, flip: -1, bucket: 1, look: 0.6, eye: 0.7, rod: -58 });
    tl.to(own.p, { y: 1310, duration: 0.5, ease: "back.out(1.3)" }, S.at("else", "somebody") - 0.12);
    S.sfx("wrong", S.at("else", "somebody"), 0.9);
    tl.to(own.p, { wide: 1, eye: 1.25, head: 8, duration: 0.18 }, S.at("else", "else"));
    tl.fromTo(L.cam, { z: 1 }, { z: 1.05, duration: 5, ease: "none" }, L.start);

    // ---------- 3. The end of a long day ----------
    const M = S.scene(S.at("tired") - 0.25, S.at("let") - 0.2, "sky-dusk");
    S.push(M, "left");
    room(M, { wall: "#5b4bb5", win: { x: 80, y: 300, w: 340, h: 440 }, lamp: { x: 860, y: 330 } });
    const mum = M.person("mum", { x: 540, y: 1640, s: 1.95, lid: 0.5, smile: -3, browTilt: 0.7, lookY: 0.9, lookX: 0.5, turn: 0.4, rx: 96, ry: -96, phone: 1, glow: 0.9, seed: 0.2, headRot: 6 });
    tl.to(mum.p, { lid: 0.1, headY: 24, headRot: 12, duration: 0.7, ease: "sine.in" }, S.at("tired", "tired") - 0.1).to(mum.p, { lid: 1.1, headY: 0, headRot: 0, browTilt: 1.1, browY: 0.8, duration: 0.18 }, S.at("tired", "worried"));
    tl.to(mum.p, { rx: 110, ry: -130, headRot: -4, lookX: 0.8, duration: 0.2 }, S.at("tired", "hurry") - 0.25);
    [[640, 520, "Mum, where's my kit?"], [110, 850, "Meeting moved to 5"], [560, 330, "Dinner?? 🍕"]].forEach(([x, y, t], i) => S.pop(M.html(`<div class="bubble tight" style="font-size:40px;padding:20px 28px">${t}</div>`, { left: x, top: y }), S.at("tired", ["tired", "worried", "hurry"][i]) - 0.15, { sound: "receive", gain: 0.6 }));

    // ---------- 4. The checker does it ----------
    const C = S.scene(S.at("let") - 0.2, S.at("guess") - 0.25, "sky-dusk");
    S.push(C, "up");
    C.stars(30, 420);
    C.street({ y: 1960, k: 3, n: 4, x: -60 });
    const h1 = C.html(`<div class="big" style="font-size:118px">Is this message a&nbsp;scam?</div>`, { left: 72, top: 216, width: 960 });
    S.rise(h1, C.start + 0.1);
    const card = C.html(`<div class="card"><p style="font-weight:750;font-size:46px">Paste the message here</p><div class="box" style="margin-top:24px;height:330px;border:5px solid #818cf8;border-radius:34px;background:#f5f7ff;padding:28px 32px;font-size:41px;line-height:1.38;font-weight:500;overflow:hidden"><span></span></div><div style="display:flex;gap:26px;margin-top:34px"><div class="shot" style="flex:1;display:grid;place-items:center;border:5px solid #4338ca;border-radius:34px;font-size:39px;font-weight:750;color:#312e81;text-align:center;line-height:1.1">Add a screenshot</div><div class="go" style="flex:1.25;font-size:45px;padding:0 22px;text-align:center;line-height:1.1">Check this message</div></div></div>`, { left: 60, top: 520, width: 960 });
    card.style.padding = "44px 48px 60px";
    S.rise(card, C.start + 0.2, { dy: 160, dur: 0.6 });
    const words = card.querySelector(".box span"), text = "Merrowby Water: you're owed a refund of £84.20. Claim it before 6pm today or it will be cancelled: merrowby-water.claim-refund.example";
    const pasted = S.at("paste", "message") - 0.05;
    S.tick((t) => (words.textContent = t >= pasted ? text : ""));
    tl.fromTo(card.querySelector(".box"), { backgroundColor: "#ddd6fe" }, { backgroundColor: "#f5f7ff", duration: 0.5, immediateRender: false }, pasted);
    S.sfx("send", pasted, 0.9);
    tl.fromTo(card.querySelector(".shot"), { scale: 1 }, { scale: 1.05, duration: 0.15, yoyo: true, repeat: 1 }, S.at("paste", "screenshot"));
    const go = S.end("paste") + 0.1;
    S.press(card.querySelector(".go"), go);
    // Scanning, then the result.
    const p2 = S.phone(C, { x: 540, y: 212, w: 900, h: 1080, title: "Checking your message…" });
    p2.screen.style.padding = "30px 28px"; p2.screen.style.gap = "22px";
    p2.screen.innerHTML = `<div class="bubble" style="font-size:47px;line-height:1.56">${WATER}</div>`;
    const b2 = p2.querySelector(".bubble"), U = tags(p2);
    [1, 2, 3].forEach((n) => (U[n].tag.style.opacity = 0));
    tl.fromTo(p2, { opacity: 0, y: 260, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: "back.out(1.2)" }, go + 0.16);
    tl.to([card, h1], { opacity: 0, duration: 0.2 }, go + 0.2);
    S.scan(b2, go + 0.42, 0.85);
    const done = go + 1.28;
    S.tick((t) => (p2.bar.textContent = t < done ? "Checking your message…" : "The message you checked"));
    const red = C.html(S.verdict("scam", "This looks like a scam", "Don't click, call or reply."), { left: 70, top: 800, width: 940 });
    S.pop(red, done, { sound: "stamp", from: 1.25, dur: 0.3 });
    [1, 2, 3].forEach((n) => S.mark(U[n].mark, S.at("see", "warning") - 0.1 + (n - 1) * 0.3, U[n].tag));
    const why = C.html(`<div class="card" style="font-size:42px;font-weight:600;line-height:1.3"><div class="r"><b style="font-size:46px;font-weight:800">Urgency</b><br>Scammers rush you so you act before you can think or ask someone.</div></div>`, { left: 70, top: 1015, width: 940 });
    why.style.padding = "34px 46px";
    S.rise(why, S.at("see", "why") - 0.05, { sound: "pop", dy: 60 });
    const todo = C.html(`<div class="card" style="font-size:44px;font-weight:650;line-height:1.36"><b style="font-size:48px;font-weight:800">What to do now</b><br>1. Don't tap the link.<br>2. Forward the text to 7726, then delete it.</div>`, { left: 70, top: 1015, width: 940 });
    todo.style.padding = "34px 46px";
    S.hide(why, S.at("see", "and") - 0.05, 0.12);
    S.rise(todo, S.at("see", "and"), { sound: "pop", dy: 60 });

    // ---------- 5. Don't guess ----------
    const D = S.scene(S.at("guess") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.push(D, "left");
    room(D, { wall: "#3f6fb5", win: { x: 670, y: 330, w: 320, h: 420 }, lamp: { x: 430, y: 236 } });
    const dad = D.person("grandad", { x: 540, y: 1640, s: 1.95, lookX: 0.4, lookY: 0.8, browTilt: 0.6, browY: 0.5, smile: -3, rx: 90, ry: -110, phone: 1, glow: 1, turn: 0.3, seed: 1.2 });
    const q1 = D.html(`<div class="bubble tight" style="font-size:58px;font-weight:750;border-radius:56px 56px 12px 56px">Is it real?<br>Should I tap it?</div>`, { left: 90, top: 352 });
    S.pop(q1, S.at("guess", "message") - 0.1);
    const chk = S.at("guess", "check");
    S.hide(q1, chk - 0.35, 0.15);
    const btn = D.html(`<div class="go" style="font-size:62px;min-height:150px">Check this message</div>`, { left: 130, top: 352, width: 820 });
    S.pop(btn, chk - 0.32, { sound: "pop" });
    S.press(btn, chk + 0.12);
    tl.to(dad.p, { lookX: 0, lookY: -0.5, browTilt: 0, browY: 0.9, smile: 20, headRot: -3, duration: 0.3 }, chk + 0.1).to(dad.p, { happy: 1, duration: 0.01 }, chk + 0.45);

    S.ending(S.at("end") - 0.2, { line: "Don't guess. Check&nbsp;it.", small: "Your first check is free", people: ["zoe", "grandad", "mum", "amina", "dad"] });

    S.mood("sneaky", 0); S.mood("tense", S.at("three", "but") - 0.25); S.mood("sneaky", S.at("tired") - 0.25); S.mood("bright", S.at("let") - 0.2); S.mood("end", S.at("end") - 0.2);
  },
};
