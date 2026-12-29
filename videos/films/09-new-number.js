import { room, series, lesson } from "../kit/sets.js";

// Learn the trick: the message from a "new number". Facts and wording follow scenarios/01 (Hi Mum).
export default {
  title: "This isn't your son",
  tail: 3.4,
  lead: 0.3,
  lines: [
    { id: "isnt", say: "This *isn't* your son." },
    { id: "sounds", say: "It just sounds like him. / And that's all it has to do.", gap: 0.5 },
    { id: "never", say: "Look at what it never says. / His *name.*", gap: 0.55 },
    { id: "who", say: "Ask who it is, and it says...", gap: 0.7 },
    { id: "guess", say: "guess.", gap: 0.5 },
    { id: "favour", say: "Then comes the favour. / A bill. Due today. / And a new account to pay.", gap: 0.9 },
    { id: "beat", say: "Here's how you *beat* it.", gap: 0.7 },
    { id: "ring", say: "Ring the *old* number.", gap: 0.3 },
    { id: "picks", say: "If he picks up... / you've just caught a scammer.", gap: 0.9 },
    { id: "end", say: "Learn the trick, and you'll see it coming.", gap: 0.95, cap: false },
  ],
  build(S) {
    const { tl } = S;
    series(S, S.at("end") - 0.2);
    const A = S.scene(0, S.at("beat") - 0.25, "sky-dusk");
    A.stars(40, 700); A.street({ y: 1960, k: 3, n: 4, x: -60 });
    const it = A.angler({ x: 560, y: 760, s: 1.12, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0.1, eye: 0.7, angry: 0.5 });
    const ph = S.phone(A, { x: 540, y: 470, w: 910, h: 830, title: "Unknown number" });
    ph.screen.style.justifyContent = "flex-end"; ph.screen.style.gap = "22px";
    ph.screen.innerHTML = `<div class="bubble tight" style="font-size:64px;line-height:1.3">Hi Mum, <span class="mark t-orange m">it's me</span> 🙈 I dropped my phone in the sink. This is my new number x</div>`;
    S.sfx("receive", 0.02, 0.8); S.sfx("buzz", 0, 0.5);
    tl.fromTo(ph, { rotation: -2 }, { rotation: 2, duration: 0.05, yoyo: true, repeat: 7, ease: "none" }, 0.02).to(ph, { rotation: 0, duration: 0.08 }, 0.45);
    tl.fromTo(A.cam, { z: 1.07, y: 900 }, { z: 1, y: 960, duration: 0.9, ease: "power2.inOut" }, 0.3);
    tl.to(it.p, { y: 690, wide: 0.4, duration: 0.3, ease: "back.out(2)" }, S.at("isnt", "isn't") - 0.05); S.sfx("hit", S.at("isnt", "isn't"), 0.7);
    tl.to(it.p, { wide: 0, look: 0.6, head: 6, duration: 0.3 }, S.at("sounds"));
    S.mark(ph.querySelector(".m"), S.at("never", "never"));
    const tag = A.onTop(`<div class="note" style="font-size:54px"><span class="tag t-orange">?</span>Who's "me"?</div>`, { left: 300, top: 620 });
    S.pop(tag, S.at("never", "name") - 0.05, { sound: "pop" }); S.hide(tag, S.at("who") - 0.1);
    tl.to(it.p, { wide: 1, eye: 1.2, angry: 0, duration: 0.15 }, S.at("never", "name")).to(it.p, { wide: 0, eye: 0.7, angry: 0.6, duration: 0.3 }, S.at("who"));
    S.msg(ph.screen, S.at("who", "ask"), "Which one? I've got two!", true);
    S.dots(ph.screen, S.at("who", "it") + 0.1, S.at("guess") - S.at("who", "it") - 0.15);
    S.msg(ph.screen, S.at("guess") - 0.05, "Haha guess 😂");
    tl.to(it.p, { look: 1, head: -7, duration: 0.15, yoyo: true, repeat: 3 }, S.at("who", "it"));
    S.msg(ph.screen, S.at("favour") + 0.1, "Can you do me a favour? I've a bill of <b>£640</b> to pay <b>today</b>");
    S.msg(ph.screen, S.at("favour", "and"), "My bank's locked. Can you send it to this account?");
    tl.to(it.p, { eye: 0.5, angry: 1, head: 8, duration: 0.3 }, S.at("favour"));

    const B = S.scene(S.at("beat") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.push(B, "left");
    room(B, { wall: "#e08a62", win: false, lamp: { x: 860, y: 330 } });
    const mum = B.person("mum", { x: 540, y: 1650, s: 1.9, lid: 0.75, browTilt: -0.5, smile: 8, lookX: 0, rx: 100, ry: -60, phone: 1, glow: 0.7, seed: 0.3 });
    const card = B.html(`<div style="width:520px;border-radius:50px;background:#fff;color:#1b1650;padding:36px 44px;box-shadow:0 26px 60px rgb(60 10 40 / .35)"><p style="font-size:40px;font-weight:700;color:#4338ca">In your contacts</p><p style="font-size:80px;font-weight:800;line-height:1.1">Tom 💜</p><p class="st" style="font-size:44px;font-weight:650;margin-top:4px"></p></div>`, { left: 72, top: 250 });
    S.pop(card, S.at("ring") - 0.1, { sound: "pop" });
    const st = card.querySelector(".st"), call = S.at("ring", "old"), up = S.at("picks", "picks") + 0.35;
    S.tick((t) => (st.textContent = t < call ? "His old number" : t < up ? "Ringing…" : "Hello? Mum? 😴"));
    S.sfx("click", call, 0.8); S.sfx("ring", call + 0.35, 0.5);
    tl.to(mum.p, { rx: 118, ry: -330, phoneRot: 10, headRot: 4, duration: 0.35, ease: "back.out(1.2)" }, call + 0.05);
    tl.to(mum.p, { wide: 0.6, browY: 0.9, browTilt: 0, smile: 14, open: 0.4, duration: 0.2 }, up); S.sfx("pop", up, 0.6);
    tl.to(mum.p, { wide: 0, open: 0, happy: 1, smile: 24, duration: 0.25 }, S.at("picks", "caught"));
    S.sfx("win", S.at("picks", "caught"), 0.7);
    tl.to(card, { scale: 0.92, duration: 0.2 }, S.at("picks", "you've"));
    lesson(B, S.at("picks", "scammer") - 0.15, "New number? Ring the old&nbsp;one.", { top: 545, sound: null });
    S.ending(S.at("end") - 0.2, { line: "Practise this one free. About&nbsp;3&nbsp;minutes.", people: ["amina", "tom", "mum", "dad", "nan"] });
    S.mood("sneaky", 0); S.mood("hush", S.at("who")); S.mood("tense", S.at("favour") - 0.1); S.mood("bright", S.at("beat") - 0.25); S.mood("end", S.at("end") - 0.2);
  },
};
