"use client";
import { useState } from "react";
import { forgetInvite } from "@/lib/family";
import { forgetProgress } from "@/lib/spot/progress";
import { ErrorBox } from "./error-box";
import { post } from "./post";

export default function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setBusy(true);
    const failed = await post("/api/sign-out");
    // A full page load, so nothing about this person stays in the browser's memory.
    if (!failed) {
      forgetProgress();
      forgetInvite();
      return window.location.replace("/account");
    }
    setError(failed.error);
    setBusy(false);
  }

  return (
    <>
      {error && <ErrorBox>{error}</ErrorBox>}
      <button type="button" className="btn-secondary w-full" onClick={signOut} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </>
  );
}
