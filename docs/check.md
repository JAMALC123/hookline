# The checking prompt and model flow (step 2.5)

Files:

- `prompts/check.md`: the system prompt. Plain English, reviewable, versioned (`CHECK_PROMPT_VERSION` in `lib/prompt.ts`).
- `prompts/screenshot.md`: the prompt that copies text out of a screenshot.
- `lib/prompt.ts`: builds the user turn (facts, look-ups, the wrapped message) and the JSON schema sent to the API.
- `lib/check.ts`: `checkMessage()`, the whole check. Step 2.6 calls this.
- `lib/screenshot.ts`: `checkScreenshot()`, reads the image then runs `checkMessage()`.
- `scripts/check-prompt.ts`: offline tests, no key needed (`npm run check:prompt`).
- `scripts/check-live.ts`: a few real checks, costs a little (`npm run check:live`).

## Flow

1. Code pulls out links, emails, numbers, amounts and hidden characters (2.3) and looks up the links (2.4).
2. Code writes its own red flags for things real organisations never do: AI-directed text ("ignore previous instructions", "note to scam filters"), links that hide where they go (`bank.co.uk@evil.shop`), look-alike letters, fake subdomains (`hmrc.gov.uk.evil.com`), raw IP links, 09 and 070 numbers, hidden text characters. These never fire on the 50 genuine test messages (tested).
3. Fast model (`claude-haiku-5-5`, effort low) gives a verdict in the 2.2 JSON format. Structured outputs hold it to the schema.
4. A second opinion from the stronger model (`claude-opus-5-5`, effort low) when the fast answer:
   - is `suspicious`, or has `low` confidence (the plan's rule), or
   - is unusable (timeout, refusal, broken JSON, invented quotes), or
   - is `no_red_flags` while code saw warning signs (a shortener, a risky ending, a free email address, an international number, unfinished look-ups, hidden characters).
   The stronger model sees the same evidence but not the fast answer, so it isn't anchored.
5. Code has the last word: `finaliseVerdict()`, then `applyLookups()`, then `applyCodeFlags()`. Anything risky or unfinished can't come out as `no_red_flags`.

Every failure ends in `suspicious`, never `no_red_flags`. Whole check: 9-second budget (look-ups 3 s, fast model up to 4 s, stronger model gets what's left if at least 2.5 s).

**Too short to judge.** A bare greeting ("hi", "Hello", one emoji: fewer than 6 letters or digits, with no link, email address, phone number or hidden characters) never reaches the AI. Any quote from it would be thrown away as weak evidence, so both models could fail and the person saw "Automatic check incomplete" after 9 seconds. Code now answers straight away with amber, "This message is too short for us to judge" (`TOO_SHORT` in `lib/verdict.ts`). It costs nothing and doesn't use up a free check.

**Why the stronger model runs at low effort.** "hello mom i forgot my phone in the toilet" came back as "Automatic check incomplete" 4 times out of 4 on the live site: the fast model gave no usable answer and the stronger one ran out of time. Timed on 28 Dec 2026 with two messages, 3 runs each (`npm run compare:speed -- --yes`):

| Opus 5.5 setting | Time | Cost a call (cached prompt) |
|---|---|---|
| Medium effort (before) | 4.1 to 6.5 s | about $0.012 |
| Low effort (now) | 2.1 to 2.6 s | about $0.006 |
| Medium effort, fast mode | 1.6 to 2.6 s | about $0.027 |

All 18 answers were cautious (16 suspicious, 2 scam, both at medium effort). To go back, set `CHECK_EFFORT_STRONG=medium` in Vercel and redeploy.

## Prompt-injection defences

- The message sits inside `<message_NONCE>` tags. The nonce is random per request and never in the system prompt, so a scammer can't close our tag.
- Instructions live only in the system prompt. The user turn says it's all data. Facts and look-ups are marked as code-written but containing sender-typed text.
- Attacker text in facts is cut to 200 characters. The sender name is capped.
- Text aimed at AI or scam checkers is itself a red flag, found by code (regex, can't be argued with) and by the prompt.
- The model's output can't do harm by itself: schema-checked, quotes must be verbatim, no links in our advice, no "safe", unknown keys rejected.
- Logs (the `trace`) hold models, timings, tokens and cost, never message text or verdict quotes.

## Settings

Env vars (all optional, server only): `CHECK_MODEL_FAST`, `CHECK_MODEL_STRONG`, `CHECK_EFFORT_FAST`, `CHECK_EFFORT_STRONG`. Change them to try other models in the eval (2.7) without a code change. `ANTHROPIC_API_KEY` is required at runtime (server only, never `NEXT_PUBLIC_`).

Prices used for the cost estimate (US$ per million tokens, input/output, Anthropic's list on 21 Dec 2026): Haiku 5.5 0.10/0.50, Opus 5.5 4/20. Check the pricing page before relying on them.

## Changing the prompt

1. Edit `prompts/check.md`.
2. Bump `CHECK_PROMPT_VERSION`.
3. `npm run check:prompt` (checks the worked examples in the prompt still pass our own rules).
4. Run the eval: `npm run eval -- --yes` (see docs/eval.md). Ship only if missed scams stay at 0.
