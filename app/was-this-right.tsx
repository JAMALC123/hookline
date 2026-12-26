"use client";
// "Was this right?" under every verdict (plan step 4.6). Sends the check's id and yes or no, nothing else.
import { useState } from "react";
import { FEEDBACK_COPY } from "@/lib/check-ui";

export default function WasThisRight({ id }: { id: string }) {
  const [vote, setVote] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function send(right: boolean) {
    if (busy || vote === right) return;
    setBusy(true);
    setNote("");
    let ok = false;
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, right }), cache: "no-store" });
      ok = res.ok;
    } catch {
      // Offline: same message as any other failure.
    }
    if (ok) setVote(right);
    setNote(!ok ? FEEDBACK_COPY.failed : right ? FEEDBACK_COPY.right : FEEDBACK_COPY.wrong);
    setBusy(false);
  }

  const button = (right: boolean, label: string, icon: string) => (
    <button type="button" className={`btn-secondary flex-1 gap-2 ${vote === right ? "bg-blue-100 ring-2 ring-blue-800" : ""}`} aria-pressed={vote === right} disabled={busy} onClick={() => void send(right)}>
      <span aria-hidden="true">{icon}</span> {label}
    </button>
  );

  return (
    <section aria-labelledby="right-heading" className="rounded-xl border-2 border-neutral-300 p-4">
      <h2 id="right-heading" className="text-xl font-bold">{FEEDBACK_COPY.question}</h2>
      <div className="mt-3 flex gap-3">
        {button(true, "Yes", "👍")}
        {button(false, "No", "👎")}
      </div>
      <p role="status" className={note ? "mt-3" : ""}>{note}</p>
    </section>
  );
}
