// Spot the Scam: loads the drill files in scenarios/ (written in step 3.1) for the engine.
// The format is described in scenarios/README.md; `npm run check:scenarios` validates the files.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CREDIT_RULES, type CreditRule } from "./credit";

export const CHANNELS = ["text", "chat", "call"] as const;
export type DrillChannel = (typeof CHANNELS)[number];

/** Who a drill's "Hi Mum" style message pretends to be, picked by the player before it starts. */
export const FAMILY_RELATIONS = ["son", "daughter", "grandson", "granddaughter"] as const;
export const FAMILY_NAMES_FOR_PLAYER = ["Mum", "Dad", "Gran", "Grandad", "Nan", "Grandma", "Grandpa"] as const;
export type FamilySetup = { relation: (typeof FAMILY_RELATIONS)[number]; callMe: (typeof FAMILY_NAMES_FOR_PLAYER)[number] };

/** What each family member would call the player: a grandson doesn't say "Mum". */
export function familyNames(relation: FamilySetup["relation"]): FamilySetup["callMe"][] {
  const parents = ["Mum", "Dad"];
  return FAMILY_NAMES_FOR_PLAYER.filter((n) => parents.includes(n) !== relation.startsWith("grand"));
}

export type RedFlagSpec = { id: string; label: string };

/** One of the 3 give-aways, with the red-flag ids it is about. */
export type GiveAway = { text: string; flags: string[] };

export type Debrief = {
  /** The drill's 3 classic give-aways (all of them, whatever happened in a playthrough). */
  gaveAway: GiveAway[];
  realLife: string[];
  whyItWorks: string;
  nextDrill: string;
};

/** The "Debrief details" section (step 3.5). lib/spot/debrief.ts picks from it what fits a playthrough. */
export type DebriefDetails = {
  remember: string;
  /** Per red flag: why it matters, and the opening's words that show it (for opening flags). */
  why: Record<string, { text: string; opening?: string }>;
  /** The scammer's moves in order. `seen` marks tell code the player already saw it; the last step has none. */
  triedNext: { text: string; seen: string[] }[];
  /** After a loss. `when`: button names, "in words" or "second sender". Empty = always. */
  ifReal: { text: string; when: string[] }[];
};

export type Drill = {
  id: string;
  number: number;
  title: string;
  channel: DrillChannel;
  scamType: string;
  free: boolean;
  difficulty: "easy" | "medium" | "hard";
  maxTurns: number;
  maxMinutes: number;
  sender: { name: string; number: string };
  /** A second sender, e.g. the "bank" text in the parcel drill. `notice`: an automatic text nobody can reply to. */
  secondSender?: { name: string; number: string; notice?: true };
  brands: string[];
  actions: string[];
  /** What the scam is really after: the button that asks for it, or the sign that shows it. See winTooEarly in the engine. */
  mainAsk: string;
  /** Button shown under the opening message, if any. */
  openingAction?: string;
  /** A line shown before the opening, setting the scene. */
  intro?: string;
  playerSetup?: "family";
  /** Red-flag ids already visible in the opening message. */
  openingFlags: string[];
  /** Signs the code credits itself when the player's words are clear-cut (lib/spot/credit.ts). */
  credit: { flag: string; rule: CreditRule }[];
  nextDrillId: string;
  summary: string;
  opening: string;
  redFlags: RedFlagSpec[];
  debrief: Debrief;
  details: DebriefDetails;
  /** The file body from "## Summary" to the end of "## Debrief": the scenario part of the system prompt. */
  body: string;
};

const DIR = path.join(process.cwd(), "scenarios");

function sectionMap(body: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of body.split(/^## /m).slice(1)) {
    const nl = part.indexOf("\n");
    map.set(part.slice(0, nl).trim(), part.slice(nl + 1).trim());
  }
  return map;
}

function subsection(text: string, name: string): string {
  const parts = text.split(/^### /m);
  const hit = parts.find((p) => p.startsWith(name));
  return hit ? hit.slice(hit.indexOf("\n") + 1).trim() : "";
}

const listItems = (text: string, re: RegExp) =>
  text
    .split("\n")
    .filter((l) => re.test(l))
    .map((l) => l.replace(re, "").trim());

/** Parse one drill file. Throws on a broken file: the drill set is ours and checked in CI, so fail loudly. */
export function parseDrill(raw: string, file = "drill"): Drill {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no front matter`);
  const meta: Record<string, string> = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  const body = m[2].trim();
  // Notes for us (like the give-aways' flag ids) are HTML comments: kept out of the AI's copy.
  // "Debrief details" is only for our own screen, so the AI doesn't need it (and we don't pay for it).
  const bodyForAi = body
    .split(/^## Debrief details$/m)[0]
    .trimEnd()
    .replace(/\s*<!--[\s\S]*?-->/g, "")
    .replaceAll("{relation}", "child");
  const sec = sectionMap(body);
  const need = (k: string) => {
    if (!meta[k]) throw new Error(`${file}: missing ${k}`);
    return meta[k];
  };
  const list = (s: string) => (s === "none" ? [] : s.split(",").map((x) => x.trim()).filter(Boolean));
  const channel = need("channel") as DrillChannel;
  if (!CHANNELS.includes(channel)) throw new Error(`${file}: bad channel`);
  const opening = (sec.get("Opening message") ?? "")
    .split("\n")
    .map((l) => l.replace(/^>\s?/, ""))
    .join("\n")
    .trim();
  if (!opening) throw new Error(`${file}: no opening message`);
  const redFlags = [...(sec.get("Red flags to spot") ?? "").matchAll(/^- `([a-z_]+)`:\s*(.+)$/gm)].map((x) => ({
    id: x[1],
    label: x[2].trim().replace(/\.$/, ""),
  }));
  const d = sec.get("Debrief") ?? "";
  const dd = sec.get("Debrief details") ?? "";
  /** Splits "text <!-- key: a | b -->" into the text and its marks. */
  const marked = (line: string, key: string, sep: string) => {
    const m = line.match(new RegExp(`<!--\\s*${key}:\\s*(.+?)\\s*-->`));
    return { text: line.replace(/\s*<!--[\s\S]*?-->/g, "").trim(), marks: m ? m[1].split(sep).map((x) => x.trim()).filter(Boolean) : [] };
  };
  const drill: Drill = {
    id: need("id"),
    number: Number(need("number")),
    title: need("title"),
    channel,
    scamType: need("scam_type"),
    free: need("free") === "true",
    difficulty: need("difficulty") as Drill["difficulty"],
    maxTurns: Number(need("max_turns")),
    maxMinutes: Number(need("max_minutes")),
    sender: { name: need("sender_name"), number: need("sender_number") },
    ...(meta.second_sender_name && meta.second_sender_number && { secondSender: { name: meta.second_sender_name, number: meta.second_sender_number, ...(meta.second_sender_notice === "true" && { notice: true as const }) } }),
    brands: list(need("brands")),
    actions: list(need("actions")),
    mainAsk: need("main_ask"),
    ...(meta.opening_action && { openingAction: meta.opening_action }),
    ...(meta.intro && { intro: meta.intro }),
    ...(meta.player_setup === "family" && { playerSetup: "family" as const }),
    nextDrillId: need("next_drill"),
    summary: sec.get("Summary") ?? "",
    opening,
    redFlags,
    debrief: {
      gaveAway: listItems(subsection(d, "The 3 things that gave it away"), /^\d\.\s+/).map((line) => {
        const fm = line.match(/<!--\s*flags:\s*([a-z_,\s]+?)\s*-->/);
        return { text: line.replace(/\s*<!--[\s\S]*?-->/g, "").trim(), flags: fm ? list(fm[1]) : [] };
      }),
      realLife: listItems(subsection(d, "What to do in real life"), /^-\s+/),
      whyItWorks: subsection(d, "Why it works"),
      nextDrill: subsection(d, "Next drill"),
    },
    details: {
      remember: subsection(dd, "Remember"),
      why: Object.fromEntries(
        listItems(subsection(dd, "Why each sign matters"), /^-\s+/).map((line) => {
          const id = line.match(/^`([a-z_]+)`:\s*/);
          if (!id) throw new Error(`${file}: "Why each sign matters" needs \`ids\``);
          const { text, marks } = marked(line.slice(id[0].length), "opening", "\n");
          return [id[1], { text, ...(marks[0] && { opening: marks[0] }) }];
        }),
      ),
      triedNext: listItems(subsection(dd, "What they'd have tried next"), /^\d\.\s+/).map((l) => {
        const { text, marks } = marked(l, "seen", "|");
        return { text, seen: marks };
      }),
      ifReal: listItems(subsection(dd, "If it had been real"), /^-\s+/).map((l) => {
        const { text, marks } = marked(l, "when", ",");
        return { text, when: marks };
      }),
    },
    body: bodyForAi,
    openingFlags: meta.opening_flags ? list(meta.opening_flags) : [],
    credit: (meta.credit ? list(meta.credit) : []).map((pair) => {
      const [flag, rule] = pair.split("=").map((x) => x.trim());
      if (!CREDIT_RULES.includes(rule as CreditRule)) throw new Error(`${file}: unknown credit rule "${pair}"`);
      return { flag, rule: rule as CreditRule };
    }),
  };
  if (!(drill.maxTurns >= 1 && drill.maxTurns <= 8)) throw new Error(`${file}: max_turns`);
  if (!(drill.maxMinutes > 0 && drill.maxMinutes <= 4)) throw new Error(`${file}: max_minutes`);
  if (drill.openingAction && !drill.actions.includes(drill.openingAction)) throw new Error(`${file}: opening_action not in actions`);
  if (!drill.actions.includes(drill.mainAsk) && !drill.redFlags.some((f) => f.id === drill.mainAsk)) throw new Error(`${file}: main_ask must be a button or a red flag`);
  if (drill.redFlags.length < 3) throw new Error(`${file}: red flags`);
  const ids = new Set(drill.redFlags.map((f) => f.id));
  for (const id of [...drill.openingFlags, ...drill.debrief.gaveAway.flatMap((g) => g.flags), ...drill.credit.map((c) => c.flag)]) {
    if (!ids.has(id)) throw new Error(`${file}: unknown red flag id "${id}"`);
  }
  if (drill.debrief.gaveAway.some((g) => !g.flags.length)) throw new Error(`${file}: each give-away needs <!-- flags: ... -->`);
  checkDetails(drill, ids, file);
  return drill;
}

/** A gap in the debrief would only show at the end of a drill, so refuse to load the file instead. */
function checkDetails(drill: Drill, ids: Set<string>, file: string) {
  const { remember, why, triedNext, ifReal } = drill.details;
  if (!remember || remember.includes("\n")) throw new Error(`${file}: "Remember" needs one line`);
  for (const id of ids) if (!why[id]?.text) throw new Error(`${file}: no "why" for red flag "${id}"`);
  for (const id of Object.keys(why)) if (!ids.has(id)) throw new Error(`${file}: "why" for unknown red flag "${id}"`);
  for (const [id, w] of Object.entries(why)) {
    if (drill.openingFlags.includes(id) !== !!w.opening) throw new Error(`${file}: "${id}" needs an opening quote only if it is an opening flag`);
    if (w.opening && !drill.opening.includes(w.opening)) throw new Error(`${file}: "${w.opening}" is not in the opening`);
  }
  if (triedNext.length < 2 || triedNext.at(-1)!.seen.length) throw new Error(`${file}: "tried next" needs steps, and the last one must always apply`);
  for (const mark of triedNext.flatMap((s) => s.seen)) {
    const ok = mark === "second sender" ? !!drill.secondSender
      : mark.startsWith("flag ") ? ids.has(mark.slice(5))
        : mark.startsWith("button ") ? drill.actions.includes(mark.slice(7))
          : mark.startsWith("says ") && mark.length > 7;
    if (!ok) throw new Error(`${file}: unknown mark "${mark}"`);
  }
  for (const w of ifReal.flatMap((l) => l.when)) {
    if (w !== "in words" && !(w === "second sender" && drill.secondSender) && !drill.actions.includes(w)) throw new Error(`${file}: unknown "when: ${w}"`);
  }
  for (const route of [...drill.actions, "in words"]) {
    if (!ifReal.some((l) => !l.when.length || l.when.includes(route))) throw new Error(`${file}: nothing to say after "${route}"`);
  }
}

let cache: Map<string, Drill> | null = null;

/** All drills, by id, in plan order. Read once per server instance. */
export function allDrills(): Map<string, Drill> {
  if (cache) return cache;
  const files = readdirSync(DIR).filter((f) => /^\d\d-.+\.md$/.test(f)).sort();
  cache = new Map(files.map((f) => parseDrill(readFileSync(path.join(DIR, f), "utf8"), f)).map((d) => [d.id, d]));
  return cache;
}

export function getDrill(id: string): Drill | undefined {
  return allDrills().get(id);
}

/** The opening message, personalised for drills where the player picks who is messaging. */
export function openingFor(drill: Drill, setup?: FamilySetup): string {
  if (drill.playerSetup === "family" && setup) return drill.opening.replace(/\bMum\b/g, setup.callMe);
  return drill.opening;
}
