// Spot the Scam: loads the drill files in scenarios/ (written in step 3.1) for the engine.
// The format is described in scenarios/README.md; `npm run check:scenarios` validates the files.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export const CHANNELS = ["text", "chat", "call"] as const;
export type DrillChannel = (typeof CHANNELS)[number];

/** Who a drill's "Hi Mum" style message pretends to be, picked by the player before it starts. */
export const FAMILY_RELATIONS = ["son", "daughter", "grandson", "granddaughter"] as const;
export const FAMILY_NAMES_FOR_PLAYER = ["Mum", "Dad", "Gran", "Grandad", "Nan", "Grandma", "Grandpa"] as const;
export type FamilySetup = { relation: (typeof FAMILY_RELATIONS)[number]; callMe: (typeof FAMILY_NAMES_FOR_PLAYER)[number] };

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
  /** A second sender, e.g. the "bank" text in the parcel drill. */
  secondSender?: { name: string; number: string };
  brands: string[];
  actions: string[];
  /** Button shown under the opening message, if any. */
  openingAction?: string;
  /** A line shown before the opening, setting the scene. */
  intro?: string;
  playerSetup?: "family";
  /** Red-flag ids already visible in the opening message. */
  openingFlags: string[];
  nextDrillId: string;
  summary: string;
  opening: string;
  redFlags: RedFlagSpec[];
  debrief: Debrief;
  /** The whole file body from "## Summary" down: the scenario part of the system prompt. */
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
  const bodyForAi = body.replace(/\s*<!--[\s\S]*?-->/g, "");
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
    ...(meta.second_sender_name && meta.second_sender_number && { secondSender: { name: meta.second_sender_name, number: meta.second_sender_number } }),
    brands: list(need("brands")),
    actions: list(need("actions")),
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
    body: bodyForAi,
    openingFlags: meta.opening_flags ? list(meta.opening_flags) : [],
  };
  if (!(drill.maxTurns >= 1 && drill.maxTurns <= 8)) throw new Error(`${file}: max_turns`);
  if (!(drill.maxMinutes > 0 && drill.maxMinutes <= 4)) throw new Error(`${file}: max_minutes`);
  if (drill.openingAction && !drill.actions.includes(drill.openingAction)) throw new Error(`${file}: opening_action not in actions`);
  if (drill.redFlags.length < 3) throw new Error(`${file}: red flags`);
  const ids = new Set(drill.redFlags.map((f) => f.id));
  for (const id of [...drill.openingFlags, ...drill.debrief.gaveAway.flatMap((g) => g.flags)]) {
    if (!ids.has(id)) throw new Error(`${file}: unknown red flag id "${id}"`);
  }
  if (drill.debrief.gaveAway.some((g) => !g.flags.length)) throw new Error(`${file}: each give-away needs <!-- flags: ... -->`);
  return drill;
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
