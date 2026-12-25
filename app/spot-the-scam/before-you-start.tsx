"use client";
// The page before a drill: says what is coming, sets the scene in a line and starts. The game decides everything; there is nothing to choose.
import { useEffect, useRef } from "react";
import { EMOJI } from "@/lib/spot/ui";
import type { PlayerDrill } from "./drill-player";

export default function BeforeYouStart({ drill, starting, error, onStart }: {
  drill: PlayerDrill;
  starting: boolean;
  error?: string;
  onStart: () => void;
}) {
  const errorBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorBox.current?.focus();
  }, [error]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!starting) onStart();
  }

  const call = drill.channel === "call";
  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <div className="spot-hero">
        <div className="flex items-center gap-4">
          <p aria-hidden="true" className="spot-pop shrink-0 text-6xl leading-none">{EMOJI[drill.id]}</p>
          <h1 className="text-2xl font-bold leading-tight">{drill.title}</h1>
        </div>
        <p className="mt-3 text-xl font-semibold text-amber-200">{call ? "Take a call from an AI scammer." : "Chat with an AI scammer."} Don&apos;t get caught.</p>
        <p className="mt-1">It uses the tricks real scammers use, and it answers whatever you {call ? "say" : "type"}. See if you can beat it.</p>
      </div>

      {error && (
        <div ref={errorBox} tabIndex={-1} role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950 outline-none">
          {error}
        </div>
      )}

      {drill.intro && <p className="rounded-2xl bg-white p-4 text-lg font-semibold shadow-sm">{drill.intro}</p>}

      <button type="submit" className="btn-play w-full" disabled={starting}>
        {starting ? "Getting your phone ready…" : "Start"}
      </button>
      <p className="-mt-2 text-center">{call ? "Answer" : "Reply"} the way you really would. Never type real card numbers, passwords or codes.</p>
    </form>
  );
}
