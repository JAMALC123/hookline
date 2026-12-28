"use client";
// Plays one Spot the Scam drill (plan step 3.4): before you start -> lock screen or ringing phone -> chat -> ending.
// This file holds the drill's state and talks to /api/spot-the-scam. The phone itself is drawn in phone.tsx.
//
// Security notes (for review):
// - Scammer lines and coaching notes come from an AI. They are rendered as React text only: no HTML, and the
//   fake web address is a <button> that ends the drill, never a real link.
// - The conversation lives in this component's memory. No localStorage, cookies or URL. The debrief shows it
//   once more (the replay), and it is wiped when the player starts again or leaves the page (Next keeps left pages alive in the background, so the
//   clean-up below is what makes that true).
// - `state` is the engine's sealed token: this code only passes it back, it can't read or change it.
// - Win or loss is always decided by the server.
import { useLayoutEffect, useRef, useState } from "react";
import type { SpotApiResponse } from "@/lib/spot/api";
import type { DrillInfo, DrillResult, DrillView } from "@/lib/spot/engine";
import { usesFreePlay } from "@/lib/spot/free-play";
import { recordPlay, syncProgress, type Progress } from "@/lib/spot/progress";
import { canRetry, LINK_OPENS_MS, OFFLINE, TAP_LINK, typingMs } from "@/lib/spot/ui";
import { askForMic, NUDGE, speak, VOICE_DRILLS } from "@/lib/spot/voice";
import { waitText } from "@/lib/check-ui";
import BeforeYouStart from "./before-you-start";
import DrillEnd from "./drill-end";
import { Conversation, Incoming, OpeningLink, PhoneFrame } from "./phone";
import FreePlayUsed from "./free-play-used";
import { Scene } from "../site";
import Shell from "./shell";
import VoiceCall from "./voice-call";

export type PlayerDrill = Pick<DrillInfo, "id" | "title" | "channel" | "maxTurns" | "maxMinutes" | "sender" | "secondSender" | "intro">;
export type Thread = "main" | "second";
export type Line = {
  id: number;
  who: "scammer" | "you";
  thread: Thread;
  text: string;
  /** Button drawn under this message. */
  action?: string;
  /** Your message that didn't get through. */
  failed?: boolean;
};

export type PlayState = {
  step: "before" | "starting" | "incoming" | "talking" | "end";
  lines: Line[];
  /** Conversation on screen. The parcel and sofa drills have two. */
  viewing: Thread;
  /** Conversation showing the typing dots. */
  typing: Thread | null;
  /** Conversation with a new message the player hasn't opened yet. It shows as a notification. */
  unread: Thread | null;
  /** Waiting for the scammer: their answer is on its way or still being "typed". */
  waiting: boolean;
  /** The scammer's asks so far. Only "Tap link" changes the screen: it makes the links in messages work. */
  buttons: string[];
  /** The fake web address the player has just tapped, while the practice browser "loads" it. */
  opening: string | null;
  /** A voice call: the scammer speaks and the player answers out loud. */
  voice: boolean;
  /** Voice call: the sentence being spoken now. */
  caption: string | null;
  repliesLeft: number;
  startedAt: number;
  token: string | null;
  error: { message: string; restart: boolean } | null;
  result: DrillResult | null;
  progress: Progress | null;
};

const FRESH: PlayState = {
  step: "before",
  lines: [],
  viewing: "main",
  typing: null,
  unread: null,
  waiting: false,
  buttons: [],
  opening: null,
  voice: false,
  caption: null,
  repliesLeft: 0,
  startedAt: 0,
  token: null,
  error: null,
  result: null,
  progress: null,
};

const CLIENT_TIMEOUT_MS = 32_000; // the server gives up at 25 s; this only catches a dead connection
const MIN_TYPING_MS = 900; // so a very quick answer still feels typed

const clock = () => Date.now();

type Answer = { ok: true; view: DrillView } | { ok: false; message: string; retry: boolean; played?: boolean };

async function post(body: object, signal: AbortSignal): Promise<Answer> {
  try {
    const res = await fetch("/api/spot-the-scam", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(CLIENT_TIMEOUT_MS)]),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as SpotApiResponse | null;
    if (data?.ok) return { ok: true, view: data };
    if (!data) return { ok: false, message: "Something went wrong on our side. Please try again.", retry: true };
    const wait = data.error === "rate_limited" ? ` You can play again ${waitText(Number(res.headers.get("Retry-After")))}.` : "";
    return { ok: false, message: data.message + wait, retry: canRetry(data.error), played: data.error === "played" };
  } catch {
    return { ok: false, message: OFFLINE, retry: true };
  }
}

export default function DrillPlayer({ drill, openDrills, onePlay, drillCount }: {
  drill: PlayerDrill;
  /** The drills this player can open. */
  openDrills: string[];
  /** This is the free drill and the player has no plan: it can be finished once. The server enforces it. */
  onePlay: boolean;
  drillCount: number;
}) {
  const [s, setS] = useState<PlayState>(FRESH);
  const [used, setUsed] = useState(false);
  // Each request or pressed button replaces the one before it: aborting stops its fetch and its typing dots.
  const current = useRef<AbortController | null>(null);
  const nextId = useRef(1);
  // Scammer messages that have arrived but aren't on screen yet, so the debrief never blames the player for them.
  const unseen = useRef(0);

  const patch = (p: Partial<PlayState>) => setS((old) => ({ ...old, ...p }));

  useLayoutEffect(
    () => () => {
      current.current?.abort();
      setS(FRESH);
    },
    [],
  );

  function begin(): AbortSignal {
    current.current?.abort();
    current.current = new AbortController();
    return current.current.signal;
  }

  /** The drill is over: save the streak (a date and drill ids, never the conversation) and show the debrief. */
  const finish = (result: DrillResult) => {
    const mine = recordPlay(result, drill.id);
    if (onePlay && usesFreePlay(result)) setUsed(true);
    setS({ ...FRESH, step: "end", result, progress: mine });
    if (!mine) return;
    // Signed in: join it with the account, then show the joined streak if this ending is still on screen.
    void syncProgress().then(({ progress, inAccount }) => {
      if (inAccount && progress) setS((old) => (old.result === result ? { ...old, progress } : old));
    });
  };

  async function start(voice: boolean) {
    const signal = begin();
    patch({ step: "starting", error: null });
    if (voice && !(await askForMic())) {
      if (signal.aborted) return;
      return patch({ step: "before", error: { message: "We couldn't use your microphone. Allow it in your browser and try again, or type your replies instead.", restart: false } });
    }
    if (signal.aborted) return;
    const a = await post({ op: "start", drill: drill.id }, signal);
    if (signal.aborted) return;
    if (!a.ok && a.played) {
      setUsed(true);
      return setS(FRESH);
    }
    if (!a.ok) return patch({ step: "before", error: { message: a.message, restart: false } });
    const now = clock();
    unseen.current = 0;
    setS({
      ...FRESH,
      step: "incoming",
      voice,
      lines: a.view.messages.map((m) => ({ id: nextId.current++, who: "scammer", thread: m.from, text: m.text, ...(m.action && { action: m.action }) })),
      buttons: a.view.buttons,
      repliesLeft: drill.maxTurns,
      startedAt: now,
      token: a.view.state ?? null,
    });
    window.scrollTo({ top: 0 });
  }

  /** Says a line on a voice call, with its subtitles. */
  const sayAloud = (text: string, signal: AbortSignal) =>
    speak(text, VOICE_DRILLS[drill.id] ?? "female", signal, (caption) => !signal.aborted && patch({ caption }));

  /** Opens the message or answers the call. On a voice call the scammer speaks first. */
  async function open() {
    patch({ step: "talking", startedAt: clock(), error: null, waiting: s.voice });
    if (!s.voice) return;
    // Called straight from the tap on Answer: phones only let a page speak after a tap.
    const signal = begin();
    await sayAloud(s.lines[0]?.text ?? "", signal);
    if (!signal.aborted) patch({ waiting: false, caption: null });
  }

  /** Voice call: the player has gone quiet. A fixed line of ours, not the AI's, so it isn't part of the conversation. */
  async function nudge() {
    if (s.waiting || s.result || !s.token) return;
    const signal = begin();
    patch({ waiting: true });
    await sayAloud(NUDGE, signal);
    if (!signal.aborted) patch({ waiting: false, caption: null });
  }

  async function send(text: string, thread: Thread = s.viewing) {
    if (s.waiting || !s.token || !text) return;
    const signal = begin();
    const mine: Line = { id: nextId.current++, who: "you", thread, text };
    setS((old) => ({ ...old, lines: [...old.lines.filter((l) => !l.failed), mine], waiting: true, typing: null, error: null }));

    const sentAt = clock();
    const dots = setTimeout(() => !signal.aborted && patch({ typing: thread }), 500);
    const a = await post({ op: "reply", state: s.token, text, ...(thread === "second" && { to: thread }) }, signal);
    clearTimeout(dots);
    if (signal.aborted) return;
    if (!a.ok) {
      return setS((old) => ({
        ...old,
        waiting: false,
        typing: null,
        lines: old.lines.map((l) => (l.id === mine.id ? { ...l, failed: true } : l)),
        error: { message: a.message, restart: !a.retry },
      }));
    }
    const v = a.view;
    // Real details typed, or real help needed: nothing left to read, so go straight there.
    if (v.result && !v.messages.length) return finish(v.result);
    unseen.current = v.messages.length;
    patch({ token: v.state ?? null, repliesLeft: drill.maxTurns - v.turn });
    await deliver(v, signal, sentAt);
  }

  /** Show the scammer's messages one at a time, with typing dots before each, like a real phone. */
  async function deliver(v: DrillView, signal: AbortSignal, sentAt: number) {
    for (const [i, m] of v.messages.entries()) {
      // An automatic text just arrives: nobody is typing it.
      const notice = m.from === "second" && !!drill.secondSender?.notice;
      patch({ typing: notice ? null : m.from });
      const aloud = s.voice && m.from === "main";
      const wait = aloud ? 0 : i === 0 ? MIN_TYPING_MS - (clock() - sentAt) : typingMs(m.text);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (signal.aborted) return;
      const line: Line = { id: nextId.current++, who: "scammer", thread: m.from, text: m.text, ...(m.action && { action: m.action }) };
      unseen.current--;
      setS((old) => ({ ...old, typing: null, ...(m.from !== old.viewing && !aloud && { unread: m.from }), lines: [...old.lines, line], buttons: m.action && !old.buttons.includes(m.action) ? [...old.buttons, m.action] : old.buttons }));
      if (aloud) {
        await sayAloud(m.text, signal);
        if (signal.aborted) return;
        patch({ caption: null });
      }
    }
    // If the drill ended on this turn, the last message stays up until the player taps "See how you did".
    setS((old) => ({ ...old, waiting: false, typing: null, buttons: v.buttons, result: v.result ?? null }));
  }

  /** Tapping the link, or blocking / hanging up. Works while the scammer is still "typing", like a real phone. */
  async function end(body: { op: "press"; action: string } | { op: "leave" }, opening: string | null = null) {
    if (!s.token) return;
    const signal = begin();
    patch({ waiting: true, typing: null, caption: null, error: null, opening });
    const [a] = await Promise.all([
      post({ ...body, state: s.token, unseen: unseen.current }, signal),
      new Promise((r) => setTimeout(r, opening ? LINK_OPENS_MS : 0)),
    ]);
    if (signal.aborted) return;
    if (a.ok && a.view.result) return finish(a.view.result);
    patch({ waiting: false, opening: null, error: a.ok ? null : { message: a.message, restart: !a.retry } });
  }

  function quit() {
    current.current?.abort();
    setS(FRESH);
  }

  if (s.step === "end" && s.result) {
    return (
      <Shell>
        <DrillEnd drill={drill} result={s.result} progress={s.progress} openDrills={openDrills} drillCount={drillCount} onAgain={used ? undefined : quit} />
      </Shell>
    );
  }
  if (used && s.step === "before") return <Shell><FreePlayUsed /></Shell>;
  if (s.step === "before" || s.step === "starting") {
    return (
      <Scene>
        <BeforeYouStart drill={drill} starting={s.step === "starting"} error={s.error?.message} onStart={start} />
      </Scene>
    );
  }
  const talking = {
    drill,
    s,
    onSend: (text: string) => send(text),
    onOpenLink: (address: string) => end({ op: "press", action: TAP_LINK }, address),
    onLeave: () => end({ op: "leave" }),
    onSwitch: (viewing: Thread) => setS((old) => ({ ...old, viewing, unread: old.unread === viewing ? null : old.unread })),
    onSeeResult: () => s.result && finish(s.result),
    onQuit: quit,
  };
  return (
    <main>
      <PhoneFrame>
        {s.step === "incoming" ? (
          <Incoming drill={drill} opening={s.lines[0]?.text ?? ""} busy={s.waiting} error={s.error?.message} onOpen={open} onDecline={() => end({ op: "leave" })} onQuit={quit} />
        ) : s.opening ? (
          <OpeningLink address={s.opening} onQuit={quit} />
        ) : s.voice ? (
          <VoiceCall {...talking} onSay={(text) => send(text, "main")} onNudge={nudge} />
        ) : (
          <Conversation {...talking} />
        )}
      </PhoneFrame>
    </main>
  );
}
