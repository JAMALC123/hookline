// Names, curtains, people and leaving (plan step 4.7).
import type { Metadata } from "next";
import FamilyOnly from "../gate";
import Settings from "./settings";

export const metadata: Metadata = { title: "Family settings: Hookline" };

export default function SettingsPage() {
  return <FamilyOnly>{(f) => <Settings family={f} />}</FamilyOnly>;
}
