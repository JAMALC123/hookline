"use client";
// "Add to test set": opens a cleaned copy to read through, then saves it. The server cleans it again.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SCAM_TYPE_LABEL } from "@/lib/check-ui";
import { postTestSet } from "./post";

const TYPES = Object.keys(SCAM_TYPE_LABEL).filter((t) => t !== "none");

export default function AddToTestSet({ id, cleaned, guess }: { id: string; cleaned: string; guess: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"closed" | "open" | "saving" | "failed" | "added">("closed");
  const [text, setText] = useState(cleaned);
  const [label, setLabel] = useState("");
  const [type, setType] = useState(guess === "none" ? "other" : guess);

  if (step === "added") return <p role="status" className="mt-3 font-semibold">Added to the test set.</p>;
  if (step === "closed") return <button type="button" className="btn-secondary mt-3" onClick={() => setStep("open")}>Add to test set</button>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setStep("saving");
    const ok = await postTestSet({ op: "add", check_id: id, text, label, scam_type: label === "genuine" ? "none" : type });
    setStep(ok ? "added" : "failed");
    if (ok) router.refresh();
  }

  const field = "rounded-lg border-2 border-neutral-500 bg-white p-2";
  return (
    <form method="dialog" onSubmit={save} className="mt-3 flex flex-col gap-3 rounded-lg bg-blue-50 p-3">
      <label className="font-semibold">
        This copy is kept for good. Take out any names, addresses or personal details still in it.
        <textarea className={`${field} mt-2 w-full font-mono font-normal`} rows={6} value={text} onChange={(e) => setText(e.target.value)} required maxLength={10_000} spellCheck={false} />
      </label>
      <label className="font-semibold">
        It was really{" "}
        <select className={field} value={label} onChange={(e) => setLabel(e.target.value)} required>
          <option value="">choose…</option>
          <option value="scam">a scam</option>
          <option value="genuine">genuine</option>
        </select>
      </label>
      {label === "scam" && (
        <label className="font-semibold">
          Type{" "}
          <select className={field} value={type} onChange={(e) => setType(e.target.value)}>
            {TYPES.map((t) => <option key={t} value={t}>{SCAM_TYPE_LABEL[t] || "Other"}</option>)}
          </select>
        </label>
      )}
      {step === "failed" && <p role="alert" className="font-semibold text-red-800">That didn&apos;t save. Please try again.</p>}
      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={step === "saving"}>Save the copy</button>
        <button type="button" className="btn-secondary" onClick={() => setStep("closed")}>Cancel</button>
      </div>
    </form>
  );
}
