"use client";
// The page before a drill: sets the scene in a line and starts. The game decides everything; there is nothing to choose.
import { useEffect, useRef } from "react";
import { CHANNEL_LABEL, EMOJI } from "@/lib/spot/ui";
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
      <div>
        <p aria-hidden="true" className="mb-5 text-7xl leading-none">{EMOJI[drill.id]}</p>
        <p className="font-semibold text-neutral-700">Spot the Scam · {CHANNEL_LABEL[drill.channel]}</p>
        <h1 className="text-3xl font-bold leading-tight">{drill.title}</h1>
        {drill.intro && <p className="mt-3 rounded-xl bg-blue-50 p-4 font-semibold">{drill.intro}</p>}
      </div>

      {error && (
        <div ref={errorBox} tabIndex={-1} role="alert" className="rounded-xl border-2 border-red-800 bg-red-50 p-4 text-red-950 outline-none">
          {error}
        </div>
      )}

      <div>
        <p className="text-xl font-bold">{call ? "Answer the way you really would." : "Reply the way you really would."}</p>
        <p className="mt-2">AI plays the other person, so it feels like the real thing. Never type real card numbers, passwords or codes.</p>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={starting}>
        {starting ? "Getting your phone ready…" : "Start"}
      </button>
      <p className="-mt-3 text-center text-neutral-700">About {drill.maxMinutes} minutes</p>
    </form>
  );
}
