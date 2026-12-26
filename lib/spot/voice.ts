// Spot the Scam voice calls: the scammer speaks, and the player answers out loud.
// Browser only. Uses what the browser has built in (Web Speech API): no new account, no key, no cost per call.
//
// Security and privacy notes (for review):
// - Hookline never receives, records or stores the player's voice. The browser turns it into text, and only the text
//   goes to /api/spot-the-scam, through the same tripwire, wrapping and limits as a typed reply.
// - BUT the browser may use its maker's own speech service to do that (Chrome sends the audio to a server; see MDN,
//   "Using the Web Speech API"). We ask for on-device recognition where the browser already has it. The page before
//   the call says this, and typing is always offered. Real details said out loud reach that service before our tripwire.
// - The microphone is only open while the scammer is silent and it's the player's turn. That also stops the
//   scammer's own voice being heard as the player's.
import { REPLY_MAX } from "./ui";

/** Drills with a voice call, and the kind of voice the caller has. Every drill with `channel: call` belongs here (check:spot-ui). */
export const VOICE_DRILLS: Record<string, "female" | "male"> = { "energy-refund": "female", "safe-account": "male" };

// ---------- Words (tested offline) ----------

/** Subtitles and speech go a sentence at a time. Never splits "£19.99" or a web address. */
export function sentences(text: string): string[] {
  return text.split(/(?<=[.!?…]["”']?)\s+/).map((s) => s.trim()).filter(Boolean);
}

/** What the voice is given: a reference like "HB-4471" is read out letter by letter, digit by digit. The subtitle keeps it as written. */
export const forVoice = (text: string) =>
  text.replace(/\b([A-Z]{2,6})-(\d{3,})\b/g, (_, a: string, d: string) => `${[...a].join(" ")}, ${[...d].join(" ")}`);

/** How long a line stays up when no voice can say it, and the base for noticing a voice that got stuck. */
export const readingMs = (text: string) => Math.max(1_500, [...text].length * 60);

const DIGIT: Record<string, string> = { zero: "0", oh: "0", o: "0", nought: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9" };

/**
 * Writes spoken digits as digits ("one two double three" -> "1233"), so the server's tripwire can see a card number or
 * code that was said out loud. Only runs of 4 or more, so "one or two" stays as it is.
 */
export function spokenDigits(text: string): string {
  const word = `(?:${Object.keys(DIGIT).join("|")}|\\d+)`;
  return text.replace(new RegExp(`\\b(?:(?:double|triple)\\s+)?${word}(?:[\\s,-]+(?:(?:double|triple)\\s+)?${word})+\\b`, "gi"), (run) => {
    if (!/[a-z]/i.test(run)) return run;
    let times = 1;
    let out = "";
    for (const w of run.toLowerCase().split(/[\s,-]+/)) {
      if (w === "double") times = 2;
      else if (w === "triple") times = 3;
      else {
        out += (DIGIT[w] ?? w).repeat(times);
        times = 1;
      }
    }
    return out.length >= 4 ? out : run;
  });
}

/** What the player said, ready to send: tidy, digits as digits, and never over the reply limit. */
export function spokenReply(text: string): string {
  return [...spokenDigits(text.replace(/\s+/g, " ").trim())].slice(0, REPLY_MAX).join("");
}

type VoiceLike = { name: string; lang: string; localService: boolean };
const FEMALE = /female|sonia|libby|maisie|hazel|susan|kate|serena|martha|stephanie|fiona/i;
const MALE = /\bmale|ryan|thomas|george|daniel|arthur|oliver/i;

/** The most natural British voice this device has. Falls back to any English voice, then to the browser's own choice. */
export function pickVoice<V extends VoiceLike>(voices: V[], kind: "female" | "male"): V | null {
  const [want, avoid] = kind === "female" ? [FEMALE, MALE] : [MALE, FEMALE];
  const score = (v: V) =>
    (/^en[-_]GB/i.test(v.lang) ? 100 : 0) +
    (want.test(v.name) ? 40 : avoid.test(v.name) ? -40 : 0) +
    (/natural|premium|enhanced|neural/i.test(v.name) ? 20 : /^google/i.test(v.name) ? 10 : 0);
  return voices.filter((v) => /^en/i.test(v.lang)).sort((a, b) => score(b) - score(a))[0] ?? null;
}

// ---------- The scammer's voice ----------

/**
 * Says a line, a sentence at a time, and calls onSentence as each one starts (the subtitles). Resolves when finished,
 * or straight away when the signal aborts (hang up, link tapped, page left). If the device has no voice, or the voice
 * gets stuck, the subtitles carry on at reading speed: the call never hangs.
 */
export async function speak(text: string, kind: "female" | "male", signal: AbortSignal, onSentence: (s: string) => void): Promise<void> {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined;
  const stop = () => synth?.cancel();
  signal.addEventListener("abort", stop);
  try {
    for (const s of sentences(text)) {
      if (signal.aborted) return;
      onSentence(s);
      if (!(await say(s, kind, signal, synth))) await pause(readingMs(s), signal);
    }
  } finally {
    signal.removeEventListener("abort", stop);
  }
}

/** One sentence. False if it wasn't said. */
function say(s: string, kind: "female" | "male", signal: AbortSignal, synth?: SpeechSynthesis): Promise<boolean> {
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") return Promise.resolve(false);
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(forVoice(s));
    const voice = pickVoice(synth.getVoices(), kind);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-GB";
    let started = false;
    const finish = (said: boolean) => {
      clearTimeout(noStart);
      clearTimeout(stuck);
      signal.removeEventListener("abort", aborted);
      resolve(said);
    };
    const aborted = () => finish(true);
    // Some browsers never say that they finished, or never start.
    const noStart = setTimeout(() => {
      if (started) return;
      synth.cancel();
      finish(false);
    }, 3_000);
    const stuck = setTimeout(() => {
      synth.cancel();
      finish(true);
    }, 6_000 + readingMs(s) * 2);
    u.onstart = () => (started = true);
    u.onend = () => finish(true);
    u.onerror = () => finish(started);
    signal.addEventListener("abort", aborted, { once: true });
    synth.speak(u);
  });
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(t);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const t = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

// ---------- The player's voice ----------

// TypeScript has no types for this API yet. Only the parts used here.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  start(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = { new (): Recognition; available?: (o: { langs: string[]; processLocally: boolean }) => Promise<string> };

function recognitionClass(): RecognitionClass | undefined {
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

/** Can this browser listen at all? Firefox, for one, can't by default: those players type. */
export const canListen = () => !!recognitionClass() && !!navigator.mediaDevices?.getUserMedia;

/** Ask for the microphone before the phone rings, so the browser's question doesn't land mid-call. Nothing is recorded. */
export async function askForMic(): Promise<boolean> {
  window.speechSynthesis?.getVoices(); // some browsers only load their voices once asked
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

export type ListenEvents = {
  /** The words so far. */
  onWords: (text: string) => void;
  /** The player has finished speaking. */
  onDone: (text: string) => void;
  /** Stopped without words: "quiet" (nobody spoke) can be tried again, "blocked" means typing is the only way. */
  onStop: (why: "quiet" | "blocked") => void;
};

/** A pause this long means the player has finished. Long enough to stop and think mid-sentence. */
export const PAUSE_MS = 1_600;
/** Give up listening after this long with nobody speaking, so a forgotten tab doesn't keep the microphone open. */
export const QUIET_MS = 30_000;

/** After this long with nobody speaking, the caller checks the player is still there, once a turn, as a real one would. */
export const NUDGE_MS = 12_000;
export const NUDGE = "Hello? Are you still there?";

/** Listens for one reply. Returns a function that closes the microphone at once. */
export function listen(ev: ListenEvents): () => void {
  const Rec = recognitionClass();
  if (!Rec) {
    ev.onStop("blocked");
    return () => {};
  }
  // Android repeats words in continuous mode, so there the phone itself decides when the player has finished.
  const continuous = !/android/i.test(navigator.userAgent);
  let rec: Recognition | null = null;
  let over = false;
  let before = ""; // words from earlier sessions of this same reply
  let words = "";
  let quickEnds = 0;
  let local = false;
  let pauseTimer: ReturnType<typeof setTimeout> | undefined;

  const close = () => {
    over = true;
    clearTimeout(pauseTimer);
    clearTimeout(quietTimer);
    if (rec) {
      rec.onresult = rec.onerror = rec.onend = null;
      rec.abort();
    }
  };
  const quietTimer = setTimeout(() => {
    close();
    ev.onStop("quiet");
  }, QUIET_MS);

  const done = () => {
    close();
    ev.onDone(words);
  };

  const open = () => {
    if (over) return;
    const openedAt = Date.now();
    const r = (rec = new Rec());
    r.lang = "en-GB";
    r.interimResults = true;
    r.continuous = continuous;
    if (local) r.processLocally = true;
    r.onresult = (e) => {
      const now = Array.from(e.results, (x) => x[0]?.transcript ?? "").join(" ");
      words = `${before} ${now}`.replace(/\s+/g, " ").trim();
      if (!words) return;
      clearTimeout(quietTimer);
      ev.onWords(words);
      clearTimeout(pauseTimer);
      pauseTimer = setTimeout(done, PAUSE_MS);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // onend follows and opens a new session
      if (local) {
        local = false; // the on-device model failed: use the browser's normal way
        return;
      }
      close();
      ev.onStop("blocked");
    };
    r.onend = () => {
      if (over) return;
      if (!continuous && words) return done(); // Android has already waited for the pause
      before = words;
      quickEnds = Date.now() - openedAt < 500 ? quickEnds + 1 : 0;
      if (quickEnds >= 3 && !words) {
        close();
        ev.onStop("quiet");
        return;
      }
      setTimeout(open, 150);
    };
    try {
      r.start();
    } catch {
      close();
      ev.onStop("quiet");
    }
  };

  // Prefer recognition on the device itself, when it's already installed.
  const check = Rec.available?.({ langs: ["en-GB"], processLocally: true }) ?? Promise.resolve("unavailable");
  check
    .then((a) => (local = a === "available"))
    .catch(() => {})
    .then(open);
  return close;
}
