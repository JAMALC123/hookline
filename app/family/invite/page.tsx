// Invite someone (plan step 4.7): their name, then a link the payer sends themselves. We never message anyone.
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MAX_PEOPLE } from "@/lib/family";
import FamilyOnly from "../gate";
import InviteForm from "./invite-form";

export const metadata: Metadata = { title: "Invite someone: Hookline" };

export default function InvitePage() {
  return (
    <FamilyOnly>
      {(f) => {
        if (!f.mine || !f.active) redirect("/family");
        return <InviteForm me={f.people.find((p) => p.me)!.name} places={MAX_PEOPLE - f.people.length - f.invites.length} />;
      }}
    </FamilyOnly>
  );
}
