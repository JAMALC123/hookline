// Every edition of the Scam Radar, newest first. To publish one: add its file to radar/, then its two lines here.
// Read once, when the site is built. A broken edition throws, so the build stops and the old site stays up.
import week20261228 from "@/radar/2026-12-28.json";
import { editionShape, type Edition } from "./edition";
import { problems } from "./rules";

const FILES: unknown[] = [week20261228];

export function readEdition(raw: unknown): Edition {
  const edition = editionShape.parse(raw);
  const wrong = problems(edition);
  if (wrong.length) throw new Error(`Scam Radar ${edition.week} can't go out:\n- ${wrong.join("\n- ")}`);
  return edition;
}

export const EDITIONS: Edition[] = FILES.map(readEdition).sort((a, b) => (a.week < b.week ? 1 : -1));
export const latest = (): Edition => EDITIONS[0];
export const getEdition = (week: string): Edition | undefined => EDITIONS.find((e) => e.week === week);
