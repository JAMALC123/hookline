"use client";
// The Check page (plan step 2.8): paste a message or add a screenshot, get a traffic-light verdict.
//
// Security notes (for review):
// - Everything from the server (red flags, evidence quotes, advice, screenshot transcript) is rendered
//   as React text. Nothing uses dangerouslySetInnerHTML and nothing is turned into a link.
//   Phones also auto-link numbers and emails; app/layout.tsx turns that off with format-detection.
// - "Ask family" shares the verdict, red-flag titles and advice only: never the message or the quotes,
//   which can hold the scammer's link or number (see shareText in lib/check-ui.ts).
// - Screenshots are re-drawn in the browser before upload (lib/shrink-image.ts), which also strips
//   hidden location data.
// - The message and result are never kept in the browser. Reloading the page forgets them.
//   One HttpOnly cookie, set by the server, holds the month and how many free checks were used (lib/free-limit.ts).
import { useEffect, useRef, useState } from "react";
import { markMessage } from "@/lib/highlight";
import MarkedMessage from "./marked-message";
import type { FreeLeft } from "@/lib/check-api";
import type { Verdict } from "@/lib/verdict";
import {
  CLIENT_ERRORS,
  LEVEL_COPY,
  MAX_TEXT_CHARS,
  charCount,
  freeLeftText,
  scamTypeLabel,
  shareText,
  waitText,
  type Level,
} from "@/lib/check-ui";
import { shrinkImage } from "@/lib/shrink-image";
import FreeLimit, { SignUpButton } from "./free-limit";

type Ok = { ok: true; kind: "text" | "screenshot"; verdict: Verdict; transcript?: string; checksLeftThisHour: number; free?: FreeLeft };
type Fail = { ok: false; error: string; message: string; free?: FreeLeft };

type State =
  | { step: "form"; error?: string }
  | { step: "checking"; kind: "text" | "screenshot" }
  | { step: "result"; result: Ok }
  | { step: "limit"; free: FreeLeft };

const CLIENT_TIMEOUT_MS = 20_000; // the server gives up at 10 s; this only catches a dead connection

export default function CheckForm({ allowance }: { allowance: string }) {
  const [state, setState] = useState<State>({ step: "form" });
  const [text, setText] = useState("");
  const [image, setImage] = useState<{ file: Blob; preview: string } | null>(null);
  const [preparing, setPreparing] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorBox = useRef<HTMLDivElement>(null);

  // Move focus to the new screen's heading, so screen readers and keyboard users land in the right place.
  useEffect(() => {
    if (state.step === "result" || state.step === "limit") {
      window.scrollTo({ top: 0 });
      heading.current?.focus();
    }
    if (state.step === "form" && state.error) errorBox.current?.focus();
  }, [state]);

  // Free the preview picture's memory when it's replaced or the page closes.
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.preview); }, [image]);

  async function addImage(file: File | undefined | null) {
    if (!file) return;
    setPreparing(true);
    setState({ step: "form" });
    const shrunk = await shrinkImage(file);
    setPreparing(false);
    if (!shrunk.ok) {
      if (fileInput.current) fileInput.current.value = "";
      setState({ step: "form", error: CLIENT_ERRORS.badImage });
      return;
    }
    setImage({ file: shrunk.file, preview: URL.createObjectURL(shrunk.file) });
  }

  function removeImage() {
    setImage(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (preparing) return;
    if (!image) {
      if (!text.trim()) return setState({ step: "form", error: CLIENT_ERRORS.empty });
      if (charCount(text) > MAX_TEXT_CHARS) return setState({ step: "form", error: CLIENT_ERRORS.tooLong });
    }
    const kind = image ? "screenshot" : "text";
    setState({ step: "checking", kind });

    let body: BodyInit;
    const headers: Record<string, string> = {};
    if (image) {
      const form = new FormData();
      form.append("image", image.file, "screenshot.jpg");
      body = form;
    } else {
      body = JSON.stringify({ text });
      headers["Content-Type"] = "application/json";
    }

    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/check", { method: "POST", body, headers, signal: abort.signal, cache: "no-store" });
      const data = (await res.json().catch(() => null)) as Ok | Fail | null;
      if (data && data.ok) return setState({ step: "result", result: data });
      if (data && (data.error === "free_limit" || data.error === "sign_up") && data.free) return setState({ step: "limit", free: data.free });
      setState({ step: "form", error: errorText(res, data) });
    } catch {
      setState({ step: "form", error: abort.signal.aborted ? timeoutText() : CLIENT_ERRORS.offline });
    } finally {
      clearTimeout(timer);
    }
  }

  function startAgain() {
    setText("");
    removeImage();
    setState({ step: "form" });
    window.scrollTo({ top: 0 });
  }

  if (state.step === "checking") return <Checking kind={state.kind} />;
  if (state.step === "result") return <Result result={state.result} message={state.result.transcript ?? text} heading={heading} onAgain={startAgain} />;
  if (state.step === "limit") return <FreeLimit free={state.free} heading={heading} />;

  const count = charCount(text);
  const nearLimit = count > MAX_TEXT_CHARS * 0.8;

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold leading-tight">Is this message a scam?</h1>
        <p className="mt-2">Paste a text, email or WhatsApp message, or add a screenshot of it. We&apos;ll point out the warning signs and tell you what to do.</p>
        <p className="mt-2 font-semibold">{allowance}</p>
        <p className="mt-2 text-neutral-700">We keep the message for up to 30 days to check Hookline is working well, then delete it. Please don&apos;t paste passwords or card numbers.</p>
      </div>

      {state.error && (
        <div ref={errorBox} tabIndex={-1} role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950 outline-none focus-visible:ring-4 focus-visible:ring-blue-600">
          {state.error}
        </div>
      )}

      {image ? (
        <div className="flex flex-col gap-3 rounded-xl border-2 border-neutral-400 p-4">
          <p className="font-semibold">Your screenshot</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob: URL), not a remote image */}
          <img src={image.preview} alt="The screenshot you added" className="max-h-80 w-auto self-start rounded-lg border border-neutral-300 object-contain" />
          <button type="button" onClick={removeImage} className="btn-secondary self-start">Remove screenshot</button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="message" className="font-semibold">Paste the message here</label>
            <textarea
              id="message"
              name="message"
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPaste={(e) => {
                // A copied screenshot pasted straight into the box (common on computers).
                const file = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
                if (file) {
                  e.preventDefault();
                  void addImage(file);
                }
              }}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-describedby="message-help"
              className="w-full rounded-xl border-2 border-neutral-500 bg-white p-4 leading-relaxed outline-none focus:border-blue-700 focus:ring-4 focus:ring-blue-200"
            />
            <p id="message-help" className={nearLimit ? "font-semibold text-red-800" : "text-neutral-700"}>
              {nearLimit
                ? `${count.toLocaleString("en-GB")} of ${MAX_TEXT_CHARS.toLocaleString("en-GB")} characters`
                : "You don't need to include your own passwords or card numbers."}
            </p>
          </div>

          <p className="text-center font-semibold text-neutral-700" aria-hidden="true">or</p>

          <div>
            <input
              ref={fileInput}
              id="screenshot"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => void addImage(e.target.files?.[0])}
            />
            <button type="button" className="btn-secondary w-full" onClick={() => fileInput.current?.click()} disabled={preparing}>
              {preparing ? "Getting your screenshot ready…" : "Add a screenshot"}
            </button>
          </div>
        </>
      )}

      <button type="submit" className="btn-primary w-full" disabled={preparing}>
        Check this message
      </button>
    </form>
  );
}

function errorText(res: Response, data: Fail | null): string {
  // The server's messages are fixed, friendly sentences (lib/check-api.ts), safe to show as text.
  let msg = data?.message;
  if (!msg) {
    // Not our JSON: the platform answered (e.g. Vercel's own size or time limit).
    if (res.status === 413) msg = "That's too big to check. Try a smaller screenshot, or paste the text instead.";
    else if (res.status === 504) return timeoutText();
    else msg = "Something went wrong on our side. Please try again. If you're worried, don't click links, call numbers or reply.";
  }
  if (data?.error === "rate_limited") {
    msg += ` You can check again ${waitText(Number(res.headers.get("Retry-After")))}.`;
  }
  return msg;
}

const timeoutText = () =>
  "That took too long. Please try again. If you're worried, don't click links, call numbers or reply.";

function Checking({ kind }: { kind: "text" | "screenshot" }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5 py-16 text-center">
      <div className="h-14 w-14 animate-spin rounded-full border-8 border-neutral-300 border-t-blue-700 motion-reduce:animate-none" aria-hidden="true" />
      <p className="text-2xl font-bold">{kind === "screenshot" ? "Reading your screenshot…" : "Checking your message…"}</p>
      <p>This usually takes about 5 seconds.</p>
    </div>
  );
}

const CARD: Record<Level, string> = {
  scam: "bg-red-700 text-white border-red-900",
  suspicious: "bg-amber-300 text-black border-amber-700",
  no_red_flags: "bg-green-100 text-green-950 border-green-800",
};

/** Not a tick for "no red flags": a tick reads as "safe", which we never say. */
function LevelIcon({ level }: { level: Level }) {
  const common = { width: 56, height: 56, viewBox: "0 0 56 56", "aria-hidden": true as const, className: "shrink-0" };
  if (level === "scam")
    return (
      <svg {...common}>
        <polygon points="16,2 40,2 54,16 54,40 40,54 16,54 2,40 2,16" fill="white" />
        <path d="M18 18 L38 38 M38 18 L18 38" stroke="#b91c1c" strokeWidth="7" strokeLinecap="round" />
      </svg>
    );
  if (level === "suspicious")
    return (
      <svg {...common}>
        <polygon points="28,3 54,51 2,51" fill="black" />
        <rect x="25" y="19" width="6" height="18" rx="3" fill="#fcd34d" />
        <circle cx="28" cy="44" r="3.5" fill="#fcd34d" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="28" cy="28" r="26" fill="#14532d" />
      <circle cx="28" cy="16" r="4" fill="white" />
      <rect x="24.5" y="24" width="7" height="19" rx="3" fill="white" />
    </svg>
  );
}

function Result({ result, message, heading, onAgain }: { result: Ok; message: string; heading: React.RefObject<HTMLHeadingElement | null>; onAgain: () => void }) {
  const v = result.verdict;
  const copy = LEVEL_COPY[v.verdict];
  const type = scamTypeLabel(v.scam_type);
  const [shareNote, setShareNote] = useState("");
  // Null when no red flag points at particular words: then the flags are listed on their own, as below.
  const marked = markMessage(message, v.red_flags);

  async function askFamily() {
    const text = shareText(v);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Hookline check", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setShareNote("Copied. Paste it into a message to someone you trust.");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // they closed the share menu
      setShareNote("Sharing didn't work on this device. Tell someone you trust what the result says.");
    }
  }

  return (
    <div className="flex flex-col gap-7">
      <section aria-labelledby="verdict-heading" className={`rounded-2xl border-4 p-5 ${CARD[v.verdict]}`}>
        <div className="flex items-start gap-4">
          <LevelIcon level={v.verdict} />
          <div>
            <p className="font-bold uppercase tracking-wide">{copy.badge}</p>
            <h1 id="verdict-heading" ref={heading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">
              {copy.headline}
            </h1>
          </div>
        </div>
        <p className="mt-3 text-lg font-semibold">{copy.sub}</p>
        {type && <p className="mt-2">{type}</p>}
      </section>

      {marked && <MarkedMessage marked={marked} fromScreenshot={result.kind === "screenshot"} />}

      {!marked && v.red_flags.length > 0 && (
        <section aria-labelledby="flags-heading">
          <h2 id="flags-heading" className="text-2xl font-bold">Red flags</h2>
          <ul className="mt-3 flex flex-col gap-4">
            {v.red_flags.map((f, i) => (
              <li key={i} className="rounded-xl border-2 border-neutral-300 p-4">
                <p className="font-semibold">{f.flag}</p>
                {/* Plain text on purpose: the quote may hold the scammer's link or number. */}
                <p className="mt-2 text-neutral-800">
                  <span className="font-semibold">{f.source === "message" ? "In the message: " : "What we found: "}</span>
                  <span className="rounded bg-neutral-100 px-1 font-mono [overflow-wrap:anywhere]">
                    {f.source === "message" ? `“${f.evidence}”` : f.evidence}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="todo-heading">
        <h2 id="todo-heading" className="text-2xl font-bold">What to do now</h2>
        <ol className="mt-3 flex list-decimal flex-col gap-3 pl-7 marker:font-bold">
          {v.what_to_do.map((s, i) => (
            <li key={i} className="pl-1 [overflow-wrap:anywhere]">{s}</li>
          ))}
        </ol>
      </section>

      {result.transcript && !marked && (
        <details className="rounded-xl border-2 border-neutral-300 p-4">
          <summary className="cursor-pointer font-semibold">What we read from your screenshot</summary>
          <p className="mt-3 whitespace-pre-wrap font-mono text-neutral-800 [overflow-wrap:anywhere]">{result.transcript}</p>
        </details>
      )}

      <div className="flex flex-col gap-3">
        <button type="button" className="btn-primary w-full" onClick={askFamily}>
          Ask family
        </button>
        {shareNote && <p role="status">{shareNote}</p>}
        <button type="button" className="btn-secondary w-full" onClick={onAgain}>
          Check another message
        </button>
      </div>

      {result.free && <p className="font-semibold">{freeLeftText(result.free)}</p>}
      {result.free?.left === 0 && result.free.withAccount && <SignUpButton />}
      {!result.free && result.checksLeftThisHour <= 5 && (
        <p className="text-neutral-700">
          {result.checksLeftThisHour === 0
            ? "That was your last check this hour."
            : `You can do ${result.checksLeftThisHour} more ${result.checksLeftThisHour === 1 ? "check" : "checks"} this hour.`}
        </p>
      )}

      <p className="text-neutral-700">Hookline can get things wrong. If you&apos;re not sure, don&apos;t act on the message: check with the company or person through a route you already trust.</p>
    </div>
  );
}
