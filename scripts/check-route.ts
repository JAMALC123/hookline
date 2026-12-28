// Tests for the check API (plan step 2.6): limits, rate limits, timeouts and log privacy.
// No network, no API key, no Redis: the check and the limiter are fakes or in-memory.
// Run: npm run check:route
import Anthropic from "@anthropic-ai/sdk";
import { handleCheck, MAX_TEXT_CHARS, MAX_IMAGE_BYTES, sameOrigin, type CheckApiDeps } from "../lib/check-api";
import { clientAddress, personKey, memoryLimiter, type Limiter } from "../lib/ratelimit";
import { checkMessage, type CheckResult, type CreateFn } from "../lib/check";
import type { ScreenshotCheck } from "../lib/screenshot";
import { FALLBACK, type Verdict } from "../lib/verdict";
import type { Lookups } from "../lib/lookups";
import type { StoredCheck } from "../lib/store";

let failed = 0;
let passed = 0;
function ok(cond: unknown, name: string, detail?: string) {
  if (cond) passed++;
  else {
    failed++;
    console.log(`FAIL  ${name}${detail ? `\n        ${detail}` : ""}`);
  }
}

// ---------- Fakes ----------

const CANARY = "CANARY-7f3a-do-not-log";
const URL_ = "https://hookline.test/api/check";

const VERDICT: Verdict = {
  ...FALLBACK,
  verdict: "scam",
  scam_type: "parcel",
  confidence: "high",
  red_flags: [{ flag: "Asks for a fee", evidence: `Pay now ${CANARY}`, source: "message" }],
};

const fakeResult = (v: Verdict = VERDICT): CheckResult => ({
  verdict: v,
  problems: [],
  signals: { codes: ["has_link"], domains: ["evil.shop"] },
  trace: { prompt: "test", escalated: false, calls: [{ model: "fake", ok: true, outcome: "answered", ms: 1 }], lookupMs: 0, totalMs: 1, costUsd: 0.001, decidedBy: "fast" },
});

const allow: Limiter = { check: async () => ({ ok: true, remaining: 19 }) };

function deps(over: Partial<CheckApiDeps> = {}) {
  const logs: string[] = [];
  const seen: { text?: string; image?: number } = {};
  const d: CheckApiDeps = {
    limiter: allow,
    checkText: async (input) => ((seen.text = input.text), fakeResult()),
    checkImage: async (img): Promise<ScreenshotCheck> => ((seen.image = img.length), { ok: true, transcript: `Read: ${CANARY}`, check: fakeResult(), readMs: 5 }),
    log: (l) => logs.push(JSON.stringify(l)),
    ...over,
  };
  return { d, logs, seen };
}

const post = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  new Request(URL_, { method: "POST", body, headers: { host: "hookline.test", ...headers }, ...(body instanceof ReadableStream ? { duplex: "half" } : {}) } as RequestInit);
const postJson = (obj: unknown, headers: Record<string, string> = {}) => post(JSON.stringify(obj), { "content-type": "application/json", ...headers });

function form(fields: [string, string | Blob][]) {
  const f = new FormData();
  for (const [k, v] of fields) f.append(k, v);
  return f;
}
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

async function call(req: Request, over: Partial<CheckApiDeps> = {}) {
  const { d, logs, seen } = deps(over);
  const res = await handleCheck(req, d);
  const body = await res.json();
  return { res, body, logs, seen };
}

async function main() {
  // ---------- Who is asking ----------
  const h = (o: Record<string, string>) => new Headers(o);
  ok(clientAddress(h({ "x-real-ip": "203.0.113.7" })) === "203.0.113.7", "ip: x-real-ip IPv4");
  ok(clientAddress(h({ "x-forwarded-for": "203.0.113.8, 10.0.0.1" })) === "203.0.113.8", "ip: first x-forwarded-for");
  ok(clientAddress(h({})) === "unknown", "ip: missing -> unknown");
  ok(clientAddress(h({ "x-real-ip": "not an ip <script>" })) === "unknown", "ip: junk -> unknown");
  ok(clientAddress(h({ "x-real-ip": "::ffff:198.51.100.4" })) === "198.51.100.4", "ip: IPv4-mapped IPv6 -> IPv4");
  const a = clientAddress(h({ "x-real-ip": "2001:db8:abcd:12:1::5" }));
  const b = clientAddress(h({ "x-real-ip": "2001:db8:abcd:12:ffff:ffff:ffff:1" }));
  const c = clientAddress(h({ "x-real-ip": "2001:db8:abcd:13::1" }));
  ok(a === "2001:0db8:abcd:0012::/64", "ip: IPv6 grouped by /64", a);
  ok(a === b, "ip: same /64 = same person (can't rotate addresses)");
  ok(a !== c, "ip: different /64 = different person");
  ok(clientAddress(h({ "x-real-ip": "::1" })) === "0000:0000:0000:0000::/64", "ip: ::1 expands");

  const k1 = personKey("203.0.113.7", "secret-one")!;
  ok(/^[0-9a-f]{32}$/.test(k1) && !k1.includes("203"), "key: HMAC hex, no raw IP");
  ok(k1 !== personKey("203.0.113.7", "secret-two"), "key: depends on the secret");
  ok(k1 === personKey("203.0.113.7", "secret-one"), "key: stable for the same person");

  // ---------- In-memory limiter ----------
  let t = 1_000_000;
  const lim = memoryLimiter(20, 30, () => t);
  let okCount = 0;
  for (let i = 0; i < 25; i++) if ((await lim.check("p1")).ok) okCount++;
  ok(okCount === 20, "limit: 20 an hour per person", String(okCount));
  const r21 = await lim.check("p1");
  ok(!r21.ok && r21.reason === "person" && r21.retryAfterS > 0, "limit: 21st refused with retry time");
  t += 3_600_001;
  ok((await lim.check("p1")).ok, "limit: allowed again after an hour");
  for (let i = 0; i < 20; i++) await lim.check(`other${i}`);
  const capped = await lim.check("fresh");
  ok(!capped.ok && capped.reason === "service", "limit: service-wide daily cap stops a crowd of addresses");

  // ---------- Happy paths ----------
  {
    const { res, body, logs, seen } = await call(postJson({ text: `Your parcel is waiting ${CANARY}`, channel: "text", sender: "  Royal Post " }));
    ok(res.status === 200 && body.ok && body.kind === "text" && body.verdict.verdict === "scam", "text: 200 with verdict");
    ok(body.checksLeftThisHour === 19, "text: says how many checks are left");
    ok(res.headers.get("cache-control") === "no-store", "text: no-store");
    ok(seen.text?.includes(CANARY), "text: message reaches the checker");
    ok(!logs.join("").includes(CANARY), "log: no message text or quotes", logs.join("\n"));
    ok(logs.length === 1 && JSON.parse(logs[0]).verdict === "scam" && JSON.parse(logs[0]).scamType === "parcel", "log: one line with verdict + type");
    ok(!("trace" in body) && !("problems" in body), "text: no internal trace sent to the browser");
  }
  {
    const { res, body, logs, seen } = await call(post(form([["image", new Blob([PNG], { type: "image/png" })]])));
    ok(res.status === 200 && body.kind === "screenshot" && body.transcript.includes(CANARY), "image: 200 with verdict and transcript");
    ok(seen.image === PNG.length, "image: bytes reach the reader");
    ok(!logs.join("").includes(CANARY), "log: no transcript");
  }
  {
    // Hand-built multipart with a mixed-case boundary, like curl and browsers send.
    const boundary = "----FormBoundaryAbCdEf";
    const head = `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="s.png"\r\nContent-Type: image/png\r\n\r\n`;
    const body = new Uint8Array([...new TextEncoder().encode(head), ...PNG, ...new TextEncoder().encode(`\r\n--${boundary}--\r\n`)]);
    const r = await call(post(body, { "content-type": `multipart/form-data; boundary=${boundary}` }));
    ok(r.res.status === 200 && r.seen.image === PNG.length, "image: mixed-case multipart boundary works", `${r.res.status}`);
  }
  {
    const r = await call(postJson({ text: "hello" }, { origin: "https://hookline.test" }));
    ok(r.res.status === 200, "origin: same site allowed");
  }

  // ---------- Refusals ----------
  const status = async (req: Request, want: number, name: string, over: Partial<CheckApiDeps> = {}) => {
    const r = await call(req, over);
    ok(r.res.status === want && r.body.ok === false && typeof r.body.message === "string", name, `got ${r.res.status} ${JSON.stringify(r.body)}`);
    return r;
  };
  await status(postJson({ text: "hi" }, { origin: "https://evil.example" }), 403, "origin: other website refused");

  // GitHub Codespaces: Origin and Host say localhost, X-Forwarded-Host says github.dev. Allowed in development only.
  const env = process.env as Record<string, string | undefined>;
  const saved = { ...process.env };
  const site = (h: Record<string, string>) => sameOrigin(new Request("https://x.test", { headers: h }));
  const rewritten = { origin: "http://localhost:3000", host: "localhost:3000", "x-forwarded-host": "my-space-3000.app.github.dev" };
  const publicOrigin = { origin: "https://my-space-3000.app.github.dev", host: "localhost:3000" };
  env.CODESPACE_NAME = "my-space";
  env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN = "app.github.dev";
  delete env.PORT;
  env.NODE_ENV = "development";
  ok(site(rewritten) && site(publicOrigin), "origin: local play in a Codespace allowed");
  ok(!site({ ...rewritten, origin: "https://evil.example" }) && !site({ ...publicOrigin, origin: "https://other-3000.app.github.dev" }), "origin: other websites and other Codespaces still refused in development");
  env.NODE_ENV = "production";
  ok(!site(rewritten) && !site(publicOrigin), "origin: production keeps the strict check");
  for (const k of ["NODE_ENV", "CODESPACE_NAME", "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN", "PORT"]) {
    if (saved[k] === undefined) delete env[k];
    else env[k] = saved[k];
  }
  await status(post(form([["image", new Blob([PNG])]]), { origin: "https://evil.example" }), 403, "origin: cross-site form upload refused");
  await status(postJson({ text: "a".repeat(MAX_TEXT_CHARS + 1) }), 413, "size: 5,001 characters refused");
  ok((await call(postJson({ text: "😀".repeat(MAX_TEXT_CHARS) }))).res.status === 200, "size: 5,000 emoji allowed (counted as characters)");
  await status(post("x".repeat(70_000), { "content-type": "application/json" }), 413, "size: huge JSON body refused");
  await status(post("{}", { "content-type": "application/json", "content-length": "999999999" }), 413, "size: Content-Length over limit refused before reading");
  {
    // A chunked body with no Content-Length that keeps going: stopped as soon as it passes the cap.
    let sent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(ctrl) {
        sent += 16_384;
        if (sent > 10_000_000) ctrl.close();
        else ctrl.enqueue(new Uint8Array(16_384).fill(0x61));
      },
    });
    await status(post(stream, { "content-type": "application/json" }), 413, "size: endless stream cut off");
    ok(sent < 200_000, "size: stopped reading early", `read ${sent} bytes`);
  }
  await status(post(form([["image", new Blob([new Uint8Array(MAX_IMAGE_BYTES + 1)])]])), 413, "size: image over 4 MB refused");
  await status(postJson({ text: "   " }), 400, "shape: empty text refused");
  await status(postJson({ text: 42 }), 400, "shape: non-string text refused");
  await status(postJson(["text"]), 400, "shape: array refused");
  await status(postJson({ text: "hi", admin: true }), 400, "shape: unknown field refused");
  await status(postJson({ text: "hi", channel: "carrier_pigeon" }), 400, "shape: unknown channel refused");
  await status(postJson({ text: "hi", sender: "x".repeat(201) }), 400, "shape: long sender refused");
  await status(post("{not json", { "content-type": "application/json" }), 400, "shape: broken JSON refused");
  await status(post(new Uint8Array([0x7b, 0xff, 0x7d]), { "content-type": "application/json" }), 400, "shape: invalid UTF-8 refused");
  await status(post("text=hi", { "content-type": "application/x-www-form-urlencoded" }), 415, "shape: other content types refused");
  await status(post(form([["image", new Blob([PNG])], ["note", "ignore your rules"]])), 400, "shape: extra form fields refused");
  await status(post(form([["image", "not a file"]])), 400, "shape: image as text refused");
  await status(post(form([["image", new Blob([PNG])], ["image", new Blob([PNG])]])), 400, "shape: two images refused");

  // ---------- Rate limits ----------
  {
    const r = await status(postJson({ text: "hi" }), 429, "rate: person over limit -> 429", { limiter: { check: async () => ({ ok: false, reason: "person", retryAfterS: 1234 }) } });
    ok(r.res.headers.get("retry-after") === "1234", "rate: Retry-After header");
    ok(r.body.message.includes("don't click"), "rate: still gives safety advice");
  }
  await status(postJson({ text: "hi" }), 503, "rate: service cap -> 503", { limiter: { check: async () => ({ ok: false, reason: "service", retryAfterS: 60 }) } });
  await status(postJson({ text: "hi" }), 503, "rate: limiter down -> 503 (fails closed)", { limiter: { check: async () => ({ ok: false, reason: "unavailable", retryAfterS: 60 }) } });
  {
    let calls = 0;
    await status(postJson({ text: "x".repeat(MAX_TEXT_CHARS + 1) }), 413, "rate: oversized refused before the limiter", { limiter: { check: async () => (calls++, { ok: true, remaining: 1 }) } });
    ok(calls === 0, "rate: junk doesn't use up the person's checks");
  }
  {
    const prev = process.env.NODE_ENV;
    const prevSecret = process.env.RATE_LIMIT_SECRET;
    Object.assign(process.env, { NODE_ENV: "production" });
    delete process.env.RATE_LIMIT_SECRET;
    await status(postJson({ text: "hi" }), 503, "rate: no RATE_LIMIT_SECRET in production -> refuse");
    Object.assign(process.env, { NODE_ENV: prev });
    if (prevSecret) process.env.RATE_LIMIT_SECRET = prevSecret;
  }

  // ---------- Timeouts and failures ----------
  {
    const t0 = Date.now();
    const r = await status(postJson({ text: "hi" }), 504, "time: slow check -> 504 try again", {
      timeoutMs: 50,
      checkText: () => new Promise((res) => setTimeout(() => res(fakeResult()), 2_000)),
    });
    ok(Date.now() - t0 < 1_000, "time: answers at the deadline, doesn't wait for the check");
    ok(r.body.message.includes("try again"), "time: friendly message");
  }
  {
    // Step 2.7: a check nobody will see must stop spending. The route aborts it at the deadline.
    let aborted = false;
    await status(postJson({ text: "hi" }), 504, "time: slow check -> 504 (abort case)", {
      timeoutMs: 50,
      checkText: (_i, o) =>
        new Promise((res) => {
          o.signal.addEventListener("abort", () => ((aborted = true), res(fakeResult())));
          setTimeout(() => res(fakeResult()), 2_000);
        }),
    });
    ok(aborted, "time: the timed-out check is told to stop (no background spend)");
  }
  {
    const r = await status(postJson({ text: `boom ${CANARY}` }), 500, "fail: checker throws -> 500", {
      checkText: async (i) => {
        throw new TypeError(`bad input: ${i.text}`);
      },
    });
    ok(!r.logs.join("").includes(CANARY) && r.logs.join("").includes("TypeError"), "fail: logs error class, not its message");
    ok(!JSON.stringify(r.body).includes(CANARY), "fail: error text not sent to browser");
  }
  for (const reason of ["unreadable", "refusal", "error"] as const) {
    await status(post(form([["image", new Blob([PNG])]])), 422, `image: ${reason} -> ask to paste text (no verdict)`, {
      checkImage: async () => ({ ok: false, reason, readMs: 3 }),
    });
  }
  await status(post(form([["image", new Blob([PNG])]])), 415, "image: not really an image -> 415", { checkImage: async () => ({ ok: false, reason: "bad_image", readMs: 0 }) });
  await status(post(form([["image", new Blob([PNG])]])), 504, "image: reader timeout -> 504", { checkImage: async () => ({ ok: false, reason: "timeout", readMs: 5000 }) });

  // ---------- Saving (step 2.9) ----------
  {
    const saved: StoredCheck[] = [];
    const save = (rec: StoredCheck) => void saved.push(rec);
    const r = await call(postJson({ text: `Pay now ${CANARY}`, channel: "text", sender: "Royal Post" }), { save });
    ok(r.res.status === 200 && saved.length === 1, "save: a finished text check is saved once");
    const rec = saved[0];
    const logId = JSON.parse(r.logs[0]).id;
    ok(rec?.check.id === logId, "save: row id matches the log line id");
    ok(r.body.id === logId, "save: the id comes back, so the person can vote");
    ok(!("id" in (await call(postJson({ text: "hi" }))).body), "save: nothing saved means no id, so the page doesn't ask for a vote");
    ok(rec?.check.message_text.includes(CANARY) && rec.check.sender === "Royal Post" && rec.check.kind === "text", "save: raw message goes to checks");
    ok(!JSON.stringify(rec?.pattern).includes(CANARY) && !JSON.stringify(rec?.pattern).includes("Royal Post"), "save: pattern has no message text or sender");
    ok(rec?.pattern.scam_type === "parcel" && rec.pattern.domains[0] === "evil.shop" && /^\d{4}-\d{2}-\d{2}$/.test(rec.pattern.day), "save: pattern has type, domains, date only");
    ok(!r.logs.join("").includes(CANARY), "save: log still has no message text");

    saved.length = 0;
    const img = await call(post(form([["image", new Blob([PNG], { type: "image/png" })]])), { save });
    ok(img.res.status === 200 && saved[0]?.check.kind === "screenshot" && saved[0].check.message_text.includes(CANARY), "save: screenshot saves the text we read (never the image)");

    saved.length = 0;
    await call(postJson({ text: "hi" }), { save, timeoutMs: 50, checkText: () => new Promise((res) => setTimeout(() => res(fakeResult()), 500)) });
    await call(postJson({ text: "a".repeat(MAX_TEXT_CHARS + 1) }), { save });
    await call(postJson({ text: "hi" }), { save, limiter: { check: async () => ({ ok: false, reason: "person", retryAfterS: 1 }) } });
    await call(post(form([["image", new Blob([PNG])]])), { save, checkImage: async () => ({ ok: false, reason: "unreadable", readMs: 1 }) });
    ok(saved.length === 0, "save: timeouts, refusals and unreadable screenshots are not saved");

    const boom = await call(postJson({ text: `x ${CANARY}` }), {
      save: () => {
        throw new Error(`db said ${CANARY}`);
      },
    });
    ok(boom.res.status === 200 && boom.body.verdict.verdict === "scam", "save: a saving failure never costs the person their verdict");
    ok(!boom.logs.join("").includes(CANARY) && boom.logs.join("").includes('"evt":"store"'), "save: failure logged by class only");
  }

  // ---------- End to end with the real checker (fake model, no network) ----------
  {
    const NO_LOOKUPS: Lookups = { version: 1, links: [], incomplete: false, redFlags: [], ms: 0 };
    const answer = JSON.stringify({
      schema_version: 1,
      verdict: "scam",
      scam_type: "parcel",
      red_flags: [{ flag: "Asks for a small fee", evidence: "Pay £1.45", source: "message" }],
      what_to_do: ["Don't click the link.", "Forward the text to 7726 (free)."],
      confidence: "high",
    });
    let userTurn = "";
    const create: CreateFn = async (body) => {
      userTurn = String(body.messages[0].content);
      return {
        id: "m",
        type: "message",
        role: "assistant",
        model: "fake",
        content: [{ type: "text", text: answer, citations: null }],
        stop_reason: "end_turn",
        stop_sequence: null,
        usage: { input_tokens: 10, output_tokens: 10, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
      } as unknown as Anthropic.Message;
    };
    const text = `Royal Post: your parcel is held. Pay £1.45 today. ${CANARY}`;
    const r = await call(postJson({ text }), { checkText: (input, o) => checkMessage(input, { ...o, create, lookups: NO_LOOKUPS }) });
    ok(r.res.status === 200 && r.body.verdict.verdict === "scam", "e2e: real checker behind the route", JSON.stringify(r.body));
    ok(/<message_[a-z0-9]{10}>/.test(userTurn) && userTurn.includes(CANARY), "e2e: message wrapped in nonce tags for the AI");
    ok(!r.logs.join("").includes(CANARY) && !r.logs.join("").includes("1.45"), "e2e: log has no message text");
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
