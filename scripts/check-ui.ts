// Offline checks for the Check page's words (plan step 2.8). Run: npm run check:ui
import { readFileSync } from "node:fs";
import { CLIENT_ERRORS, LEVEL_COPY, SCAM_TYPE_LABEL, shareText, waitText } from "../lib/check-ui";
import { SCAM_TYPES, VERIFY_LINE, type Verdict } from "../lib/verdict";

let failed = 0;
let passed = 0;
function check(name: string, ok: boolean, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `\n        ${detail}`}`);
}

// 1. Our own words never call anything "safe" (brief: verdict rules).
// "safe account" is a scam phrase the AI may quote, but none of our own copy uses the word at all.
const SAFE = /\bsafe(ly|ty)?\b/i;
const ownCopy = [
  ...Object.values(LEVEL_COPY).flatMap((c) => [c.badge, c.headline, c.sub]),
  ...Object.values(SCAM_TYPE_LABEL),
  ...Object.values(CLIENT_ERRORS),
];
const bad = ownCopy.filter((s) => SAFE.test(s));
check('copy never says "safe"', bad.length === 0, bad.join(" | "));

// Same for the words written straight into the page component (strings in JSX).
const page = readFileSync("app/check-form.tsx", "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
const pageHits = page.match(/[^\n]*\bsafe\b[^\n]*/gi) ?? [];
check('page component never says "safe"', pageHits.length === 0, pageHits.join(" | "));

// 2. No links in the page: no <a>, no href, no dangerouslySetInnerHTML.
check("page renders no links", !/<a[\s>]|href=/.test(page));
check("page never injects HTML", !/dangerouslySetInnerHTML/.test(page));

// 3. Every scam type has an entry (empty is fine for other/none).
const missing = SCAM_TYPES.filter((t) => !(t in SCAM_TYPE_LABEL));
check("every scam_type has a label", missing.length === 0, missing.join(", "));

// 4. "Ask family" never shares the message or evidence quotes (they can hold the scammer's link or number).
const scam: Verdict = {
  schema_version: 1,
  verdict: "scam",
  scam_type: "parcel",
  red_flags: [
    { flag: "Asks for a small fee to redeliver", evidence: "pay £1.45 at evri-redelivery.top", source: "message" },
    { flag: "Website is 3 days old", evidence: "evri-redelivery.top registered 3 days ago", source: "lookup" },
  ],
  what_to_do: ["Don't click the link.", "Forward the text to 7726 (free)."],
  confidence: "high",
};
const shared = shareText(scam);
check("share text has the verdict", shared.includes("This looks like a scam"));
check("share text has red-flag titles and advice", shared.includes("Asks for a small fee to redeliver") && shared.includes("Forward the text to 7726"));
check("share text leaves out evidence quotes", !shared.includes("evri-redelivery") && !shared.includes("£1.45"));

const clear: Verdict = {
  schema_version: 1,
  verdict: "no_red_flags",
  scam_type: "none",
  red_flags: [],
  what_to_do: ["This reads like a normal appointment reminder.", VERIFY_LINE],
  confidence: "high",
};
const sharedClear = shareText(clear);
check("no-red-flags share keeps the verify line", sharedClear.includes(VERIFY_LINE));
check('no-red-flags share never says "safe"', !SAFE.test(sharedClear));
check("no-red-flags share has no Type line", !sharedClear.includes("Type:"));

// 5. Wait times.
check("waitText 40 min", waitText(2400) === "in about 40 minutes", waitText(2400));
check("waitText bad input", waitText(NaN) === "later" && waitText(null) === "later");
check("waitText 30 s", waitText(30) === "in a minute");
check("waitText 2 h", waitText(7200) === "in about an hour");

console.log(`\n${passed}/${passed + failed} passed`);
if (failed) process.exit(1);
