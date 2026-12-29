// A small picture for each way a scam reaches you. The words are always beside it.
import type { Way } from "@/lib/radar/edition";

const PATHS: Record<Way, string> = {
  text: "M4 5h16v11H11l-5 4v-4H4z M8 9h8 M8 12h5",
  email: "M3 6h18v13H3z M3 7l9 7 9-7",
  online: "M3 5h18v14H3z M3 9h18 M6 7h.01 M9 7h.01",
  call: "M7 3l3 5-2 2a12 12 0 0 0 6 6l2-2 5 3-1 4C11 21 3 13 3 4z",
  door: "M6 21V3h12v18 M3 21h18 M14.5 12h.01 M9 7h6",
};

export default function WayIcon({ by, className = "h-6 w-6" }: { by: Way; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[by]} />
    </svg>
  );
}
