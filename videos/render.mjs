// Draws a film. Needs Playwright's Chromium and ffmpeg.
//   node render.mjs <film> [--wide] --sheet 0.5,2,3.5   -> a contact sheet, to look at
//   node render.mjs <film> [--wide]                      -> every frame, as out/<film>/<shape>.silent.mp4
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? "/opt/node22/lib/node_modules/")("playwright");

const root = dirname(fileURLToPath(import.meta.url));
const [film, ...rest] = process.argv.slice(2);
const opt = (n) => { const i = rest.indexOf(`--${n}`); return i < 0 ? null : (rest[i + 1] ?? true); };
const wide = rest.includes("--wide"), FPS = 30, WORKERS = Number(opt("workers") ?? 4);
const shape = wide ? "wide" : "tall";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const server = createServer((req, res) => {
  const p = join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !existsSync(p)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": TYPES[extname(p)] ?? "application/octet-stream" }).end(readFileSync(p));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const [W, H] = wide ? [1920, 1080] : [1080, 1920];
const browser = await chromium.launch();
async function open() {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://127.0.0.1:${server.address().port}/kit/index.html?film=${film}&wide=${wide ? 1 : 0}`);
  await page.waitForFunction("window.ready", null, { timeout: 15000 }).catch(() => { throw new Error(errors.join("\n") || "The film didn't load"); });
  return page;
}
const out = join(root, "out", film);
mkdirSync(out, { recursive: true });
const first = await open();
const info = await first.evaluate("window.ready");
writeFileSync(join(out, "cues.json"), JSON.stringify(info));

if (opt("sheet")) {
  const times = opt("sheet") === "auto" ? Array.from({ length: Math.ceil(info.duration / Number(opt("every") ?? 1.5)) }, (_, i) => i * Number(opt("every") ?? 1.5)) : opt("sheet").split(",").map(Number);
  const files = [];
  for (const [i, t] of times.entries()) {
    await first.evaluate((x) => window.S.seek(x), t);
    const f = join(out, `_s${i}.jpg`);
    await first.screenshot({ path: f, type: "jpeg", quality: 88 });
    files.push(f);
  }
  const cols = Number(opt("cols") ?? (wide ? 3 : 6)), sw = Math.round(Number(opt("size") ?? (wide ? 640 : 330)));
  const label = times.map((t, i) => `[${i}:v]scale=${sw}:-2,drawtext=text='${t.toFixed(2)}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.7[v${i}]`).join(";");
  const sh = Math.round((sw * H) / W / 2) * 2;
  const layout = times.map((_, i) => `${(i % cols) * (sw + 6)}_${Math.floor(i / cols) * (sh + 6)}`).join("|");
  const args = files.flatMap((f) => ["-i", f]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args, "-filter_complex", times.length > 1 ? `${label};${times.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${times.length}:layout=${layout}:fill=black` : label.replace(/\[v0\]$/, ""), "-frames:v", "1", "-q:v", "3", join(out, `sheet-${shape}.jpg`)]);
  execFileSync("rm", files);
  console.log(`duration ${info.duration.toFixed(1)} s, sheet of ${times.length}`);
} else {
  const total = Math.round(info.duration * FPS), per = Math.ceil(total / WORKERS), started = Date.now();
  const parts = await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
    const page = w ? await open() : first, file = join(out, `_${shape}${w}.mp4`);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", "-threads", "1", file], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((r, j) => ff.on("close", (c) => (c ? j(new Error("ffmpeg")) : r())));
    const cdp = await page.context().newCDPSession(page);
    for (let f = w * per; f < Math.min(total, (w + 1) * per); f++) {
      await page.evaluate((t) => window.S.seek(t), f / FPS);
      const { data } = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 95, optimizeForSpeed: true });
      if (!ff.stdin.write(Buffer.from(data, "base64"))) await new Promise((r) => ff.stdin.once("drain", r));
    }
    ff.stdin.end();
    await done;
    return file;
  }));
  writeFileSync(join(out, "_list.txt"), parts.map((p) => `file '${p}'`).join("\n"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(out, "_list.txt"), "-c", "copy", join(out, `${shape}.silent.mp4`)]);
  execFileSync("rm", [...parts, join(out, "_list.txt")]);
  console.log(`${film} ${shape}: ${total} frames in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
await browser.close();
server.close();
