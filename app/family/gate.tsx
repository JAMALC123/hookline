// The frame for the hub's smaller pages: one card on the street, for people who are in a family.
import { redirect } from "next/navigation";
import { Suspense } from "react";
import type { Family } from "@/lib/family";
import { myFamily } from "@/lib/family-db";
import { currentUser } from "@/lib/session";
import Frame from "../account/frame";
import { BackToFamily } from "./shared";

export default function FamilyOnly({ children }: { children: (family: Family) => React.ReactNode }) {
  return (
    <Frame>
      <Suspense fallback={<p role="status">One moment…</p>}>
        <Inside>{children}</Inside>
      </Suspense>
    </Frame>
  );
}

async function Inside({ children }: { children: (family: Family) => React.ReactNode }) {
  // The hub says the right thing to everyone else: signed out, no plan, or not in a family yet.
  const family = (await currentUser()) && (await myFamily().catch(() => null));
  if (!family) redirect("/family");
  return (
    <div className="flex flex-col gap-6">
      <BackToFamily />
      {children(family)}
    </div>
  );
}
