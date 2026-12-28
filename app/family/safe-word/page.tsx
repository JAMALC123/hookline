// The guided safe word (plan step 4.7). One thing per screen. We never ask for the word: there's nowhere to type it.
// Advice checked 28 Dec 2026 against Age UK and Starling Bank: docs/family.md, "Safe word".
import type { Metadata } from "next";
import FamilyOnly from "../gate";
import Steps from "./steps";

export const metadata: Metadata = { title: "Your safe word: Hookline" };

export default function SafeWordPage() {
  return (
    <FamilyOnly>
      {(f) => <Steps knows={f.people.find((p) => p.me)!.knows_word} someoneKnows={f.people.some((p) => p.knows_word)} alone={f.people.length < 2} other={f.people.find((p) => !p.me)?.name ?? "Mum"} me={f.people.find((p) => p.me)!.name} />}
    </FamilyOnly>
  );
}
