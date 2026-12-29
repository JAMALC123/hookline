// Writes the weekly email to a file, to look at in a browser before it's ever sent. Nothing is sent.
//   npm run radar:email            the newest edition, for someone with a plan
//   npm run radar:email -- free    for someone without
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { radarEmail } from "../lib/radar/email";
import { latest } from "../lib/radar/editions";

const all = !process.argv.includes("free");
const { subject, html, text } = radarEmail(latest(), { site: "https://hookline.example", stop: "https://hookline.example/radar/stop?key=example", all });
const out = join(tmpdir(), `scam-radar-${all ? "full" : "free"}`);
writeFileSync(`${out}.html`, html);
writeFileSync(`${out}.txt`, text);
console.log(`Subject: ${subject}\n${(Buffer.byteLength(html) / 1024).toFixed(0)} KB\nOpen ${out}.html`);
