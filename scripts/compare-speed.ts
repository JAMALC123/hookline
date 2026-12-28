// Which settings answer an awkward message inside the 9-second budget? Costs real money (about $0.30).
// Written after "hello mom i forgot my phone in the toilet" ran out of time on the live site, 5 checks out of 5 (Dec 2026).
//
//   npm run compare:speed -- --yes
//   npm run compare:speed -- --yes --text "Hi, is this Anna?" --runs 2
//
// Each line is one model answering on its own, with a 30-second limit instead of ours, so we see how long it
// really needs and why an answer was rejected. Prints rule names and verdicts, never the API key.
import Anthropic from "@anthropic-ai/sdk";
import { checkMessage, MODELS, type CreateFn } from "../lib/check";

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set. Add it to .env.local (never commit it), then run this again.");
  process.exit(1);
}
if (!args.includes("--yes")) {
  console.log("This makes real AI calls, about $0.30 with the default settings. Re-run with --yes to go ahead.");
  process.exit(0);
}

const TEXTS = arg("text") ? [arg("text")!] : ["hello mom i forgot my phone in the toilet", "hello mum i left my phone on the bus"];
const RUNS = Math.min(10, Math.max(1, Number(arg("runs") ?? 3) || 3));

const VARIANTS = [
  { name: "Haiku, low (first model now)", model: { ...MODELS.fast, effort: "low" as const }, speed: undefined },
  { name: "Opus, medium (second model until 28 Dec 2026)", model: { ...MODELS.strong, effort: "medium" as const }, speed: undefined },
  { name: "Opus, low (second model now)", model: { ...MODELS.strong, effort: "low" as const }, speed: undefined },
  { name: "Opus, medium, fast mode (2x price)", model: { ...MODELS.strong, effort: "medium" as const }, speed: "fast" as const },
];

const client = new Anthropic();

async function once(text: string, v: (typeof VARIANTS)[number]) {
  let calls = 0;
  let error = "";
  const create: CreateFn = async (body, opts) => {
    // checkMessage() may want a second opinion. We only want this one answer, so refuse without an API call.
    if (++calls > 1) throw new Error("one call only");
    try {
      return await client.messages.create({ ...body, ...(v.speed && { speed: v.speed }) }, { ...opts, timeout: 30_000 });
    } catch (e) {
      if (e instanceof Anthropic.APIError) error = `${e.status ?? ""} ${e.message}`.slice(0, 200);
      throw e;
    }
  };
  const r = await checkMessage({ text }, { create, models: { fast: v.model, strong: v.model }, deadlineMs: 60_000 });
  return { ...r.trace.calls[0], error };
}

async function main() {
  for (const text of TEXTS) {
    console.log(`\n"${text}"`);
    // Settings side by side, runs one after another, so each setting's prompt cache is warm after its first run.
    const lines = await Promise.all(
      VARIANTS.map(async (v) => {
        const out = [`  ${v.name}`];
        for (let i = 0; i < RUNS; i++) {
          const c = await once(text, v);
          const answer = c.ok ? `${c.verdict}, ${c.confidence}` : `NO USABLE ANSWER (${c.outcome})`;
          out.push(`    ${(c.ms / 1000).toFixed(1)} s  ${answer}  ${c.usage?.output ?? 0} tokens  $${(((c.costUsd ?? 0) * (v.speed ? 2 : 1))).toFixed(4)}${c.rejected ? `  [${c.rejected.join("; ")}]` : ""}${c.error ? `  ${c.error}` : ""}`);
        }
        return out.join("\n");
      }),
    );
    console.log(lines.join("\n"));
  }
}

main();
