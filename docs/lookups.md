# Link look-ups (step 2.4)

After `extractFacts()` (step 2.3), code looks up each link. Code: `lib/lookups.ts`. Tests: `npm run check:lookups` (no network, fake services). Live check: `npm run lookup:live` (needs `.env.local`).

```ts
const facts = extractFacts(userText);
const lookups = await lookupLinks(facts);        // never throws, at most ~3 s
// lookupsForPrompt(lookups) -> plain summary for the AI prompt (outside the <message> tags)
let result = finaliseVerdict(raw, facts.cleanText);
result = applyLookups(result, lookups);           // code has the last word
```

## What it checks
- **Domain age** through RDAP. Which registry to ask comes from IANA's list (`data.iana.org/rdap/dns.json`, cached for a day); if IANA can't be reached we use `rdap.org`, which redirects to the registry. Registered under 30 days ago = red flag "The website was set up very recently".
- **Reputation** through Google Web Risk `uris.search` (phishing, malware, unwanted software). Listed = red flag "The link is on Google's list of dangerous websites".

## Rules
- We never open, fetch or resolve the link. We only ask RDAP servers and Google about it.
- Only https service URLs. At most one redirect, only to another https host name (no IPs, no ports, no `user@`). Answers over 256 KB are dropped.
- Each call times out after 2 s; all look-ups for one check finish within 3 s, in parallel.
- At most 5 links per check. One RDAP call per domain. Small in-memory cache (RDAP 1 day, Web Risk "listed" until Google's expiry, "not listed" 10 minutes).
- Skipped on purpose: official UK sites (gov.uk, nhs.uk, police.uk, citizensadvice.org.uk). Age is skipped for shorteners and shared platforms (bit.ly's age says nothing about where it points), but reputation is still checked.
- Any failure is "unknown", never "fine". `applyLookups()` turns `no_red_flags` into `suspicious` if a look-up failed, the Web Risk key is missing, a link is listed, or a domain is new. It never lowers a verdict.
- What leaves our server: the registered domain (to RDAP) and the link as written (to Google). No message text, no phone numbers, no user details.

## Setup
- `WEB_RISK_API_KEY`: server-only. In `.env.local`, Vercel env vars (Production + Preview, marked sensitive) and the password manager. Never `NEXT_PUBLIC_`, never in git. Restrict the key to the Web Risk API in Google Cloud.
- Without the key, reputation is skipped and every check with a link counts as incomplete (so it can't get `no_red_flags`).
