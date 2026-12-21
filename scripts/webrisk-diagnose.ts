// One-off check of Google Web Risk with your key (plan step 2.4).
// Asks about Google's own always-listed test pages, one threat type at a time,
// so we can see which combination Google refuses. Sends only these test URLs.
//
// Run: npx tsx --env-file=.env.local scripts/webrisk-diagnose.ts
const KEY = process.env.WEB_RISK_API_KEY;
const URLS = [
  "http://testsafebrowsing.appspot.com/s/malware.html",
  "http://testsafebrowsing.appspot.com/s/phishing.html",
  "https://testsafebrowsing.appspot.com/s/phishing.html",
  "http://example.com/",
];
const TYPES = [["MALWARE"], ["SOCIAL_ENGINEERING"], ["UNWANTED_SOFTWARE"], ["SOCIAL_ENGINEERING", "MALWARE", "UNWANTED_SOFTWARE"]];

async function main() {
  if (!KEY) {
    console.log("WEB_RISK_API_KEY is not set in .env.local");
    process.exit(1);
  }
  for (const uri of URLS) {
    for (const types of TYPES) {
      const q = new URLSearchParams();
      types.forEach((t) => q.append("threatTypes", t));
      q.set("uri", uri);
      q.set("key", KEY);
      const res = await fetch(`https://webrisk.googleapis.com/v1/uris:search?${q}`, { redirect: "error" });
      const body = (await res.text()).split(KEY).join("[key]").replace(/\s+/g, " ").slice(0, 160);
      console.log(`${res.status}  ${types.join("+").padEnd(48)} ${uri}\n     ${body}`);
    }
  }
}

main();
