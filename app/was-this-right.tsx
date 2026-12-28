"use client";
// Under every verdict (plan step 4.6): "Was this right?", then "Can we save this message?".
// Each sends the check's id and yes or no, nothing else. Not answering keeps nothing.
import { useState } from "react";
import { FEEDBACK_COPY, KEEP_COPY } from "@/lib/check-ui";

export default function WasThisRight({ id }: { id: string }) {
  const [voted, setVoted] = useState(false);
  return (
    <section className="rounded-xl border-2 border-neutral-300 p-4">
      <YesNo id={id} ask="right" question={FEEDBACK_COPY.question} yes={["👍", "Yes", FEEDBACK_COPY.right]} no={["👎", "No", FEEDBACK_COPY.wrong]} failed={FEEDBACK_COPY.failed} onSaved={() => setVoted(true)} />
      {voted && (
        <div className="mt-5 border-t-2 border-neutral-200 pt-5">
          <YesNo id={id} ask="keep" question={KEEP_COPY.question} detail={KEEP_COPY.detail} yes={["", "Yes, you can", KEEP_COPY.yes]} no={["", "No thanks", KEEP_COPY.no]} failed={KEEP_COPY.failed} />
        </div>
      )}
    </section>
  );
}

/** [icon, button words, what we say once it's saved] */
type Choice = readonly [string, string, string];

function YesNo({ id, ask, question, detail, yes, no, failed, onSaved }: { id: string; ask: "right" | "keep"; question: string; detail?: string; yes: Choice; no: Choice; failed: string; onSaved?: () => void }) {
  const [answer, setAnswer] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function send(value: boolean) {
    if (busy || answer === value) return;
    setBusy(true);
    setNote("");
    let ok = false;
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, [ask]: value }), cache: "no-store" });
      ok = res.ok;
    } catch {
      // Offline: same message as any other failure.
    }
    if (ok) {
      setAnswer(value);
      onSaved?.();
    }
    setNote(ok ? (value ? yes : no)[2] : failed);
    setBusy(false);
  }

  return (
    <div role="group" aria-labelledby={`${ask}-heading`}>
      <h2 id={`${ask}-heading`} className="text-xl font-bold">{question}</h2>
      {detail && <p className="mt-2">{detail}</p>}
      <div className="mt-3 flex gap-3">
        {([[true, yes], [false, no]] as const).map(([value, [icon, label]]) => (
          <button key={label} type="button" className={`btn-secondary flex-1 gap-2 ${answer === value ? "bg-blue-100 ring-2 ring-blue-800" : ""}`} aria-pressed={answer === value} disabled={busy} onClick={() => void send(value)}>
            {icon && <span aria-hidden="true">{icon}</span>} {label}
          </button>
        ))}
      </div>
      <p role="status" className={note ? "mt-3" : ""}>{note}</p>
    </div>
  );
}
