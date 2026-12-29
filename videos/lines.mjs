// Prints a film's script as JSON, for sound/voice.py.
import { readFileSync } from "node:fs";
const brand = JSON.parse(readFileSync(new URL("./brand.json", import.meta.url)));
const { default: film } = await import(`./films/${process.argv[2]}.js`);
const named = (s) => s.replaceAll("Hookline", brand.name);
console.log(JSON.stringify({ lead: film.lead, lines: film.lines.map((l) => ({ ...l, say: named(l.say) })) }));
