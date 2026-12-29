import { series, lesson, room } from "../kit/sets.js";

// Learn the trick: the "safe account". The bank and police lines follow lib/worst-day.ts and the Scam Radar's sources.
export default {
  title: "Your bank will never say this",
  tail: 3.4,
  lead: 0.35,
  lines: [
    { id: "never", say: "Your bank will *never* say this." },
    { id: "caller", voice: "caller", fx: "phone", label: "The caller", say: "Someone's taking your money, right now. / Move it to a safe account.", gap: 0.35 },
    { id: "belongs", say: "That account belongs to the *scammer.*", gap: 0.6 },
    { id: "name", say: "They might know your name. / They might know your bank. / Even the number can look right.", gap: 0.5 },
    { id: "stay", say: "And they'll tell you *not* to hang up.", gap: 0.5 },
    { id: "hang", say: "So *hang* *up.*", gap: 0.6 },
    { id: "ring", say: "Then ring {159,|one five nine,} / or the number on your card.", gap: 0.7 },
    { id: "mind", say: "If it really was your bank, / they won't mind at all.", gap: 0.5 },
    { id: "end", say: "Learn the trick, and you'll see it coming.", gap: 1.25, cap: false },
  ],
  build(S) {
    const { tl } = S;
    series(S, S.at("end") - 0.2);

    // ---------- 1. The call ----------
    const A = S.scene(0, S.at("belongs") - 0.25, "sky-dusk");
    A.el.firstElementChild.style.background = "linear-gradient(#1e3a8a,#3730a3 50%,#5b21b6)";
    const call = A.html(`<div style="text-align:center;color:#fff"><div class="av" style="width:300px;height:300px;margin:0 auto;border-radius:50%;background:#6d28d9;display:grid;place-items:center;font-size:156px;font-weight:800">H</div><p style="font-size:100px;font-weight:800;margin-top:40px;line-height:1">Halden Bank</p><p class="st" style="font-size:50px;font-weight:600;margin-top:18px;color:#e6e3ff"></p></div>`, { left: 90, top: 270, width: 900 });
    const st = call.querySelector(".st"), up = S.at("caller") - 0.2;
    S.tick((t) => (st.textContent = t < up ? "is calling…" : `00:0${Math.min(9, Math.floor(t - up))}`));
    S.sfx("ring", 0, 0.7); S.sfx("click", up, 0.7);
    tl.fromTo(call.querySelector(".av"), { boxShadow: "0 0 0 0px rgba(255,255,255,.4)" }, { boxShadow: "0 0 0 90px rgba(255,255,255,0)", duration: 0.9, repeat: 1, ease: "power1.out" }, 0);
    tl.fromTo(call, { rotation: -1.4 }, { rotation: 1.4, duration: 0.06, yoyo: true, repeat: 19, ease: "none" }, 0).to(call, { rotation: 0, duration: 0.1 }, 1.25);
    const wave = A.html(`<div style="display:flex;gap:14px;align-items:center;justify-content:center;height:230px">${Array(25).fill(`<i style="width:20px;border-radius:14px;background:#fff"></i>`).join("")}</div>`, { left: 90, top: 860, width: 900 });
    S.tick((t) => { const v = S.loud(["caller"], t); [...wave.children].forEach((b, i) => (b.style.height = `${20 + v * 200 * Math.abs(Math.sin(t * 12 + i * 1.7)) * (1 - Math.abs(i - 12) / 14)}px`)); });
    const quote = A.html(`<div class="bubble tight" style="font-size:66px;font-weight:800;border-radius:54px;padding:34px 48px;white-space:nowrap">"a safe account"</div>`, { left: 250, top: 1100 });
    S.pop(quote, S.at("caller", "safe") - 0.05, { sound: "hit", gain: 0.6 });

    // ---------- 2. Whose account it is ----------
    const B = S.scene(S.at("belongs") - 0.25, S.at("hang") - 0.25, "sky-night");
    S.push(B, "up");
    B.stars(40, 900); B.street({ y: 1960, k: 3, n: 4, x: -60 });
    const him = B.angler({ x: 540, y: 1180, s: 1.55, flip: -1, bucket: 0, rodO: 0, kick: 0, look: 0, eye: 0.6, angry: 0.8 });
    tl.fromTo(him.p, { y: 1700 }, { y: 1180, duration: 0.45, ease: "back.out(1.3)" }, S.at("belongs", "scammer") - 0.2); S.sfx("wrong", S.at("belongs", "scammer"), 0.7);
    const acc = B.html(`<div class="card" style="padding:34px 46px;width:720px"><p style="font-size:42px;font-weight:700;color:#4338ca">Safe account</p><p style="font-size:62px;font-weight:800;margin-top:6px">Belongs to: <span class="own" style="background:#fecaca;border-radius:14px;padding:0 14px"></span></p></div>`, { left: 180, top: 250 });
    S.rise(acc, S.at("belongs") - 0.1, { dy: 60 });
    const own = acc.querySelector(".own");
    S.tick((t) => (own.textContent = t < S.at("belongs", "scammer") - 0.05 ? "???" : "him"));
    S.hide(acc, S.at("name") - 0.15);
    ["Your name", "Your bank", "The number"].forEach((t, i) => {
      const at = [S.at("name", "name"), S.at("name", "bank"), S.at("name", "number")][i] - 0.1;
      S.pop(B.onTop(`<div class="note" style="font-size:54px;padding:22px 40px 22px 24px"><span style="width:76px;height:76px;flex:none;border-radius:50%;background:#1b1650;color:#ffd3a0;display:grid;place-items:center;font-size:46px;font-weight:800">✓</span>${t}</div>`, { left: [70, 560, 250][i], top: [250, 400, 1130][i] }), at, { sound: "pop" });
      tl.to(him.p, { head: i % 2 ? 6 : -6, look: [0.7, -0.7, 0][i], duration: 0.2 }, at);
    });
    const dont = B.onTop(`<div class="bubble tight" style="font-size:64px;font-weight:800;border-radius:54px 54px 54px 14px;padding:32px 46px;white-space:nowrap">"Stay on the line!"</div>`, { left: 330, top: 580 });
    S.pop(dont, S.at("stay", "not") - 0.1, { sound: "hit", gain: 0.5 });
    tl.to(him.p, { wide: 0.7, eye: 1, angry: 1, duration: 0.15 }, S.at("stay", "not"));

    // ---------- 3. Hang up ----------
    const C = S.scene(S.at("hang") - 0.25, S.at("ring") - 0.25, "sky-dusk");
    C.el.firstElementChild.style.background = "#b91c1c";
    const big = C.html(`<div class="big" style="font-size:300px;text-align:center;line-height:.95">Hang up.</div>`, { left: 40, top: 420, width: 1000 });
    tl.fromTo(big, { scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: "power3.in" }, S.at("hang", "hang") - 0.18);
    S.sfx("stamp", S.at("hang", "hang"), 1); S.sfx("hangup", S.at("hang", "hang") + 0.35, 0.7);
    tl.fromTo(C.cam, { shake: 0 }, { shake: 1.4, duration: 0.05 }, S.at("hang", "hang")).to(C.cam, { shake: 0, duration: 0.4 }, S.at("hang", "hang") + 0.08);
    S.capAt(S.at("hang") - 0.1, S.at("ring") - 0.2, 1330);

    // ---------- 4. Ring them yourself ----------
    const D = S.scene(S.at("ring") - 0.25, S.at("end") - 0.2, "sky-dusk");
    S.push(D, "left");
    room(D, { wall: "#0f7f8a", win: false, lamp: { x: 860, y: 330 } });
    const nan = D.person("nan", { x: 700, y: 1690, s: 1.6, smile: 8, rx: 118, ry: -330, phone: 1, phoneRot: 10, turn: -0.3, lid: 0.8, browTilt: -0.3, seed: 0.5 });
    const n159 = D.html(`<div style="color:#fff"><p style="font-size:330px;font-weight:800;letter-spacing:-.02em;line-height:.9">159</p></div>`, { left: 66, top: 250 });
    S.pop(n159, S.at("ring", "159") - 0.08, { sound: "hit", gain: 0.6, from: 0.7 }); [0, 1, 2].forEach((i) => S.sfx("click", S.at("ring", "159") + i * 0.25, 0.7));
    const or = D.html(`<div style="width:440px;height:276px;border-radius:32px;background:linear-gradient(120deg,#5b21b6,#1e3a9e);color:#fff;box-shadow:0 26px 60px rgb(10 30 60 / .45);overflow:hidden"><div style="height:58px;margin-top:32px;background:#120e3d"></div><p style="font-size:28px;font-weight:650;margin:28px 32px 6px">Need help? Call us:</p><p style="margin:0 32px;font-size:42px;font-weight:800;letter-spacing:.04em">020 7946 0000</p></div>`, { left: 70, top: 600 });
    S.pop(or, S.at("ring", "number") - 0.1, { sound: "pop" }); tl.set(or, { rotation: -4 }, 0);
    tl.to(nan.p, { smile: 20, happy: 1, headRot: 4, duration: 0.3 }, S.at("mind", "won't"));
    tl.to([n159, or], { opacity: 0, x: -300, duration: 0.25, ease: "power2.in" }, S.at("mind") - 0.15);
    lesson(D, S.at("mind") + 0.05, "Asked to move money? Hang up. Ring your bank&nbsp;yourself.", { top: 250 });

    S.ending(S.at("end") - 0.2, { line: "Know a hook when you&nbsp;see&nbsp;one.", people: ["priya", "nan", "dad", "grandad", "amina"] });
    S.mood("hush", 0); S.mood("tense", S.at("belongs") - 0.25); S.mood("hush", S.at("hang") - 0.25); S.mood("bright", S.at("ring") - 0.25); S.mood("end", S.at("end") - 0.2);
  },
};
