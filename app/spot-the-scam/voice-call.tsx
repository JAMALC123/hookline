"use client";
// The voice call: the same screen as the ringing phone, now "On a call with ...". The caller speaks, the microphone
// listens when it's the player's turn, and subtitles run along the bottom. Speech itself is in lib/spot/voice.ts.
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { listen, NUDGE_MS, spokenReply } from "@/lib/spot/voice";
import { overText } from "@/lib/spot/ui";
import { Avatar, CallTime, Composer, Conversation, PracticeStrip, RoundButton, TextNotice } from "./phone";

type Mic = "on" | "resting" | "blocked";

export default function VoiceCall(props: Omit<React.ComponentProps<typeof Conversation>, "banner"> & {
  /** Says something on the call, whichever screen the player is looking at. */
  onSay: (text: string) => void;
  /** The player has gone quiet: the caller asks if they are still there. */
  onNudge: () => void;
}) {
  const { drill, s, onSay, onLeave, onSwitch, onSeeResult, onQuit } = props;
  const [mic, setMic] = useState<Mic>("on");
  const [typing, setTyping] = useState(false);
  const [words, setWords] = useState("");

  const over = s.result !== null;
  const myTurn = !s.waiting && !over && !s.error && s.token !== null;
  const listening = myTurn && mic === "on" && !typing;

  // One nudge a turn: a new line on either side starts a new turn.
  const nudgedAt = useRef(-1);
  const nudge = useEffectEvent(() => {
    if (nudgedAt.current === s.lines.length) return;
    nudgedAt.current = s.lines.length;
    props.onNudge();
  });
  const said = useEffectEvent((text: string) => onSay(spokenReply(text)));
  useEffect(() => {
    if (!listening) return;
    const quiet = setTimeout(nudge, NUDGE_MS);
    const close = listen({
      onWords: (text) => {
        clearTimeout(quiet);
        setWords(text);
      },
      onDone: (text) => {
        setWords("");
        said(text);
      },
      onStop: (why) => setMic(why === "quiet" ? "resting" : "blocked"),
    });
    return () => {
      clearTimeout(quiet);
      close();
      setWords("");
    };
  }, [listening]);

  // Keep the newest words in view when the subtitles are longer than the space for them.
  const subtitles = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (subtitles.current) subtitles.current.scrollTop = subtitles.current.scrollHeight;
  }, [s.caption, words, s.lines.length, s.unread, s.viewing, typing]);

  const theirName = drill.sender.name;
  // The player has spoken and the answer is on its way. Say so, or the silence feels like a broken call.
  const mine = s.lines.findLast((l) => l.thread === "main");
  const answering = s.waiting && !s.caption && mine?.who === "you";
  const heard = words || (answering ? mine.text : "");
  const status = over ? "Call ended" : s.caption ? "Speaking" : answering ? "Heard you. Wait a few seconds" : s.waiting ? "" : listening ? "Listening. Say your reply" : s.error ? "" : typing || mic === "blocked" ? "Your turn" : "Your microphone is off";

  // Reading the text that arrived mid-call. The call carries on, so say so, and that the microphone may be open.
  if (s.viewing === "second") {
    return <Conversation {...props} banner={over ? "Call ended" : `Still on the call. ${words || s.caption || status}`} />;
  }

  const last = s.lines.findLast((l) => l.thread === "main" && l.who === "scammer");
  const failed = s.lines.find((l) => l.failed);
  const news = s.unread === "second" ? s.lines.findLast((l) => l.thread === "second") : undefined;
  const hasText = s.lines.some((l) => l.thread === "second");

  return (
    <div className="relative flex min-h-0 flex-1 flex-col spot-night text-white">
      <PracticeStrip onQuit={onQuit} repliesLeft={over ? null : s.repliesLeft} />
      {news && drill.secondSender && <TextNotice name={drill.secondSender.name} text={news.text} onOpen={() => onSwitch("second")} />}

      <div className="flex shrink-0 flex-col items-center px-6 pt-4 text-center">
        <CallHeading name={theirName} over={over} />
        {/* The words matter more than the picture: it goes when a text arrives or the screen is short. */}
        {!news && <div className={`mt-3 rounded-full [@media(max-height:700px)]:hidden ${s.caption ? "spot-ring" : ""}`}><Avatar name={theirName} big /></div>}
        <p className="mt-2 text-2xl font-bold leading-tight">{theirName}</p>
        <CallTime since={s.startedAt} stopped={over} />
        {hasText && !news && !over && (
          <button type="button" onClick={() => onSwitch("second")} className="min-h-11 underline outline-none focus-visible:ring-4 focus-visible:ring-white">Read the text again</button>
        )}
      </div>

      {/* Subtitles. Not announced to screen readers: the caller is already speaking out loud. */}
      <div ref={subtitles} tabIndex={0} aria-label="Subtitles" role="region" className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3 outline-none focus-visible:ring-4 focus-visible:ring-white focus-visible:ring-inset">
        <div className="mt-auto flex flex-col gap-2 text-center">
          {(s.caption || last) && <p data-testid="subtitle" className="rounded-2xl bg-black/55 px-4 py-2.5 leading-snug [overflow-wrap:anywhere]">{s.caption || last?.text}</p>}
          {heard && <p data-testid="heard" className="rounded-2xl bg-amber-200 px-4 py-2 text-black [overflow-wrap:anywhere]"><span className="font-semibold">You: </span>{heard}</p>}
        </div>
      </div>

      <div className="shrink-0 bg-indigo-950 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center">
        {over ? (
          <div role="status">
            <p className="mb-3 text-lg font-bold leading-snug">{overText(s.result!.reason, s.repliesLeft)}</p>
            <button type="button" className="btn-primary w-full" onClick={onSeeResult}>See how you did</button>
          </div>
        ) : (
          <>
            {s.error ? (
              <div role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-red-950">
                <p>{s.error.message}</p>
                {s.error.restart ? (
                  <button type="button" className="min-h-11 font-bold underline" onClick={onQuit}>Start again</button>
                ) : failed && (
                  <button type="button" className="min-h-11 font-bold underline" onClick={() => onSay(failed.text)}>Try again</button>
                )}
              </div>
            ) : (
              <p className={`mb-2 flex min-h-7 items-center justify-center gap-2 font-semibold ${answering ? "text-amber-200" : ""}`}>
                {status}
                {answering && <span aria-hidden="true" className="spot-dots flex items-center gap-1"><i /><i /><i /></span>}
              </p>
            )}
            {mic === "blocked" && <p className="mb-2">We can&apos;t hear you in this browser. Type what you&apos;d say instead.</p>}
            {(typing || mic === "blocked") && <div className="mb-3 text-left"><Composer channel="call" waiting={!myTurn} onSend={onSay} /></div>}
            <div className="flex items-start justify-around">
              {mic !== "blocked" && (
                <button type="button" onClick={() => setTyping(!typing)} className="min-h-14 w-24 rounded-xl border-2 border-indigo-300 px-2 font-semibold leading-tight outline-none focus-visible:ring-4 focus-visible:ring-white">
                  {typing ? "Talk" : "Type"}
                </button>
              )}
              <RoundButton label="Hang up" colour="bg-red-700" onClick={onLeave} down small />
              {mic !== "blocked" && !typing && (
                <button type="button" aria-pressed={mic === "on"} onClick={() => setMic(mic === "on" ? "resting" : "on")} className={`min-h-14 w-24 rounded-xl border-2 px-2 font-semibold leading-tight outline-none focus-visible:ring-4 focus-visible:ring-white ${mic === "on" ? "border-indigo-300" : "border-amber-300 bg-amber-300 text-indigo-950"}`}>
                  {mic === "on" ? "Mute" : "Tap to speak"}
                </button>
              )}
              {typing && <span aria-hidden="true" className="w-24" />}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function CallHeading({ name, over }: { name: string; over: boolean }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus(), []);
  return <h1 ref={h} tabIndex={-1} className="text-lg outline-none">{over ? "Call ended" : "On a call with"}<span className="sr-only"> {name}</span></h1>;
}

