# Verdict format (step 2.2)

Every check returns this JSON. Code: `lib/verdict.ts`. Examples: `tests/verdicts/examples.json`.

```json
{
  "schema_version": 1,
  "verdict": "scam | suspicious | no_red_flags",
  "scam_type": "one of lib/scam-types.json",
  "red_flags": [{ "flag": "short plain English", "evidence": "exact quote", "source": "message | lookup" }],
  "what_to_do": ["1 to 4 short steps"],
  "confidence": "low | medium | high"
}
```

## Rules
- There is no "safe". The best verdict is `no_red_flags`, and code always adds the "check it through the official route" line.
- Our own advice never calls a message safe or genuine. The prompt forbids it, and `callsItSafe()` drops any sentence that does ("This is safe to reply to"). The verdict stays the same.
- `no_red_flags` means `scam_type: "none"` and no red flags. `scam` and `suspicious` need a real `scam_type` and at least one red flag.
- Evidence with `source: "message"` must appear word for word in the message. Made-up quotes are dropped.
- No links in our own words (`flag`, `what_to_do`), except gov.uk, nhs.uk, police.uk and citizensadvice.org.uk. The UI never makes evidence clickable.
- Unknown keys are rejected.
- Anything broken, made up or unsure fails towards caution: the fallback is `suspicious`, never `no_red_flags`. A low-confidence `no_red_flags` becomes `suspicious`.
- `confidence: low` or `verdict: suspicious` from the fast model means: ask the stronger model (step 2.5).
- The AI's answer is untrusted. Always pass it through `finaliseVerdict(raw, messageText)`.
