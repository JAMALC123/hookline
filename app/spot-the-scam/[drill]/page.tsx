// One drill (plan step 3.4). The page is static; the drill itself runs in drill-player.tsx.
// Its own address means the phone's Back button returns to the menu instead of leaving Hookline.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { canPlayPaid } from "@/lib/spot/access";
import { playedFree } from "@/lib/spot/free-play";
import { allDrills, getDrill } from "@/lib/spot/scenario";
import DrillPlayer from "../drill-player";
import FreePlayUsed from "../free-play-used";
import Shell from "../shell";
import Unlock from "../unlock";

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

  const paid = await canPlayPaid();
  if (!drill.free && !paid) {
    return (
      <Shell>
        <div className="mx-auto max-w-2xl">
        <Unlock as="h1" title={drill.title}>
          <p className="mt-3">This drill comes with the paid plans.</p>
        </Unlock>
        <Link href="/spot-the-scam" className="btn-primary mt-6 w-full">See all drills</Link>
        </div>
      </Shell>
    );
  }

  const onePlay = drill.free && !paid;
  if (onePlay && playedFree((await cookies()).toString())) return <Shell><FreePlayUsed /></Shell>;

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
      openDrills={[...allDrills().values()].filter((d) => d.free || paid).map((d) => d.id)}
      onePlay={onePlay}
      drillCount={allDrills().size}
    />
  );
}
