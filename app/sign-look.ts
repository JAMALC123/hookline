// The six colours for warning signs, on a checked message (app/marked-message.tsx) and in the Scam Radar (app/radar).
import type { Colour } from "@/lib/highlight";

/** Each kind of sign has its own colour. The number and the words say the same, so nobody has to rely on colour. */
export const LOOK: Record<Colour, { mark: string; tag: string; note: string }> = {
  blue: { mark: "[--tint:var(--color-sky-200)] decoration-sky-700", tag: "bg-sky-800", note: "border-sky-800 focus:bg-sky-100" },
  teal: { mark: "[--tint:var(--color-teal-200)] decoration-teal-700", tag: "bg-teal-800", note: "border-teal-800 focus:bg-teal-100" },
  orange: { mark: "[--tint:var(--color-orange-200)] decoration-orange-700", tag: "bg-orange-700", note: "border-orange-700 focus:bg-orange-100" },
  violet: { mark: "[--tint:var(--color-violet-200)] decoration-violet-700", tag: "bg-violet-800", note: "border-violet-800 focus:bg-violet-100" },
  red: { mark: "[--tint:var(--color-red-200)] decoration-red-700", tag: "bg-red-800", note: "border-red-800 focus:bg-red-100" },
  grey: { mark: "[--tint:var(--color-stone-200)] decoration-stone-700", tag: "bg-stone-700", note: "border-stone-700 focus:bg-stone-100" },
};
