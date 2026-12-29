"use client";
// Type your email, get a link. No password (plan step 4.1).
import { useEffect, useRef, useState } from "react";
import { ErrorBox } from "./error-box";
import { post } from "./post";
import { useTypedEarly } from "../typed-early";

export default function SignInForm() {
  const [email, setEmail] = useState("");
  const emailBox = useTypedEarly<HTMLInputElement>(setEmail);
  const [step, setStep] = useState<"form" | "sending" | "sent">("form");
  const [error, setError] = useState("");
  const sentHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step === "sent") sentHeading.current?.focus(); // so screen readers hear what changed
  }, [step]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStep("sending");
    const failed = await post("/api/sign-in", { email });
    if (failed) setError(failed.error);
    setStep(failed ? "form" : "sent");
  }

  if (step === "sent") {
    return (
      <div className="flex flex-col gap-5">
        <h1 ref={sentHeading} tabIndex={-1} className="text-3xl font-bold leading-tight outline-none">Now check your email</h1>
        <p>
          We&apos;ve sent a sign-in link to <strong className="break-words">{email.trim()}</strong>. Open it on this phone or computer.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>It can take a minute or two. Look in your junk folder too.</li>
          <li>The link works once, and runs out after an hour.</li>
          <li>We&apos;ll never ask you for a password or a payment to sign in.</li>
        </ul>
        <button type="button" className="btn-secondary w-full" onClick={() => setStep("form")}>
          Change the email or send it again
        </button>
      </div>
    );
  }

  return (
    <form method="dialog" onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-bold leading-tight">Sign in or create an account</h1>
        <p className="mt-2">Type your email and we&apos;ll send you a link. There&apos;s no password to remember.</p>
        <p className="mt-2 text-neutral-700">You don&apos;t need an account to try a check or play the free drill.</p>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="font-semibold">Your email address</label>
        <input
          ref={emailBox}
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-14 w-full rounded-2xl border-2 border-indigo-400 bg-indigo-50/60 px-4 outline-none focus:border-indigo-700 focus:bg-white focus:ring-4 focus:ring-indigo-200"
        />
      </div>
      <button type="submit" className="btn-go w-full" disabled={step === "sending"}>
        {step === "sending" ? "Sending…" : "Email me a link"}
      </button>
    </form>
  );
}
