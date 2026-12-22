// One drill (plan step 3.4). The page is static; the drill itself runs in drill-player.tsx.
// Its own address means the phone's Back button returns to the menu instead of leaving Hookline.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { canPlayPaid } from "@/lib/spot/access";
import { allDrills, familyNames, FAMILY_RELATIONS, getDrill } from "@/lib/spot/scenario";
import DrillPlayer from "../drill-player";
import Shell from "../shell";

export function generateStaticParams() {
  return [...allDrills().keys()].map((drill) => ({ drill }));
}

export async function generateMetadata({ params }: PageProps<"/spot-the-scam/[drill]">): Promise<Metadata> {
  const drill = getDrill((await params).drill);
  return { title: drill ? `${drill.title}: Spot the Scam` : "Spot the Scam" };
}

export default function DrillPage({ params }: PageProps<"/spot-the-scam/[drill]">) {
  // The fallback shows for a moment when moving here from the menu, so the tap always feels instant.
  return (
    <Suspense fallback={<Shell><p role="status">Loading the drill…</p></Shell>}>
      <DrillContent params={params} />
    </Suspense>
  );
}

async function DrillContent({ params }: Pick<PageProps<"/spot-the-scam/[drill]">, "params">) {
  const drill = getDrill((await params).drill);
  if (!drill) notFound();

  if (!drill.free && !canPlayPaid()) {
    return (
      <Shell>
        <h1 className="text-3xl font-bold leading-tight">{drill.title}</h1>
        <p className="mt-3">This drill comes with the paid plans, which launch on 1 March. You can play two drills free now.</p>
        <Link href="/spot-the-scam" className="btn-primary mt-6 w-full">See the free drills</Link>
      </Shell>
    );
  }

  // Only what the screen needs. The playbook, red flags and debrief stay on the server until the drill ends.
  return (
    <DrillPlayer
      drill={{
        id: drill.id,
        title: drill.title,
        channel: drill.channel,
        maxTurns: drill.maxTurns,
        maxMinutes: drill.maxMinutes,
        sender: drill.sender,
        ...(drill.secondSender && { secondSender: drill.secondSender }),
        ...(drill.intro && { intro: drill.intro }),
      }}
      openDrills={[...allDrills().values()].filter((d) => d.free || canPlayPaid()).map((d) => ({ id: d.id, title: d.title }))}
      drillCount={allDrills().size}
      {...(drill.playerSetup === "family" && { family: FAMILY_RELATIONS.map((relation) => ({ relation, names: familyNames(relation) })) })}
    />
  );
}
