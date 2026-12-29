"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cleanName, INVITE_DAYS, inviteLink, inviteMessage } from "@/lib/family";
import { ErrorBox } from "../../account/error-box";
import { useAct } from "../act";
import NameField from "../name-field";

const noChange = () => () => {};

export default function InviteForm({ me, places }: { me: string; places: number }) {
  const [name, setName] = useState("");
  const [sent, setSent] = useState<{ to: string; message: string } | null>(null);
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const { act, busy, error } = useAct();
  const canShare = useSyncExternalStore(noChange, () => typeof navigator.share === "function", () => false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (sent) heading.current?.focus();
  }, [sent]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await act({ op: "invite", name });
    const to = cleanName(name);
    if (res?.token && to) setSent({ to, message: inviteMessage(to, me, inviteLink(window.location.origin, res.token)) });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(sent!.message);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  if (sent) {
    return (
      <>
        <div>
          <h1 ref={heading} tabIndex={-1} className="outline-none">Now send it to {sent.to}</h1>
          <p className="mt-3 text-lg"><strong>Ring {sent.to} first</strong> and say it&apos;s on its way. A link out of the blue is just what we teach people not to tap.</p>
        </div>
        <p className="select-all whitespace-pre-wrap rounded-3xl rounded-br-md bg-indigo-100 p-5 text-lg [overflow-wrap:anywhere]">{sent.message}</p>
        <div className="flex flex-col gap-3">
          {canShare && <button type="button" className="btn-go w-full" onClick={() => void navigator.share({ text: sent.message }).catch(() => {})}>Send it</button>}
          <button type="button" className={`${canShare ? "btn-secondary" : "btn-go"} w-full`} onClick={copy}>{copied === "yes" ? "Copied. Now paste it in a message" : "Copy the message"}</button>
          <p role="status" className={copied === "no" ? "font-semibold" : "sr-only"}>{copied === "yes" ? "Copied" : copied === "no" ? "Copying didn't work. Press and hold the message above, then choose Copy." : ""}</p>
        </div>
        <p>This is the only time we show this link. It works once, for {INVITE_DAYS} days. Whoever opens it can join, so send it only to {sent.to}.</p>
        <Link href="/family" className="btn-secondary w-full">Done</Link>
      </>
    );
  }

  if (places < 1) {
    return (
      <>
        <h1>Your house is full</h1>
        <p className="text-lg">All 6 places are taken. To make room, cancel an invitation or remove someone.</p>
        <Link href="/family/settings" className="btn-go w-full">See who&apos;s here</Link>
      </>
    );
  }
  return (
    <form method="dialog" onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <h1>Who would you like to invite?</h1>
        <p className="mt-3 text-lg">You&apos;ll get a link to send them. They join for themselves, and you can&apos;t see anything until they do.</p>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <NameField id="their-name" label="What do you call them?" hint="Their first name, or Mum, Dad or Nan. Adults only for now." value={name} onChange={setName} />
      <button type="submit" className="btn-go w-full" disabled={busy}>{busy ? "Making their invitation…" : "Make their invitation"}</button>
    </form>
  );
}
