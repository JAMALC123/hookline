// One check on the admin page: what was sent, what Hookline said, and what the person thought of it.
import { mayKeep, type AdminCheck } from "@/lib/admin";
import { LEVEL_COPY, SCAM_TYPE_LABEL } from "@/lib/check-ui";
import { cleanMessage } from "@/lib/clean-message";
import AddToTestSet from "./add-to-test-set";

const WHEN = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/London" });
const EDGE = { scam: "border-red-700", suspicious: "border-amber-500", no_red_flags: "border-green-700" };

export default function CheckCard({ check: c }: { check: AdminCheck }) {
  const v = c.verdict;
  const said = (right: boolean) => c.check_feedback.some((f) => f.was_right === right);
  return (
    <article className={`rounded-xl border-2 border-l-8 p-4 ${EDGE[v.verdict]}`}>
      <p className="font-bold">
        {LEVEL_COPY[v.verdict].headline}
        {SCAM_TYPE_LABEL[v.scam_type] && `: ${SCAM_TYPE_LABEL[v.scam_type]}`}
      </p>
      <p className="text-neutral-700">
        {WHEN.format(new Date(c.created_at))} · {c.kind}
        {c.channel && ` · ${c.channel.replace("_", " ")}`} · {v.confidence} confidence · {c.decided_by} model
      </p>
      {said(false) && <p className="font-bold text-red-800">👎 Marked wrong{said(true) && ", and also marked right"}</p>}
      {!said(false) && said(true) && <p className="font-bold text-green-800">👍 Marked right</p>}
      {c.sender && <p className="mt-2 [overflow-wrap:anywhere] [unicode-bidi:isolate]"><b>From:</b> {c.sender}</p>}
      <p className="mt-2 whitespace-pre-wrap rounded bg-neutral-100 p-3 font-mono [overflow-wrap:anywhere] [unicode-bidi:isolate]">{c.message_text}</p>
      {v.red_flags.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer font-semibold">Red flags ({v.red_flags.length})</summary>
          <ul className="mt-2 list-disc pl-6">
            {v.red_flags.map((f, i) => (
              <li key={i} className="[overflow-wrap:anywhere]">{f.flag}: <span className="font-mono">{f.evidence}</span></li>
            ))}
          </ul>
        </details>
      )}
      {mayKeep(c.check_permission) ? (
        <AddToTestSet id={c.id} cleaned={cleanMessage(c.message_text)} guess={v.scam_type} />
      ) : (
        <p className="mt-3 text-neutral-700">No permission to keep a copy.</p>
      )}
    </article>
  );
}
