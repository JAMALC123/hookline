"use client";
// Someone who opened a family invitation and then signed in, but didn't finish.
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { waitingInvite } from "@/lib/family";

const noChange = () => () => {};

export default function WaitingInvite() {
  const waiting = useSyncExternalStore(noChange, () => waitingInvite() !== null, () => false);
  if (!waiting) return null;
  return (
    <div className="rounded-2xl bg-indigo-50 p-4">
      <p className="text-xl font-bold">You have a family invitation</p>
      <Link href="/family/join" className="btn-primary mt-3 w-full">Open my invitation</Link>
    </div>
  );
}
