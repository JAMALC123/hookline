"use client";
// Under every verdict (plan step 4.6): "Was this right?", then "Can we save this message?".
// Each question closes once it's answered, so at the end one thank-you line is left.
// Each sends the check's id and yes or no, nothing else. Not answering keeps nothing.
import { useEffect, useRef, useState } from "react";
import { FEEDBACK_COPY, KEEP_COPY } from "@/lib/check-ui";

export default function WasThisRight({ id }: { id: string }) {
  const [right, setRight] = useState<boolean | null>(null);
  const [keep, setKeep] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");
  const thanks = useRef<HTMLParagraphElement>(null);

  // The button just pressed is gone, so move keyboard and screen-reader users to the line that replaced it.
  useEffect(() => {
    if (right !== null) thanks.current?.focus({ preventScroll: true });
  }, [right, keep]);

  async function send(ask: "right" | "keep", value: boolean) {
    setBusy(true);
    setFailed("");
    let ok = false;
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, [ask]: value }), cache: "no-store" });
      ok = res.ok;
    } catch {
      // Offline: same message as any other failure.
    }
    if (ok) (ask === "right" ? setRight : setKeep)(value);
    else setFailed((ask === "right" ? FEEDBACK_COPY : KEEP_COPY).failed);
    setBusy(false);
  }

  const button = (ask: "right" | "keep", value: boolean, label: string, icon = "") => (
    <button type="button" className="btn-secondary flex-1 gap-2" disabled={busy} onClick={() => void send(ask, value)}>
      {icon && <span aria-hidden="true">{icon}</span>} {label}
    </button>
  );
  const problem = failed && <p role="alert" className="mt-3">{failed}</p>;
  const box = "rounded-xl border-2 border-neutral-300 p-4";

  if (right === null) {
    return (
      <section aria-labelledby="right-heading" className={box}>
        <h2 id="right-heading" className="text-xl font-bold">{FEEDBACK_COPY.question}</h2>
        <div className="mt-3 flex gap-3">
          {button("right", true, "Yes", "👍")}
          {button("right", false, "No", "👎")}
        </div>
        {problem}
      </section>
    );
  }

  const line = keep === null ? (right ? FEEDBACK_COPY.right : FEEDBACK_COPY.wrong) : keep ? KEEP_COPY.yes : KEEP_COPY.no;
  return (
    <div className="flex flex-col gap-3">
      <p ref={thanks} tabIndex={-1} className="outline-none">
        {line}
        {keep && (
          <>
            {" "}
            <button type="button" className="text-neutral-700 underline underline-offset-4" disabled={busy} onClick={() => void send("keep", false)}>{KEEP_COPY.undo}</button>
          </>
        )}
      </p>
      {keep === null ? (
        <section aria-labelledby="keep-heading" className={box}>
          <h2 id="keep-heading" className="text-xl font-bold">{KEEP_COPY.question}</h2>
          <p className="mt-2">{KEEP_COPY.detail}</p>
          <div className="mt-3 flex gap-3">
            {button("keep", true, "Yes, you can")}
            {button("keep", false, "No thanks")}
          </div>
          {problem}
        </section>
      ) : (
        problem
      )}
    </div>
  );
}
