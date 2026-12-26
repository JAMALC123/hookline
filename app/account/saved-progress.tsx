"use client";
// Your Spot the Scam progress on the account page. Opening the page also joins this device's progress with the account's.
import { useEffect, useState } from "react";
import { currentDays, syncProgress, type Progress } from "@/lib/spot/progress";
import { EMOJI } from "@/lib/spot/ui";

const DRILLS = Object.keys(EMOJI).length;

export default function SavedProgress() {
  const [got, setGot] = useState<{ progress: Progress | null; inAccount: boolean } | null>(null);
  useEffect(() => {
    let here = true;
    void syncProgress().then((r) => here && setGot(r));
    return () => {
      here = false;
    };
  }, []);

  if (!got?.progress) return null;
  const days = currentDays(got.progress);
  return (
    <div className="rounded-xl border-2 border-neutral-300 p-4">
      <p className="text-neutral-700">Spot the Scam</p>
      <p className="text-xl font-bold">
        {got.progress.beaten.length} of {DRILLS} drills beaten
      </p>
      {days > 0 && <p>{days === 1 ? "Day 1 of your streak" : `${days} days in a row`}</p>}
      <p className="mt-1 text-neutral-700">{got.inAccount ? "Saved to your account." : "Only saved on this device for now."}</p>
    </div>
  );
}
