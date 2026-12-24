// Spot the Scam: the drill state, sealed so the player's browser can hold it but not read or change it.
//
// Why (for review): the engine keeps no database rows and no server memory between turns. After each turn
// the server sends the whole drill state back to the browser as an encrypted token, and the browser sends it
// with the next reply. That gives us:
//   - Nothing to store or delete: the conversation is gone when the tab closes (privacy rule: nothing kept).
//   - No way to cheat or attack through the state: AES-256-GCM means a changed token fails to open, so a
//     player can't fake the scammer's earlier lines, reset the turn count or skip the time limit.
//   - The nonce that wraps player text stays secret (it is inside the encrypted token), so a player can't
//     close our tag and pretend to be Hookline.
// What it doesn't stop: re-sending an old token to try a different reply from an earlier point.
// That only replays the player's own drill and still counts against their rate limit, so we accept it.
//
// The key is derived from SPOT_STATE_SECRET if set, else from RATE_LIMIT_SECRET (already in Vercel), with a
// fixed label, so the two uses never share a key. In production with neither set, drills refuse to start.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import type { FamilySetup } from "./scenario";

/** One line of the conversation as the AI saw it. `a` is the model's JSON answer, `u` is our user turn. */
export type Turn = { r: "u" | "a"; c: string };

/** What the player saw in one turn, for the debrief's replay (step 3.5). Turn 0 is the opening. */
export type LogTurn = {
  you?: string;
  /** Set when the player answered the second sender, not the main one. */
  to?: "second";
  said: { f: "main" | "second"; t: string }[];
  /** Red-flag ids that first came up, and ids the player first spotted, this turn. */
  new: string[];
  got: string[];
  /** Button shown under the turn's last message. */
  btn?: string;
};

export type DrillState = {
  v: 1;
  /** Drill id. */
  d: string;
  /** Random nonce for wrapping player text this drill. Never leaves the server unencrypted. */
  n: string;
  /** Start time, ms. */
  t0: number;
  /** Player replies so far. */
  turn: number;
  /** Conversation for the AI, oldest first. */
  h: Turn[];
  /** Buttons offered so far. Only these can be pressed. */
  off: string[];
  /** Red-flag ids the player has spotted so far. */
  sp: string[];
  /** Red-flag ids that have come up in the scammer's messages so far. */
  fs: string[];
  /** Everything the scammer has shown, for the tripwire allow-list (refs, practice codes). */
  shown: string[];
  setup?: FamilySetup;
  /** For the debrief: the conversation as the player saw it, and the checked quote for each red flag.
   *  Optional because a drill started just before an update won't have them. */
  log?: LogTurn[];
  q?: { id: string; quote: string }[];
  /** Problems with model answers so far (rule names), for the final log line. */
  fixes: number;
};

export const STATE_MAX_AGE_MS = 45 * 60_000; // just the outer limit: the engine ends a drill after 30 minutes (TIME_LIMIT_S)
const LABEL = "hookline spot-the-scam state v1";

let devWarned = false;

function key(): Buffer | null {
  let secret = process.env.SPOT_STATE_SECRET || process.env.RATE_LIMIT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") return null;
    if (!devWarned) {
      devWarned = true;
      console.warn("spot: no SPOT_STATE_SECRET or RATE_LIMIT_SECRET, using a dev-only key");
    }
    secret = "dev-only-not-secret";
  }
  return createHmac("sha256", secret).update(LABEL).digest();
}

export function hasStateKey(): boolean {
  return key() !== null;
}

/** Encrypt and authenticate the state. Returns a URL-safe string. */
export function seal(state: DrillState): string {
  const k = key();
  if (!k) throw new Error("no state key");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([c.update(JSON.stringify(state), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export type OpenResult = { ok: true; state: DrillState } | { ok: false; why: "bad" | "expired" };

/** Decrypt and check the state. Any change to the token, or an old token, is refused. */
export function open(token: string, now = Date.now()): OpenResult {
  const k = key();
  if (!k || typeof token !== "string" || token.length > 120_000 || !/^[A-Za-z0-9_-]+$/.test(token)) return { ok: false, why: "bad" };
  try {
    const buf = Buffer.from(token, "base64url");
    // Strict: Node's decoder ignores stray trailing characters, so check the token is exactly canonical.
    if (buf.length < 29 || buf.toString("base64url") !== token) return { ok: false, why: "bad" };
    const d = createDecipheriv("aes-256-gcm", k, buf.subarray(0, 12));
    d.setAuthTag(buf.subarray(12, 28));
    const json = Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
    const state = JSON.parse(json) as DrillState;
    if (state.v !== 1) return { ok: false, why: "bad" };
    if (now - state.t0 > STATE_MAX_AGE_MS || state.t0 > now + 60_000) return { ok: false, why: "expired" };
    return { ok: true, state };
  } catch {
    return { ok: false, why: "bad" };
  }
}
