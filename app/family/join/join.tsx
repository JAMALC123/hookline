"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { forgetInvite, keepInvite, TOKEN_RE, waitingInvite } from "@/lib/family";
import { ErrorBox } from "../../account/error-box";
import { send, useAct } from "../act";
import NameField from "../name-field";

type State = { at: "opening" } | { at: "dead"; why: string; again?: boolean } | { at: "open"; token: string; from: string };

const NO_LINK = "To join a family, open the link you were sent. If it's in a message on another device, open it there.";

export default function Join({ signedInAs, children }: { signedInAs: string | null; children: React.ReactNode }) {
  const [state, setState] = useState<State>({ at: "opening" });
  const [name, setName] = useState("");
  const { act, busy, error } = useAct();

  useEffect(() => {
    let here = true;
    const open = async () => {
      const given = window.location.hash.slice(1);
      // Out of the address bar and the history, so it isn't in a screenshot or on a shared computer.
      if (given) window.history.replaceState(null, "", "/family/join");
      const token = TOKEN_RE.test(given) ? given : waitingInvite();
      if (!token) return setState({ at: "dead", why: NO_LINK });
      keepInvite(token);
      const res = await send({ op: "look", token });
      if (!here) return;
      if (res.ok) {
        setState({ at: "open", token, from: res.from! });
        setName(res.name!);
      } else {
        if (res.error === "gone") forgetInvite();
        setState({ at: "dead", why: res.message, again: res.error !== "gone" });
      }
    };
    void open();
    window.addEventListener("hashchange", open); // a second invitation opened in the same tab
    return () => {
      here = false;
      window.removeEventListener("hashchange", open);
    };
  }, []);

  if (state.at === "opening") return <p role="status">Opening your invitation…</p>;
  if (state.at === "dead") {
    return (
      <div className="flex flex-col gap-5">
        <h1>{state.again ? "We couldn't open your invitation" : "This invitation isn't open"}</h1>
        <p role="alert" className="text-lg">{state.why}</p>
        {state.again && <button type="button" className="btn-go w-full" onClick={() => window.location.reload()}>Try again</button>}
        <Link href="/family" className="btn-secondary w-full">Go to your family</Link>
      </div>
    );
  }

  const { token, from } = state;
  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!(await act({ op: "join", token, name }, true))) return;
    forgetInvite();
    window.location.replace("/family");
  }

  return (
    <form method="dialog" onSubmit={join} noValidate className="flex flex-col gap-6">
      <div>
        <h1>{from} has invited you to their family</h1>
        <p className="mt-3 text-lg">On Hookline, you&apos;ll practise spotting scams together and agree a safe word. It costs you nothing.</p>
        <p className="mt-3 rounded-2xl bg-amber-100 p-4 text-lg font-semibold text-black">Weren&apos;t expecting this? Ring {from} first, on the number you already have.</p>
      </div>
      {children}
      <p>You can keep your practice private, or leave, at any time.</p>
      {error && <ErrorBox>{error}</ErrorBox>}
      {signedInAs ? (
        <>
          <NameField id="join-name" label="What should your family call you?" value={name} onChange={setName} />
          <button type="submit" className="btn-go w-full" disabled={busy}>{busy ? "Opening the door…" : `Join ${from}'s family`}</button>
          <p className="-mt-2 text-neutral-700 [overflow-wrap:anywhere]">For adults. You&apos;re signed in as {signedInAs}.</p>
        </>
      ) : (
        <>
          <Link href="/account" className="btn-go w-full">Next: sign in with your email</Link>
          <p className="-mt-2 text-neutral-700">For adults. There&apos;s no password. We&apos;ll email you a link, and it brings you back here.</p>
        </>
      )}
    </form>
  );
}
