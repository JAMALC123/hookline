// Live smoke test for lib/lookups.ts (plan step 2.4). Talks to the real services.
// It sends link text to RDAP and Google Web Risk only. It never opens the links.
//
// Run in the Codespace:
//   npx tsx --env-file=.env.local scripts/lookup-live.ts
//   npx tsx --env-file=.env.local scripts/lookup-live.ts "text with links in it"
//
// The default text uses Google's own test pages, which are always listed, so you
// can see a "listed" answer without touching a real scam site.
import { extractFacts } from "../lib/extract";
import { lookupLinks, lookupsForPrompt } from "../lib/lookups";

const text =
  process.argv[2] ??
  "Test: https://testsafebrowsing.appspot.com/s/phishing.html and www.bbc.co.uk and example.com and https://www.gov.uk/";

async function main() {
  if (!process.env.WEB_RISK_API_KEY) console.log("WEB_RISK_API_KEY not set: reputation will be skipped.\n");
  const l = await lookupLinks(extractFacts(text));
  console.log(lookupsForPrompt(l));
  // Why each "unknown" happened (HTTP status and the service's own message; the key is masked).
  const why = l.links.flatMap((x) => [
    ...(x.age.status === "unknown" && x.age.detail ? [`${x.domain ?? x.text} age: ${x.age.detail}`] : []),
    ...(x.reputation.status === "unknown" && x.reputation.detail ? [`${x.domain ?? x.text} reputation: ${x.reputation.detail}`] : []),
  ]);
  if (why.length) console.log("\nWhy unknown:\n" + why.map((w) => `- ${w}`).join("\n"));
  console.log(`\nincomplete: ${l.incomplete}, took ${l.ms} ms`);
  console.log("red flags:", JSON.stringify(l.redFlags, null, 2));
}

main();
