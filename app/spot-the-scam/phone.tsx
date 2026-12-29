"use client";
// The practice phone (plan step 3.4): lock screen, ringing call, and the conversation itself.
// Drawing only: what happens next is decided in drill-player.tsx and by the server.
//
// Our own look on purpose: it feels like a phone, but copies no real app's name, logo or colours (brief: practice rules).
// The "Practice" strip is always on screen, so nobody can mistake it for the real thing, including in a screenshot.
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { charCount } from "@/lib/check-ui";
import type { DrillChannel } from "@/lib/spot/scenario";
import { overText, REPLY_MAX, splitLinks, TAP_LINK } from "@/lib/spot/ui";
import Street from "../street";
import type { Line, PlayerDrill, PlayState, Thread } from "./drill-player";

// ---------- The frame ----------

/**
 * Fills the screen on a phone; draws a phone in the middle of the page on anything bigger.
 * On phones it also follows the "visual viewport": when the keyboard opens, iPhones slide the page up and
 * would hide who the message is from. Skipped while zoomed in, so pinch-to-zoom still works.
 */
export function PhoneFrame({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    const vv = window.visualViewport;
    if (!el || !vv) return;
    const framed = window.matchMedia("(min-width: 640px) and (min-height: 600px)");
    const fit = () => {
      if (framed.matches) return el.removeAttribute("style");
      if (Math.abs(vv.scale - 1) > 0.01) return;
      el.style.height = `${vv.height}px`;
      el.style.transform = `translateY(${vv.offsetTop}px)`;
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, []);
  return (
    <div className="framed:flex framed:min-h-dvh framed:items-center framed:justify-center framed:relative framed:bg-linear-to-b framed:from-[#1d1a63] framed:via-[#7a47b4] framed:to-[#ffb48f] framed:py-6">
      <div className="absolute inset-x-0 bottom-0 hidden framed:block"><Street time="dusk" /></div>
      <div
        ref={box}
        className="fixed inset-x-0 top-0 flex h-dvh flex-col overflow-hidden bg-white framed:relative framed:h-[min(46rem,calc(100dvh-3rem))] framed:w-[24rem] framed:rounded-[2.5rem] framed:border-[10px] framed:border-neutral-900 framed:shadow-2xl"
      >
        {children}
      </div>
    </div>
  );
}

/** `repliesLeft`: null once the drill is over, absent before it starts. */
export function PracticeStrip({ repliesLeft, onQuit }: { repliesLeft?: number | null; onQuit: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-2 bg-indigo-950 pl-4 text-[0.85rem] text-indigo-100">
      <p className="flex flex-1 flex-wrap items-center gap-2 py-1.5">
        <span className="rounded-full border border-indigo-300 px-2 py-0.5">Practice</span>
        {repliesLeft !== undefined && (
          <span data-testid="replies-left" className="rounded-full bg-white px-3 py-0.5 text-[1.05rem] font-bold text-indigo-950">
            {repliesLeft === null ? "Drill over" : `${repliesLeft} ${repliesLeft === 1 ? "reply" : "replies"} left`}
          </span>
        )}
      </p>
      <button type="button" onClick={onQuit} className="min-h-11 px-4 underline outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-inset">Quit</button>
    </div>
  );
}

export function Avatar({ name, big }: { name: string; big?: boolean }) {
  const unknown = /^unknown/i.test(name);
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full bg-violet-700 font-bold text-white ${big ? "h-28 w-28 text-5xl" : "h-11 w-11 text-xl"}`}>
      {unknown ? (
        <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" fill="currentColor"><circle cx="12" cy="8" r="4.5" /><path d="M3 21a9 7.5 0 0 1 18 0z" /></svg>
      ) : (
        name[0].toUpperCase()
      )}
    </span>
  );
}

// ---------- Lock screen and ringing call ----------

export function Incoming({ drill, opening, busy, error, onOpen, onDecline, onQuit }: {
  drill: PlayerDrill;
  opening: string;
  busy: boolean;
  error?: string;
  onOpen: () => void;
  onDecline: () => void;
  onQuit: () => void;
}) {
  const [now] = useState(() => new Date());
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const { name, number } = drill.sender;

  if (drill.channel === "call") {
    return (
      <div className="flex min-h-0 flex-1 flex-col spot-night text-white">
        <PracticeStrip onQuit={onQuit} />
        <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 py-8 text-center">
          <h1 ref={heading} tabIndex={-1} className="text-lg outline-none">Incoming call</h1>
          <div className="spot-ring mt-6 rounded-full"><Avatar name={name} big /></div>
          <p className="mt-6 text-3xl font-bold leading-tight">{name}</p>
          <p className="mt-1 text-lg">{number}</p>
          {error && <p role="alert" className="mt-4 rounded-xl bg-white p-3 text-red-900">{error}</p>}
          <div className="mt-auto flex w-full justify-around pt-8">
            <RoundButton label="Decline" colour="bg-red-700" onClick={onDecline} disabled={busy} down />
            <RoundButton label="Answer" colour="bg-green-700" onClick={onOpen} disabled={busy} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col spot-night text-white">
      <PracticeStrip onQuit={onQuit} />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-8 pb-6">
        <p className="text-center text-lg">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>
        <p className="text-center text-7xl font-semibold tabular-nums">{clock(now)}</p>
        <h1 ref={heading} tabIndex={-1} className="sr-only">New message on your practice phone</h1>
        <button type="button" onClick={onOpen} className="spot-notify mt-8 w-full rounded-3xl bg-white p-4 text-left text-black shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
          <span className="flex items-center gap-3">
            <Avatar name={name} />
            <span className="flex-1">
              <span className="block font-bold leading-tight">{name}</span>
              <span className="block text-[0.9rem] text-neutral-700">{drill.channel === "chat" ? "New chat message" : "New text message"} · now</span>
            </span>
          </span>
          <span className="mt-2 line-clamp-3 [overflow-wrap:anywhere]">{opening}</span>
        </button>
        <p className="mt-auto pt-6 text-center">Tap the message to open it</p>
      </div>
    </div>
  );
}

export function RoundButton({ label, colour, onClick, disabled, down, small }: { label: string; colour: string; onClick: () => void; disabled?: boolean; down?: boolean; small?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="group flex flex-col items-center gap-2 font-semibold outline-none disabled:opacity-60">
      <span className={`flex ${small ? "h-14 w-14" : "h-20 w-20"} items-center justify-center rounded-full group-focus-visible:ring-4 group-focus-visible:ring-white ${colour}`}><Handset down={down} className={small ? "h-7 w-7" : "h-10 w-10"} /></span>
      {label}
    </button>
  );
}

function Handset({ down, className }: { down?: boolean; className: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} ${down ? "rotate-[135deg]" : ""}`} fill="currentColor">
      <path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" />
    </svg>
  );
}

const clock = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// ---------- The conversation ----------

type Look = { log: string; theirs: string; mine: string; note: string };
const LOOK: Record<DrillChannel, Look> = {
  text: { log: "bg-linear-to-b from-sky-100 to-indigo-200", theirs: "bg-white text-black shadow-sm", mine: "bg-blue-700 text-white shadow-sm", note: "text-neutral-700" },
  chat: { log: "bg-linear-to-b from-violet-100 to-fuchsia-200", theirs: "bg-white text-black shadow-sm", mine: "bg-violet-700 text-white shadow-sm", note: "text-neutral-700" },
  call: { log: "spot-night", theirs: "bg-white text-black shadow-sm", mine: "bg-amber-200 text-black shadow-sm", note: "text-indigo-100" },
};

export function Conversation({ drill, s, banner, onSend, onOpenLink, onLeave, onSwitch, onSeeResult, onQuit }: {
  drill: PlayerDrill;
  s: PlayState;
  /** A line under the header: during a voice call, what is happening on the call while the player reads a text. */
  banner?: string;
  onSend: (text: string) => void;
  onOpenLink: (address: string) => void;
  onLeave: () => void;
  onSwitch: (t: Thread) => void;
  onSeeResult: () => void;
  onQuit: () => void;
}) {
  const [blocking, setBlocking] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // A text that arrives during a call looks like a text, not like more of the call.
  const call = drill.channel === "call" && s.viewing === "main";
  const look = LOOK[drill.channel === "call" && !call ? "text" : drill.channel];
  const senderOf = (t: Thread) => (t === "second" && drill.secondSender ? drill.secondSender : drill.sender);
  const sender = senderOf(s.viewing);
  const lines = s.lines.filter((l) => l.thread === s.viewing);
  // Reading an automatic text: it can't be answered, so offer the way back to the chat instead.
  const reading = s.viewing === "second" && !!drill.secondSender?.notice;
  const news = s.unread && s.unread !== s.viewing ? s.unread : null;
  const newest = news && s.lines.findLast((l) => l.thread === news);
  const other: Thread = s.viewing === "main" ? "second" : "main";
  const twoChats = s.lines.some((l) => l.thread === other);
  const typing = s.typing === s.viewing;
  const over = s.result !== null;
  const canAct = !over && s.token !== null;

  // Start (and change conversation) at the name of who is messaging, for screen readers and keyboards.
  useEffect(() => heading.current?.focus(), [s.viewing]);

  // Keep the newest message in view, also when the keyboard opens and the space shrinks.
  useEffect(() => {
    const el = log.current;
    if (!el) return;
    const down = () => (el.scrollTop = el.scrollHeight);
    down();
    const ro = new ResizeObserver(down);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lines.length, typing, s.viewing, over]);

  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${look.log}`}>
      <PracticeStrip onQuit={onQuit} repliesLeft={over ? null : s.repliesLeft} />

      <header className={`flex shrink-0 items-center gap-3 border-b px-4 py-2 ${call ? "border-indigo-700 bg-indigo-950 text-white" : "border-indigo-200 bg-white"}`}>
        {twoChats && !reading && (
          <button type="button" onClick={() => onSwitch(other)} aria-label={`Go to the messages from ${senderOf(other).name}`} className={`-ml-3 -mr-2 flex h-12 w-10 shrink-0 items-center justify-center rounded-lg ${call ? "text-white" : "text-blue-800"} outline-none focus-visible:ring-4 focus-visible:ring-blue-400`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4l-8 8 8 8" /></svg>
          </button>
        )}
        {!(call && twoChats) && <Avatar name={sender.name} />}
        <div className="min-w-0 flex-1">
          <h1 ref={heading} tabIndex={-1} className="font-bold leading-tight outline-none [overflow-wrap:anywhere]">{sender.name}</h1>
          <p className="text-[0.9rem] leading-tight">
            {sender.number}
          </p>
          {call && <CallTime since={s.startedAt} stopped={over} />}
        </div>
        {canAct && !reading && (
          <button
            type="button"
            onClick={() => (call ? onLeave() : setBlocking(true))}
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 font-bold outline-none focus-visible:ring-4 focus-visible:ring-blue-400 ${call ? "bg-red-700 text-white" : "border-2 border-red-800 bg-white text-red-800"}`}
          >
            {call && <Handset down className="h-5 w-5" />}
            {call ? "Hang up" : "Block"}
          </button>
        )}
      </header>

      {banner && <p className="line-clamp-3 shrink-0 bg-indigo-950 px-4 py-2 text-center text-white">{banner}</p>}

      {/* A text from a different number drops in from the top, as on a real phone. */}
      <p role="status" className="sr-only">{news ? `New message from ${senderOf(news).name}` : ""}</p>
      {news && newest && (
        <TextNotice name={senderOf(news).name} text={newest.text} onOpen={() => onSwitch(news)} />
      )}

      <div ref={log} role="log" aria-live="polite" aria-label={call ? "What's been said" : "Messages"} tabIndex={0} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-3 py-3 outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-inset">
        <div className="mt-auto flex flex-col gap-2">
          <p className={`text-center text-[0.9rem] ${look.note}`}>{call ? "What they say appears here" : `Today ${clock(new Date(s.startedAt))}`}</p>
          {lines.map((l) => (
            <Bubble key={l.id} line={l} look={look} tappable={canAct && s.buttons.includes(TAP_LINK)} them={sender.name} onOpenLink={onOpenLink} onRetry={s.error?.restart ? undefined : () => onSend(l.text)} />
          ))}
          {typing && (
            <p className={`spot-in self-start rounded-2xl rounded-bl-md px-4 py-3 ${look.theirs}`}>
              <span className="sr-only">{call ? "They're speaking" : "They're typing"}</span>
              <span aria-hidden="true" className="spot-dots flex h-5 items-center gap-1.5"><i /><i /><i /></span>
            </p>
          )}
        </div>
      </div>

      <div className={`shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${call ? "border-indigo-700 bg-indigo-950 text-white" : "border-indigo-200 bg-white"}`}>
        {over ? (
          <div role="status">
            <p className="mb-3 text-center text-lg font-bold leading-snug">{overText(s.result!.reason, s.repliesLeft)}</p>
            <button type="button" className="btn-primary w-full" onClick={onSeeResult}>See how you did</button>
          </div>
        ) : s.error?.restart ? (
          <div role="alert">
            <p className="mb-2 text-center font-semibold">{s.error.message}</p>
            <button type="button" className="btn-primary w-full" onClick={onQuit}>Start again</button>
          </div>
        ) : blocking ? (
          <BlockSheet busy={s.waiting && !s.typing} error={s.error?.message} onBlock={onLeave} onCancel={() => setBlocking(false)} />
        ) : (
          <>
            {s.error && <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-red-950">{s.error.message}</p>}
            {reading ? (
              <>
                <p className="mb-2 text-center">This is an automatic text. You can&apos;t reply to it.</p>
                <button type="button" className="btn-primary w-full" onClick={() => onSwitch("main")}>Back to the {drill.channel === "call" ? "call" : "chat"}</button>
              </>
            ) : (
              <Composer channel={drill.channel} waiting={s.waiting} onSend={onSend} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** A new message from someone else, dropping in from the top. */
export function TextNotice({ name, text, onOpen }: { name: string; text: string; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="spot-notify mx-3 mt-3 flex shrink-0 items-start gap-3 rounded-2xl border-2 border-neutral-400 bg-white p-3 text-left text-black shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-blue-400">
      <Avatar name={name} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2"><span className="font-bold leading-tight">{name}</span><span className="text-[0.9rem] text-neutral-700">now</span></span>
        <span className="line-clamp-3 [overflow-wrap:anywhere]">{text}</span>
      </span>
    </button>
  );
}

function Bubble({ line, look, tappable, them, onOpenLink, onRetry }: {
  line: Line;
  look: Look;
  tappable: boolean;
  them: string;
  onOpenLink: (address: string) => void;
  onRetry?: () => void;
}) {
  const mine = line.who === "you";
  return (
    <div className={`spot-in flex max-w-[85%] flex-col gap-1.5 ${mine ? "items-end self-end" : "items-start self-start"}`}>
      <div className={`rounded-2xl px-4 py-2.5 whitespace-pre-wrap [overflow-wrap:anywhere] ${mine ? `rounded-br-md ${look.mine}` : `rounded-bl-md ${look.theirs}`}`}>
        <span className="sr-only">{mine ? "You: " : `${them}: `}</span>
        {mine
          ? line.text
          : splitLinks(line.text).map((p, i) =>
              p.link && tappable ? (
                // A button, not a link: there is no web address behind it. Pressing it ends the drill.
                <button key={i} type="button" onClick={() => onOpenLink(p.text)} className="inline rounded-sm text-left text-blue-700 underline underline-offset-2 outline-none [overflow-wrap:anywhere] focus-visible:ring-4 focus-visible:ring-blue-400">{p.text}</button>
              ) : (
                <Fragment key={i}>{p.text}</Fragment>
              ),
            )}
      </div>
      {line.failed && (
        <p className="flex flex-wrap items-center justify-end gap-x-3 font-semibold text-red-800">
          Not sent
          {onRetry && <button type="button" onClick={onRetry} className="min-h-11 underline">Try again</button>}
        </p>
      )}
    </div>
  );
}

/**
 * What a phone does when you tap a link: the browser opens and starts to load. Nothing is loaded, because there is no
 * page. The ending follows a moment later, before anyone could be asked for anything.
 */
export function OpeningLink({ address, onQuit }: { address: string; onQuit: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-white">
      <PracticeStrip onQuit={onQuit} />
      <div className="shrink-0 border-b border-neutral-300 bg-neutral-100 p-3">
        <p className="truncate rounded-full bg-white px-4 py-2 text-center">{address}</p>
      </div>
      <div className="h-1 shrink-0 bg-neutral-200"><div className="spot-load h-full w-4/5 bg-blue-700" /></div>
      <p role="status" className="sr-only">Opening the link</p>
    </div>
  );
}

function BlockSheet({ busy, error, onBlock, onCancel }: { busy: boolean; error?: string; onBlock: () => void; onCancel: () => void }) {
  const first = useRef<HTMLParagraphElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div role="group" aria-labelledby="block-q">
      <p id="block-q" ref={first} tabIndex={-1} className="mb-2 text-center font-semibold outline-none">Block this number and delete the messages?</p>
      {error && <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-red-950">{error}</p>}
      <div className="flex gap-3">
        <button type="button" className="btn-secondary flex-1 !px-3" onClick={onCancel}>Keep chatting</button>
        <button type="button" className="btn-primary flex-1 !bg-red-800 !px-3" onClick={onBlock} disabled={busy}>Block</button>
      </div>
    </div>
  );
}

export function Composer({ channel, waiting, onSend }: { channel: DrillChannel; waiting: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const id = useId();
  const count = charCount(text);
  const tooLong = count > REPLY_MAX;
  const label = channel === "call" ? "Type what you'd say" : "Type your reply";

  function submit() {
    if (waiting || tooLong || !text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <form method="dialog" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {count > REPLY_MAX * 0.8 && <p role="status" className={`mb-1 font-semibold ${tooLong ? "text-red-800" : ""}`}>{count} of {REPLY_MAX} characters</p>}
      <div className="flex items-end gap-2">
        <label htmlFor={id} className="sr-only">{label}</label>
        <textarea
          id={id}
          // An unusual name and no autofill: phones must never offer a saved card, code or address here.
          name="practice-reply"
          autoComplete="off"
          spellCheck={false}
          rows={1}
          value={text}
          placeholder={label}
          enterKeyHint="send"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends, Shift+Enter starts a new line. Not while a phone or language keyboard is mid-word.
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-3xl border-2 border-neutral-500 bg-white px-4 py-2 text-black outline-none placeholder:text-neutral-600 focus:border-blue-700 focus:ring-4 focus:ring-blue-200"
        />
        <button type="submit" disabled={waiting || tooLong || !text.trim()} aria-label="Send" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-800 text-white outline-none focus-visible:ring-4 focus-visible:ring-blue-400 focus-visible:ring-offset-2 disabled:bg-neutral-500">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V4M5 11l7-7 7 7" /></svg>
        </button>
      </div>
    </form>
  );
}

// ---------- The call timer ----------

/** The time now, updated every second. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function CallTime({ since, stopped }: { since: number; stopped: boolean }) {
  const now = useNow();
  const secs = Math.max(0, Math.floor((now - since) / 1000));
  return <p className="text-[0.9rem] leading-tight tabular-nums">{stopped ? "Call ended" : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</p>;
}
