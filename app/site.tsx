// The top of every page, the page frames, and the bottom of every page. How it looks, and why: docs/design.md.
// No movement of its own, because the worst-day guides use it too.
import Link from "next/link";
import HomeLink from "./home-link";
import Street from "./street";

/** light: dark words on white, for the calm pages. here: the help link is left out on the help pages themselves. */
export function SiteHeader({ light, here }: { light?: boolean; here?: "scammed" }) {
  return (
    <header className={`home-header ${light ? "is-light" : ""} ${here === "scammed" ? "is-help" : ""}`}>
      {here !== "scammed" && <Link href="/scammed" className="home-help">Been scammed? Get help now</Link>}
      <HomeLink />
      <nav aria-label="Main">
        <Link href="/spot-the-scam" className="home-link home-wide">Spot the Scam</Link>
        <Link href="/radar" className="home-link home-wide">Scam Radar</Link>
        <Link href="/family" className="home-link">Family</Link>
      </nav>
      <Link href="/account" className="home-link">Your account</Link>
    </header>
  );
}

export function FootBar() {
  return (
    <div className="home-foot-bar">
      <div className="home-wrap">
        <HomeLink />
        <nav aria-label="Footer">
          <Link href="/" className="home-link">Check a message</Link>
          <Link href="/spot-the-scam" className="home-link">Spot the Scam</Link>
          <Link href="/radar" className="home-link">Scam Radar</Link>
          <Link href="/family" className="home-link">Family</Link>
          <Link href="/scammed" className="home-link">Been scammed?</Link>
          <Link href="/account" className="home-link">Your account</Link>
        </nav>
      </div>
    </div>
  );
}

/** The street at dusk, filling the screen, for pages with one thing to do. */
export function Scene({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="hero scene">
        <main className="home-wrap">{children}</main>
        <Street time="dusk" />
      </div>
    </>
  );
}

/** For someone who has just been scammed: plain, still, and nothing to distract. */
export function Calm({ top, children }: { top: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader light here="scammed" />
      <main className="calm">
        <div className="calm-top"><div className="home-wrap">{top}</div></div>
        <div className="home-wrap">{children}</div>
      </main>
      <footer><FootBar /></footer>
    </>
  );
}
