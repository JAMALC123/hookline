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
import { recordPlay, type Progress } from "@/lib/spot/progress";
import type { FamilySetup } from "@/lib/spot/scenario";
import { canRetry, OFFLINE, typingMs } from "@/lib/spot/ui";
import { waitText } from "@/lib/check-ui";
import BeforeYouStart from "./before-you-start";
import DrillEnd from "./drill-end";
import { Conversation, Incoming, PhoneFrame } from "./phone";
import Shell from "./shell";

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
  /** Conversation on screen, and the one the scammer is using now (the parcel drill has two). */
  viewing: Thread;
  active: Thread;
  /** Conversation showing the typing dots. */
  typing: Thread | null;
  /** An automatic text (the sofa drill's security code) that the player hasn't opened yet. */
  unread: boolean;
  /** Waiting for the scammer: their answer is on its way or still being "typed". */
  waiting: boolean;
  /** Every button offered so far. */
  buttons: string[];
  repliesLeft: number;
  /** When the drill's time is up (Date.now() clock). */
  endsAt: number;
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
  active: "main",
  typing: null,
  unread: false,
  waiting: false,
  buttons: [],
  repliesLeft: 0,
  endsAt: 0,
  startedAt: 0,
  token: null,
  error: null,
  result: null,
  progress: null,
};

const CLIENT_TIMEOUT_MS = 32_000; // the server gives up at 25 s; this only catches a dead connection
const MIN_TYPING_MS = 900; // so a very quick answer still feels typed

const clock = () => Date.now();

type Answer = { ok: true; view: DrillView } | { ok: false; message: string; retry: boolean };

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
    return { ok: false, message: data.message + wait, retry: canRetry(data.error) };
  } catch {
    return { ok: false, message: OFFLINE, retry: true };
  }
}

export default function DrillPlayer({ drill, openDrills, drillCount, family }: {
  drill: PlayerDrill;
  /** The drills this player can open. */
  openDrills: { id: string; title: string }[];
  drillCount: number;
  family?: { relation: FamilySetup["relation"]; names: FamilySetup["callMe"][] }[];
}) {
  const [s, setS] = useState<PlayState>(FRESH);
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
  const finish = (result: DrillResult) => setS({ ...FRESH, step: "end", result, progress: recordPlay(result, drill.id) });

  async function start(setup?: FamilySetup) {
    const signal = begin();
    patch({ step: "starting", error: null });
    const a = await post({ op: "start", drill: drill.id, ...(setup && { setup }) }, signal);
    if (signal.aborted) return;
    if (!a.ok) return patch({ step: "before", error: { message: a.message, restart: false } });
    const now = clock();
    unseen.current = 0;
    setS({
      ...FRESH,
      step: "incoming",
      lines: a.view.messages.map((m) => ({ id: nextId.current++, who: "scammer", thread: m.from, text: m.text, ...(m.action && { action: m.action }) })),
      buttons: a.view.buttons,
      repliesLeft: drill.maxTurns,
      startedAt: now,
      endsAt: now + a.view.secondsLeft * 1000,
      token: a.view.state ?? null,
    });
    window.scrollTo({ top: 0 });
  }

  async function send(text: string) {
    if (s.waiting || !s.token) return;
    const signal = begin();
    const thread = s.active;
    const mine: Line = { id: nextId.current++, who: "you", thread, text };
    setS((old) => ({ ...old, lines: [...old.lines.filter((l) => !l.failed), mine], waiting: true, typing: null, error: null }));

    const sentAt = clock();
    const dots = setTimeout(() => !signal.aborted && patch({ typing: thread }), 500);
    const a = await post({ op: "reply", state: s.token, text }, signal);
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
    patch({ token: v.state ?? null, repliesLeft: drill.maxTurns - v.turn, endsAt: clock() + v.secondsLeft * 1000 });
    await deliver(v, signal, sentAt);
  }

  /** Show the scammer's messages one at a time, with typing dots before each, like a real phone. */
  async function deliver(v: DrillView, signal: AbortSignal, sentAt: number) {
    for (const [i, m] of v.messages.entries()) {
      // An automatic text just arrives: nobody is typing it, and the chat stays with the person you're talking to.
      const notice = m.from === "second" && !!drill.secondSender?.notice;
      patch({ typing: notice ? null : m.from });
      const wait = i === 0 ? MIN_TYPING_MS - (clock() - sentAt) : typingMs(m.text);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (signal.aborted) return;
      const line: Line = { id: nextId.current++, who: "scammer", thread: m.from, text: m.text, ...(m.action && { action: m.action }) };
      unseen.current--;
      setS((old) => ({ ...old, typing: null, ...(notice ? { unread: old.viewing !== "second" } : { active: m.from }), lines: [...old.lines, line], buttons: m.action && !old.buttons.includes(m.action) ? [...old.buttons, m.action] : old.buttons }));
    }
    // If the drill ended on this turn, the last message stays up until the player taps "See how you did".
    setS((old) => ({ ...old, waiting: false, typing: null, buttons: v.buttons, result: v.result ?? null }));
  }

  /** Pressing a risky button, or blocking / hanging up. Works while the scammer is still "typing", like a real phone. */
  async function end(body: { op: "press"; action: string } | { op: "leave" }) {
    if (!s.token) return;
    const signal = begin();
    patch({ waiting: true, typing: null, error: null });
    const a = await post({ ...body, state: s.token, unseen: unseen.current }, signal);
    if (signal.aborted) return;
    if (a.ok && a.view.result) return finish(a.view.result);
    patch({ waiting: false, error: a.ok ? null : { message: a.message, restart: !a.retry } });
  }

  function quit() {
    current.current?.abort();
    setS(FRESH);
  }

  if (s.step === "end" && s.result) {
    return (
      <Shell>
        <DrillEnd drill={drill} result={s.result} progress={s.progress} openDrills={openDrills} drillCount={drillCount} onAgain={quit} />
      </Shell>
    );
  }
  if (s.step === "before" || s.step === "starting") {
    return (
      <Shell>
        <BeforeYouStart drill={drill} family={family} starting={s.step === "starting"} error={s.error?.message} onStart={start} />
      </Shell>
    );
  }
  return (
    <main>
      <PhoneFrame>
        {s.step === "incoming" ? (
          <Incoming drill={drill} opening={s.lines[0]?.text ?? ""} busy={s.waiting} error={s.error?.message} onOpen={() => patch({ step: "talking", startedAt: clock(), error: null })} onDecline={() => end({ op: "leave" })} onQuit={quit} />
        ) : (
          <Conversation
            drill={drill}
            s={s}
            onSend={send}
            onPress={(action) => end({ op: "press", action })}
            onLeave={() => end({ op: "leave" })}
            onSwitch={(viewing) => patch({ viewing, ...(viewing === "second" && { unread: false }) })}
            onSeeResult={() => s.result && finish(s.result)}
            onQuit={quit}
          />
        )}
      </PhoneFrame>
    </main>
  );
}
