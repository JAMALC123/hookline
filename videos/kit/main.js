// Loads the film named in the address and gets it ready to draw.
import { Stage } from "./stage.js";

const q = new URLSearchParams(location.search);
const [{ default: film }, timing, brand] = await Promise.all([
  import(`../films/${q.get("film")}.js`),
  fetch(`../out/${q.get("film")}/timing.json`).then((r) => r.json()),
  fetch("../brand.json").then((r) => r.json()),
]);
await document.fonts.load("800 40px Hyper");
await document.fonts.ready;
const S = new Stage(film, timing, brand, q.get("wide") === "1");
window.S = S;
S.seek(0);
window.ready = { duration: S.duration, cues: S.cues.sort((a, b) => a.t - b.t), moods: S.moods, W: S.W, H: S.H };
