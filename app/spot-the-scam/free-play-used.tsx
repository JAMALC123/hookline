// The free drill's page once it has been finished (lib/spot/free-play.ts).
import Link from "next/link";
import Unlock from "./unlock";

export default function FreePlayUsed() {
  return (
    <div className="mx-auto max-w-2xl">
      <Unlock as="h1" title="You've finished your free drill">
        <p className="mt-3">There are nine more, from fake bank calls to online romance.</p>
      </Unlock>
      <div className="mt-6 flex flex-col gap-3">
        <Link href="/spot-the-scam" className="btn-primary w-full">See all drills</Link>
        <Link href="/" className="btn-secondary w-full">Check a real message</Link>
      </div>
    </div>
  );
}
