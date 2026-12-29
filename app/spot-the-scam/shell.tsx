// The page frame for a drill's ending and for drills that can't be played yet.
import { FootBar, SiteHeader } from "../site";

export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col text-indigo-950 bg-linear-to-b from-indigo-100 via-violet-50 to-white">
      <SiteHeader />
      <main className="home-wrap flex-1 py-10">{children}</main>
      <footer><FootBar /></footer>
    </div>
  );
}
