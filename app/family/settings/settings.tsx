"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Family } from "@/lib/family";
import { ErrorBox } from "../../account/error-box";
import { useAct } from "../act";
import NameField from "../name-field";

/** Something that can't be undone: a second screen's worth of words before it happens. */
type Ask = { title: string; text: string; yes: string; body: Record<string, unknown>; away?: boolean };

/** Here and not inline: an inline one runs again on every redraw, and would pull the focus back off the buttons. */
const focusOnce = (el: HTMLElement | null) => el?.focus();

export default function Settings({ family }: { family: Family }) {
  const router = useRouter();
  const me = family.people.find((p) => p.me)!;
  const others = family.people.filter((p) => !p.me);
  const [name, setName] = useState(me.name);
  const [saved, setSaved] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  const { act, busy, error, setError } = useAct();

  async function change(body: Record<string, unknown>, done: string) {
    setSaved("");
    if (!(await act(body))) return;
    setSaved(done);
    router.refresh();
  }
  const open = (a: Ask) => {
    setSaved("");
    setError("");
    setAsk(a);
  };

  if (ask) {
    return (
      <div className="flex flex-col gap-5">
        <h1 tabIndex={-1} ref={focusOnce} className="outline-none">{ask.title}</h1>
        <p className="text-lg">{ask.text}</p>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button type="button" className="btn-primary w-full" disabled={busy} onClick={async () => {
          if (!(await act(ask.body, ask.away))) return;
          if (ask.away) return window.location.replace("/family");
          setAsk(null);
          setSaved("Done.");
          router.refresh();
        }}>{ask.yes}</button>
        <button type="button" className="btn-secondary w-full" disabled={busy} onClick={() => setAsk(null)}>No, go back</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-9">
      <div role="status">
        <h1>Family settings</h1>
        {saved && <p className="mt-5 rounded-xl border-2 border-green-800 bg-green-50 p-4 font-semibold text-green-950">{saved}</p>}
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}

      <form method="dialog" noValidate className="flex flex-col gap-3" onSubmit={(e) => {
        e.preventDefault();
        void change({ op: "me", name }, "Your name is saved.");
      }}>
        <NameField id="my-new-name" label="What your family calls you" value={name} onChange={setName} />
        <button type="submit" className="btn-secondary" disabled={busy}>Save my name</button>
      </form>

      <section aria-labelledby="curtains">
        <h2 id="curtains" className="text-xl font-bold">{me.sharing ? "Your family sees your practice" : "Your practice is private"}</h2>
        <p className="mt-2">{me.sharing
          ? "They see how many drills you've beaten and the day you last practised. Keep it private, and your window shows closed curtains instead."
          : "Your family sees closed curtains in your window, and nothing about your practice."}</p>
        <button type="button" className="btn-secondary mt-4 w-full" disabled={busy} onClick={() => change({ op: "me", sharing: !me.sharing }, me.sharing ? "Your practice is private now." : "Your family can see your practice now.")}>
          {me.sharing ? "Keep my practice private" : "Share my practice"}
        </button>
      </section>

      {family.mine && (others.length > 0 || family.invites.length > 0) && (
        <section aria-labelledby="others">
          <h2 id="others" className="text-xl font-bold">People in your house</h2>
          <ul className="mt-2 divide-y-2 divide-indigo-100">
            {others.map((p) => (
              <Row key={p.id} name={p.name} button="Remove" label={`Remove ${p.name}`} onClick={() => open({
                title: `Remove ${p.name}?`,
                text: `${p.name} keeps their account and their drills, but leaves your family and your plan.${p.knows_word ? " They know your safe word, so choose a new one afterwards." : ""}`,
                yes: `Yes, remove ${p.name}`,
                body: { op: "remove", id: p.id },
              })} />
            ))}
            {family.invites.map((i) => (
              <Row key={i.id} name={i.name} note="Invited" button="Cancel" label={`Cancel the invitation for ${i.name}`} onClick={() => open({
                title: `Cancel ${i.name}'s invitation?`,
                text: "The link stops working. You can invite them again at any time.",
                yes: "Yes, cancel it",
                body: { op: "cancel", id: i.id },
              })} />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="leave">
        <h2 id="leave" className="text-xl font-bold">{family.mine ? "Close the family" : "Leave this family"}</h2>
        <p className="mt-2">{family.mine ? "Everyone leaves the house, and their paid drills, full Scam Radar and unlimited checks end. This doesn't cancel your plan." : "You keep your account and your drills. Paid drills, the full Scam Radar and unlimited checks end for you."}</p>
        <button type="button" className="btn-secondary mt-4 w-full" onClick={() => open(family.mine
          ? { title: "Close your family?", text: "Everyone leaves, and open invitations stop working. To start again, you'd invite everyone again.", yes: "Yes, close the family", body: { op: "close" }, away: true }
          : { title: "Leave this family?", text: "To come back, you'd need a new invitation. The others will see that you've gone.", yes: "Yes, leave", body: { op: "leave" }, away: true })}>
          {family.mine ? "Close the family" : "Leave this family"}
        </button>
      </section>
    </div>
  );
}

function Row({ name, note, button, label, onClick }: { name: string; note?: string; button: string; label: string; onClick: () => void }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <span className="min-w-0 text-lg font-semibold [overflow-wrap:anywhere]">{name}{note && <span className="block font-normal">{note}</span>}</span>
      <button type="button" className="btn-secondary shrink-0" aria-label={label} onClick={onClick}>{button}</button>
    </li>
  );
}
