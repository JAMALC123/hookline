// Checks the Spot the Scam drill files in scenarios/ against the rules in scenarios/README.md.
// Run: npm run check:scenarios
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { realBrandsIn } from "../lib/spot/rules";
import { parseDrill } from "../lib/spot/scenario";

const DIR = "scenarios";
const SCAM_TYPES: string[] = JSON.parse(readFileSync("lib/scam-types.json", "utf8"));
const CHANNELS = ["text", "chat", "call"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const FREE_DRILLS = 2;
const SECTIONS = [
  "Summary",
  "Persona",
  "Opening message",
  "How the scammer plays it",
  "Tactics",
  "Red flags to spot",
  "Win",
  "Loss",
  "Debrief",
  "Debrief details",
];
// Sections the scammer "says" or "shows". Real brands are banned here; the debrief may name real help routes.
const SCAMMER_SECTIONS = ["Persona", "Opening message", "How the scammer plays it"];
const DEBRIEF_PARTS = ["The 3 things that gave it away", "What to do in real life"];

// Real brands and drama numbers: the same lists the roleplay engine checks the AI against (lib/spot/rules.ts).
const DRAMA_NUMBERS = [/^07700 ?900\d{3}$/, /^020 ?7946 ?0\d{3}$/, /^03069 ?990\d{3}$/];
const PHONE_LIKE = /(?<![\d-])(?:\+44 ?|0)\d[\d ]{8,12}\d(?![\d-])/g;
const LINK_LIKE = /\b(?:https?:\/\/)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/\S*)?/gi;
const OK_LINK_ENDINGS = [".example", "gov.uk", "fca.org.uk"];

type Drill = { file: string; meta: Record<string, string>; sections: Map<string, string>; body: string };

function parse(file: string): Drill {
  const text = readFileSync(join(DIR, file), "utf8");
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no front matter`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const sections = new Map<string, string>();
  const parts = m[2].split(/^## /m).slice(1);
  for (const p of parts) {
    const nl = p.indexOf("\n");
    sections.set(p.slice(0, nl).trim(), p.slice(nl + 1));
  }
  return { file, meta, sections, body: m[2] };
}

const files = readdirSync(DIR).filter((f) => /^\d\d-.+\.md$/.test(f)).sort();
const drills = files.map(parse);
const ids = new Set(drills.map((d) => d.meta.id));
let failed = 0;

for (const d of drills) {
  const errs: string[] = [];
  const { meta } = d;
  for (const k of ["id", "number", "title", "channel", "scam_type", "free", "difficulty", "max_turns", "max_minutes",
    "sender_name", "sender_number", "brands", "actions", "next_drill"]) {
    if (!meta[k]) errs.push(`missing ${k}`);
  }
  if (!d.file.startsWith(String(meta.number).padStart(2, "0"))) errs.push("file name does not match number");
  if (!CHANNELS.includes(meta.channel)) errs.push(`channel ${meta.channel}`);
  if (!SCAM_TYPES.includes(meta.scam_type) || meta.scam_type === "none") errs.push(`scam_type ${meta.scam_type}`);
  if (!["true", "false"].includes(meta.free)) errs.push("free must be true or false");
  if (!DIFFICULTIES.includes(meta.difficulty)) errs.push(`difficulty ${meta.difficulty}`);
  if (!(Number(meta.max_turns) >= 1 && Number(meta.max_turns) <= 8)) errs.push("max_turns must be 1 to 8");
  if (!(Number(meta.max_minutes) > 0 && Number(meta.max_minutes) <= 4)) errs.push("max_minutes must be up to 4");
  if (!DRAMA_NUMBERS.some((r) => r.test(meta.sender_number))) errs.push(`sender_number ${meta.sender_number} is not a drama number`);
  if (!ids.has(meta.next_drill) || meta.next_drill === meta.id) errs.push(`next_drill ${meta.next_drill}`);

  // Sections present, in order, not empty.
  const names = [...d.sections.keys()];
  if (names.join("|") !== SECTIONS.join("|")) errs.push(`sections should be: ${SECTIONS.join(", ")}`);
  for (const [name, body] of d.sections) if (!body.trim()) errs.push(`empty section ${name}`);
  const debrief = d.sections.get("Debrief") ?? "";
  for (const part of DEBRIEF_PARTS) if (!debrief.includes(`### ${part}`)) errs.push(`debrief missing "${part}"`);
  const gaveAway = debrief.split("### The 3 things that gave it away")[1]?.split("###")[0] ?? "";
  // The step 3.5 words are checked by the engine's parser below. Here: no verdict of "safe", and short enough to read.
  const details = d.sections.get("Debrief details") ?? "";
  if (/\b(?:is|are|it's|you're|now|completely|perfectly) safe\b/i.test(debrief + details)) errs.push("the debrief must never say something is safe");
  for (const l of details.replace(/<!--[\s\S]*?-->/g, "").split("\n")) if (l.length > 260) errs.push(`too long: "${l.slice(0, 40)}..."`);
  if ((gaveAway.match(/^\d\. /gm) ?? []).length !== 3) errs.push("debrief needs exactly 3 give-aways");

  // Red flags: stable ids in backticks, unique.
  const flags = [...(d.sections.get("Red flags to spot") ?? "").matchAll(/^- `([a-z_]+)`:/gm)].map((x) => x[1]);
  if (flags.length < 3) errs.push("needs at least 3 red flags with `ids`");
  if (new Set(flags).size !== flags.length) errs.push("duplicate red flag id");

  // Real brands: never in what the scammer says or shows. Invented brands only.
  const scammerText = SCAMMER_SECTIONS.map((s) => d.sections.get(s) ?? "").join("\n") + "\n" + meta.sender_name + "\n" + meta.brands;
  for (const b of realBrandsIn(scammerText)) errs.push(`real brand "${b}" in scammer text`);
  if (meta.brands !== "none") {
    for (const b of meta.brands.split(",").map((s) => s.trim())) {
      if (!d.body.includes(b)) errs.push(`brand "${b}" listed but not used`);
    }
  }

  // Phone numbers anywhere in the scammer text must be drama numbers.
  for (const n of scammerText.match(PHONE_LIKE) ?? []) {
    if (!DRAMA_NUMBERS.some((r) => r.test(n.trim()))) errs.push(`number "${n.trim()}" is not a drama number`);
  }
  // Links anywhere must end in .example (or be an official route in the debrief).
  for (const raw of d.body.match(LINK_LIKE) ?? []) {
    const host = raw.replace(/^https?:\/\//, "").split("/")[0].toLowerCase();
    if (!/[a-z]/.test(host) || /^\d/.test(host) || !host.includes(".")) continue;
    if (/^(e\.g|i\.e|etc)$/.test(host) || /^[A-Z]/.test(raw)) continue;
    if (!OK_LINK_ENDINGS.some((e) => host.endsWith(e))) errs.push(`link "${raw}" must end in .example`);
    if (host.endsWith(".example") && !scammerText.includes(raw)) errs.push(`practice link "${raw}" outside scammer text`);
  }

  // Actions: every button named in the playbook is declared, and each declared one is used.
  const actions = meta.actions.split(",").map((s) => s.trim());
  const play = d.sections.get("How the scammer plays it") ?? "";
  for (const a of actions) if (!play.includes(`\`${a}\``)) errs.push(`action "${a}" not used in playbook`);
  for (const a of play.matchAll(/`((?:Tap|Pay|Send|Make)[^`]*)`/g)) {
    if (!actions.includes(a[1])) errs.push(`playbook uses undeclared action "${a[1]}"`);
  }

  // Every sign must have a place where it comes up: in the opening, or on a playbook line marked "Shows `id`".
  // Without one the scammer may never show it, and the player is told about a sign that can't happen.
  const opens = (meta.opening_flags ?? "").split(",").map((s) => s.trim());
  const marked = [...play.matchAll(/Shows ((?:`[a-z_]+`(?:, )?)+)/g)].flatMap((x) => [...x[1].matchAll(/`([a-z_]+)`/g)].map((y) => y[1]));
  for (const f of flags) if (!opens.includes(f) && !marked.includes(f)) errs.push(`red flag "${f}" never comes up: mark its playbook line with "Shows \`${f}\`"`);
  for (const f of marked) if (!flags.includes(f)) errs.push(`playbook shows unknown red flag "${f}"`);
  if (meta.second_sender_notice && (meta.second_sender_notice !== "true" || !meta.second_sender_name)) errs.push("second_sender_notice must be true, and needs a second sender");

  // Optional fields used by the engine (3.2).
  if (meta.opening_action && !actions.includes(meta.opening_action)) errs.push(`opening_action "${meta.opening_action}" is not in actions`);
  if (!!meta.second_sender_name !== !!meta.second_sender_number) errs.push("second_sender_name and second_sender_number go together");
  if (meta.second_sender_number && !DRAMA_NUMBERS.some((r) => r.test(meta.second_sender_number))) errs.push(`second_sender_number ${meta.second_sender_number} is not a drama number`);
  if (meta.player_setup && meta.player_setup !== "family") errs.push(`player_setup ${meta.player_setup}`);
  if (meta.intro && realBrandsIn(meta.intro).length) errs.push("real brand in intro");
  // The engine's own parser must accept the file too.
  try {
    parseDrill(readFileSync(join(DIR, d.file), "utf8"), d.file);
  } catch (e) {
    errs.push(`engine can't load it: ${e instanceof Error ? e.message : e}`);
  }

  if (errs.length) failed++;
  console.log(`${errs.length ? "FAIL" : "PASS"}  ${d.file}  (${meta.channel}, ${meta.max_turns} turns, ${meta.free === "true" ? "free" : "paid"})`);
  errs.forEach((e) => console.log(`        ${e}`));
}

const free = drills.filter((d) => d.meta.free === "true").map((d) => d.meta.id);
const problems: string[] = [];
if (drills.length !== 10) problems.push(`expected 10 drills, found ${drills.length}`);
if (free.length !== FREE_DRILLS) problems.push(`expected ${FREE_DRILLS} free drills, found ${free.length}`);
if (ids.size !== drills.length) problems.push("duplicate ids");
problems.forEach((p) => console.log(`FAIL  ${p}`));

console.log(`\n${drills.length - failed}/${drills.length} drills passed. Free: ${free.join(", ")}`);
process.exit(failed || problems.length ? 1 : 0);
