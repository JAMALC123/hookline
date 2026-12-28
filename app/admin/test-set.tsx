"use client";
// Copies waiting to go into tests/messages.csv: copy them as rows, then remove them here.
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { TestRow } from "@/lib/clean-message";
import { postTestSet } from "./post";

export default function TestSet({ rows, csv }: { rows: TestRow[]; csv: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(csv);
      setNote("Copied. Paste the rows at the end of tests/messages.csv, then run npm run check:testset.");
    } catch {
      setNote("Copying didn't work in this browser.");
    }
  }
  async function remove(id: string) {
    setNote((await postTestSet({ op: "remove", id })) ? "Removed." : "That didn't work. Please try again.");
    router.refresh();
  }

  return (
    <section aria-labelledby="test-set">
      <h2 id="test-set" className="text-2xl font-bold">Waiting for the test set ({rows.length})</h2>
      <p role="status">{note}</p>
      {rows.length === 0 ? (
        <p className="mt-3">Nothing waiting. Use &quot;Add to test set&quot; on a check above.</p>
      ) : (
        <>
          <button type="button" className="btn-primary mt-3" onClick={copy}>Copy as CSV rows</button>
          <ul className="mt-4 flex flex-col gap-3">
            {rows.map((r) => (
              <li key={r.id} className="rounded-xl border-2 border-neutral-300 p-3">
                <p className="font-bold">{r.label === "genuine" ? "Genuine" : `Scam: ${r.scam_type}`}</p>
                <p className="whitespace-pre-wrap font-mono [overflow-wrap:anywhere] [unicode-bidi:isolate]">{r.text}</p>
                <button type="button" className="mt-2 font-semibold text-blue-900 underline underline-offset-4" onClick={() => void remove(r.id)}>Remove</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
