// Any address that isn't a page. A way forward, not a dead end: someone here may have followed an old link in a hurry.
import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "./site";

export const metadata: Metadata = { title: "Page not found: Hookline" };

export default function NotFound() {
  return (
    <Scene>
      <div className="check-card mx-auto max-w-xl">
        <h1 className="!text-4xl">We can&apos;t find that page</h1>
        <p className="mt-4 text-lg">The link may be old or mistyped. Try one of these instead.</p>
        <div className="mt-6 flex flex-col gap-4">
          <Link href="/" className="btn-go w-full">Check a message</Link>
          <Link href="/scammed" className="btn-secondary w-full">Been scammed? Get help now</Link>
          <Link href="/spot-the-scam" className="btn-secondary w-full">Play Spot the Scam</Link>
        </div>
      </div>
    </Scene>
  );
}
