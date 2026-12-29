// Opens every source of an edition again and checks our quotes are really on the page, word for word.
//   npm run radar:verify                  the newest edition
//   npm run radar:verify -- 2026-12-28    that one
// "Couldn't read" isn't a pass: some sites turn scripts away, so open those yourself. Works from a normal connection.
import { sourceText, type Source } from "../lib/radar/edition";
import { getEdition, latest } from "../lib/radar/editions";
import { missing } from "../lib/radar/verify";

const week = process.argv[2];
const e = week ? getEdition(week) : latest();
if (!e) throw new Error(`There's no edition for ${week}`);

const sources = [...new Map([...e.stories.flatMap((s) => s.sources), ...e.also.map((s) => s.source), ...e.ahead.map((s) => s.source)].map((s) => [`${s.url} ${s.quotes.join()}`, s])).values()];

async function look(s: Source): Promise<{ state: "found" | "missing" | "couldn't read"; why?: string }> {
  try {
    const res = await fetch(s.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; source-check)", Accept: "text/html" }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return { state: "couldn't read", why: `the site answered ${res.status}` };
    const gone = missing(s.quotes, await res.text());
    return gone.length ? { state: "missing", why: gone.map((q) => `not on the page: “${q}”`).join("\n    ") } : { state: "found" };
  } catch (err) {
    return { state: "couldn't read", why: err instanceof Error ? err.message : String(err) };
  }
}

async function main(edition: NonNullable<typeof e>) {
  const seen = await Promise.all(sources.map(look));
  const mark = { found: "✓", missing: "✗", "couldn't read": "?" } as const;
  sources.forEach((s, i) => console.log(`${mark[seen[i].state]} ${sourceText(s)}: ${s.title}\n    ${seen[i].state === "found" ? `${s.quotes.length} quote${s.quotes.length > 1 ? "s" : ""} found` : seen[i].why}${seen[i].state === "couldn't read" ? `\n    Open it yourself: ${s.url}` : ""}`));
  const count = (state: string) => seen.filter((x) => x.state === state).length;
  console.log(`\nWeek of ${edition.week}: ${count("found")} found, ${count("missing")} missing, ${count("couldn't read")} to open yourself.`);
  process.exitCode = count("missing") ? 1 : 0;
}
void main(e);
