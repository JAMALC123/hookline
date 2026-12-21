# Fact extraction (step 2.3)

Before the AI sees a message, plain code pulls out the facts. Code: `lib/extract.ts`. Tests: `npm run check:extract` (cases in `tests/extract/cases.json`, plus every row of `tests/messages.csv`).

```ts
const facts = extractFacts(userText);
// facts.cleanText  -> what the AI sees (wrapped as untrusted data, step 2.5)
// facts.links / emails / phones / amounts / tricks / lookalikes -> given to the AI as facts
// facts.links[].domain -> what the look-ups check (step 2.4)
finaliseVerdict(raw, facts.cleanText); // check quotes against the same text the AI saw
```

## What it finds
- **Links**: `https://…`, `www.…`, bare domains on any real TLD (`evil.shop`), IP addresses. Each gets `domain` (the registered part, xn-- form for look-alikes) and flags: `shortener`, `risky_tld`, `shared_platform` (web.app, github.io…), `ip_address`, `punycode`, `lookalike_chars`, `deceptive_subdomain` (`ee.co.uk-billing.live`), `official_uk` (gov.uk, nhs.uk, police.uk, citizensadvice.org.uk). Also `user_info` for `https://bank.co.uk@evil.com`.
- **Emails**: same domain flags, plus `free_mail` (gmail.com etc.).
- **UK phone numbers**: 07, 01/02, 03, 0800/0808, 084/087, 09, 070, with +44 / 0044 / (0). Normalised to +44… and given a kind. Other `+` numbers are `international`. Short codes (7726, 119) are not extracted.
- **Money**: £, $, €, GBP/USD/EUR, "pounds", pence.
- **Tricks**: zero-width characters, right-to-left overrides, invisible Unicode tag characters, styled letters (𝐏𝐚𝐲𝐏𝐚𝐥), and words mixing Latin with look-alike Cyrillic/Greek letters.

## Rules
- It never opens, fetches or resolves a link. It only reads text.
- Hidden characters are removed and styled letters made plain (NFKC) in `cleanText`. The trick is still reported.
- A flag is a fact for the AI, not a verdict. `official_uk` means the domain is official, not that the message is genuine.
- Input over 10,000 characters is cut; each list stops at 20 items. Patterns are written to run in linear time.
- `lib/verdict.ts` uses `containsUnofficialLink()` to keep links out of our own advice text.
