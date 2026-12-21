// Offline checks for the Spot the Scam screens (plan step 3.4). Run: npm run check:spot-ui
import { readdirSync, readFileSync } from "node:fs";
import { MAX_REPLY_CHARS } from "../lib/spot/engine";
import { allDrills } from "../lib/spot/scenario";
import { canRetry, CHANNEL_LABEL, OFFLINE, REPLY_MAX, splitHelplines, splitLinks, TEASER, typingMs } from "../lib/spot/ui";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
}
const links = (s: string) => splitLinks(s).filter((p) => p.link).map((p) => p.text);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// 1. The browser's copies of server facts match the server's.
const drills = [...allDrills().values()];
check("reply limit matches the engine", REPLY_MAX === MAX_REPLY_CHARS);
check("every drill has a menu line", drills.every((d) => TEASER[d.id]) && Object.keys(TEASER).length === drills.length);

// 2. Fake links: found, whole, and never invented.
const parcel = drills.find((d) => d.id === "parcel-fee")!;
check("parcel opening has one link", same(links(parcel.opening), ["larkway-redelivery.example/uk"]), links(parcel.opening).join());
check("full stop after a link is not part of it", same(links("Go to https://a-b.example/x. Now"), ["https://a-b.example/x"]));
check("email addresses are not links", links("Write to help@larkway.example today").length === 0);
check("other domains are not links", links("See larkway.com or for example this").length === 0);
for (const d of drills) check(`${d.id}: splitting keeps every character`, splitLinks(d.opening).map((p) => p.text).join("") === d.opening);
for (const d of drills.filter((x) => x.openingAction === "Tap link")) check(`${d.id}: opening shows a link to tap`, links(d.opening).length === 1);

// 3. Helplines: real numbers can be tapped, nothing else.
const help = splitHelplines("Call 159. Report Fraud on 0300 123 2040 (101 in Scotland). Forward texts to 7726.");
check("helplines become phone links", same(help.flatMap((p) => p.tel ?? []), ["159", "03001232040", "101"]));

// 4. Errors and pace.
check("a timeout keeps the drill going, an expired drill restarts", canRetry("timeout") && canRetry("offline") && !canRetry("expired") && !canRetry("bad_request"));
check("typing time stays between 0.7 and 2 seconds", typingMs("") === 700 && typingMs("x".repeat(600)) === 2_000);

// 5. The screens' source: no injected HTML, nothing kept in the browser, no real links from AI text, never "safe".
const DIR = "app/spot-the-scam";
const files = readdirSync(DIR, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
for (const f of files) {
  const src = readFileSync(`${DIR}/${f}`, "utf8").replace(/^\s*\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
  check(`${f}: no injected HTML`, !/dangerouslySetInnerHTML|innerHTML/.test(src));
  check(`${f}: keeps nothing in the browser`, !/localStorage|sessionStorage|document\.cookie|indexedDB/.test(src));
  check(`${f}: only phone links to our own helplines`, !/<a[\s>]/.test(src.replace(/<a key=\{i\} href=\{`tel:\$\{p\.tel\}`\}/g, "")));
  check(`${f}: never says "safe"`, !/\bsafe(ly|ty)?\b/i.test(src.replace(/safe-area-inset/g, "")));
}
check('our words never say "safe"', ![...Object.values(TEASER), ...Object.values(CHANNEL_LABEL), OFFLINE].some((t) => /\bsafe/i.test(t)));

console.log(`\n${passed}/${passed + failed} passed`);
if (failed) process.exit(1);
