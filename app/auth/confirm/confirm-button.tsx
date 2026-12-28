"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ErrorBox } from "@/app/account/error-box";
import { post } from "@/app/account/post";
import { waitingInvite } from "@/lib/family";

/** Errors a second tap can't fix: the person needs a new link. */
const NEEDS_NEW_LINK = ["link_dead", "other_browser", "bad_request"];

export default function ConfirmButton() {
  const params = useSearchParams();
  const tokenHash = params.get("token_hash");
  const code = params.get("code"); // Supabase's standard email, see docs/logins.md
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<{ error: string; code: string } | null>(null);

  async function signIn() {
    setBusy(true);
    setFailed(null);
    const res = await post("/api/sign-in/confirm", tokenHash ? { token_hash: tokenHash } : { code });
    // replace(), so the used link isn't left in the back button. Someone invited to a family goes back to their invitation.
    if (!res) return window.location.replace(waitingInvite() ? "/family/join" : "/account");
    setFailed(res);
    setBusy(false);
  }

  if ((!tokenHash && !code) || (failed && NEEDS_NEW_LINK.includes(failed.code))) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="text-3xl font-bold leading-tight">This link doesn&apos;t work any more</h1>
        <p role={failed ? "alert" : undefined}>{failed?.error ?? "Sign-in links work once and run out after an hour. Ask for a new one."}</p>
        <Link href="/account" className="btn-go w-full">Get a new link</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold leading-tight">One last tap</h1>
      <p>Press the button to sign in to Hookline on this device.</p>
      {failed && <ErrorBox>{failed.error}</ErrorBox>}
      <button type="button" className="btn-go w-full" onClick={signIn} disabled={busy}>
        {busy ? "Signing you in…" : "Sign in"}
      </button>
      <p className="text-neutral-700">Didn&apos;t ask to sign in? Close this page. Nothing will happen.</p>
    </div>
  );
}
