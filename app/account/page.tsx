// Your account (plan step 4.1): the sign-in form, or who is signed in. Its session is kept fresh by proxy.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { currentUser } from "@/lib/session";
import Frame from "./frame";
import SavedProgress from "./saved-progress";
import SignInForm from "./sign-in-form";
import SignOutButton from "./sign-out-button";
import WaitingInvite from "./waiting-invite";

export const metadata: Metadata = { title: "Your account: Hookline" };

export default function AccountPage() {
  return (
    <Frame>
      <Suspense fallback={<p role="status">One moment…</p>}>
        <Account />
      </Suspense>
    </Frame>
  );
}

async function Account() {
  const user = await currentUser();
  if (!user) return <SignInForm />;
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold leading-tight">You&apos;re signed in</h1>
      <div className="rounded-2xl bg-indigo-50 p-4">
        <p className="text-neutral-700">Your email</p>
        <p className="break-words text-xl font-bold">{user.email}</p>
      </div>
      <p>Not your email? Sign out, then sign in with your own.</p>
      <SavedProgress />
      <WaitingInvite />
      <Link href="/" className="btn-go w-full">Check a message</Link>
      <Link href="/spot-the-scam" className="btn-secondary w-full">Play Spot the Scam</Link>
      <Link href="/family" className="btn-secondary w-full">Your family</Link>
      <SignOutButton />
    </div>
  );
}
