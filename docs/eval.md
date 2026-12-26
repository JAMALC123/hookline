# The test runner (step 2.7)

`scripts/eval.ts` runs every test message through the real checker and scores it. Run it after every change to the prompt, the models or the rules. Ship a change only if missed scams stay at 0.

## Run it

```bash
npm run eval -- --fake          # free dry run with a pretend model: checks the runner works
npm run eval                    # whole set: prints a cost estimate and asks for --yes
npm run eval -- --yes           # whole set, go ahead (about $2 a run, see below)
npm run eval -- --yes --runs 3  # the plan's "three runs in a row"
```

Other options: `--text-only`, `--images-only`, `--split tune|holdout`, `--ids s001,g017`, `--limit 20`, `--max-usd 1.5` (spend cap per run, default $3), `--concurrency 2`.

Needs `ANTHROPIC_API_KEY` in `.env.local`, and `WEB_RISK_API_KEY` for link look-ups. Without Web Risk, links come back "unknown" and more genuine messages get "suspicious".

It calls the same functions as `/api/check` (`checkMessage`, `checkScreenshot`) with the same 9-second budget, but in-process: the live route only allows 20 checks an hour per person and same-site browsers. Only the rate limiter is skipped.

## What it measures

| Measure | Why | Target (plan 2.7) |
|---|---|---|
| Missed scams: scam rows called "no red flags" | The worst error | 0 |
| False alarms: genuine rows called "scam" | Erodes trust | at most 10% |
| Average time, all checks | People give up | 8 s |
| Average time, screenshots (reading + checking) | "Done when": a friend checks a screenshot in under 10 s | under 10 s |
| Genuine called "suspicious" | Not a target, but it costs people a phone call and makes the product feel jumpy | watch it |
| Per scam type: scam / suspicious / missed / type right | Shows weak spots (investment, HMRC and job scams are thin in the set) | |
| Second opinion: how often, why, and whether it changed the verdict | The stronger model costs ~25x the fast one. If it rarely changes anything, the escalation rule can be tightened | |
| "Fast model alone would have missed" | Shows whether the second opinion is earning its keep on safety | |
| Answers rejected or trimmed, per model, by rule | Carry-over from 2.5: why Haiku answers get thrown away. Rule names only, never message text | |
| Evidence quotes under 15 characters | Carry-over from 2.5: quotes like "[link]" tell people nothing | |
| Checks over 10 s and their cost | Those people saw "try again" | 0 |
| Cost per check, per 1,000 checks, cache share | Budget, and proof the system prompt is cached | |

Each run writes to `tests/eval-results/`: `<time>.md` (the summary, fine to share), `<time>.json` (every verdict in full, git-ignored) and a line in `history.csv`. Exit code is 1 if a target is missed.

## Cost

First full run (21 Dec 2026): **$0.79 for all 125 checks**, about $0.0065 a check, or $6.30 per 1,000. The system prompt is 94% cached. The runner estimates $0.008 a check to stay on the safe side, stops at `--max-usd`, and prints the real figure at the end. Three runs in a row costs about $2.50.

## Tuning without overfitting

The test set is small (106 texts, 20 screenshots). It's easy to write prompt rules that fix the exact rows that failed and teach the checker nothing. So:

1. About 30% of rows are held back (`holdout`), chosen by a hash of the row id, so the split never changes. Look only at the `tune` rows when deciding what to change. The summary shows both; if `tune` improves while `holdout` gets worse, back the change out.
2. Change the prompt only for a pattern, never a row. "Royal Mail texts with a link and a fee" is a pattern; "s014" is a row.
3. Prefer code rules for hard facts (links, numbers, look-ups) and the prompt for judgement.
4. Every prompt change: bump `CHECK_PROMPT_VERSION`, run `npm run check:prompt`, then the eval.
5. Add new real messages to the set over time, especially the thin types. A fresh row is the best overfitting check there is.

## Changed in 2.7 besides the runner

- **Weak evidence is dropped** (`isWeakEvidence()` in `lib/verdict.ts`): a message quote with fewer than 6 letters or digits once placeholders like `[link]` are removed. If nothing is left, the verdict falls back to "suspicious" (never "no red flags"). The prompt now asks for a 3 to 12 word phrase in the sender's own words.
- **Rejection reasons are logged** per model call (`trace.calls[].rejected`, also in the route's log line): rule names and field paths only. Schema errors now log the rule code, not the rejected value, so nothing from the message can reach the logs this way.
- **The fast verdict is recorded** (`trace.fastVerdict`, plus each call's verdict and confidence as categories), so the eval and the logs can show what the second opinion changed.
- **Timed-out checks stop spending.** When the route answers "try again" at 10 s, it aborts the model call in flight and the stronger model is never started. We don't know for certain whether Anthropic bills tokens generated before an abort; the eval's "spent on checks over 10 s" line shows the size of it.
- **Screenshot cost is counted.** Reading the image is a separate model call; its cost is now in `readCostUsd` and in the eval.
- **Cache-read prices per model.** Opus 5.5 cache reads are $0.20 per million (5% of input), not 10%. Haiku 5.5's cache-read price wasn't in our source; it's still assumed at 10%.

## First live run (21 Dec 2026, prompt check-2026-12-21.2)

All four targets met: 0 missed scams, 3 of 59 genuine called "scam" (5.1%), 4.3 s average, screenshots 5.0 s average. 66 scams: 50 "scam", 16 "suspicious". 14 genuine messages (23.7%) called "suspicious".

What we changed because of it, and what we didn't:

- **Changed (code, not prompt):** 16 of 125 fast-model answers (13%) were thrown away for wording slips, each costing a second opinion: a red flag over 80 characters (7), a web address in the advice (4) or in a flag (1), "suspicious" with scam type "none" (2). `finaliseVerdict()` now fixes these in place for "scam" and "suspicious" answers only: shortens the text, drops the one flag or step with a link, uses scam type "other". An all-clear with a broken answer is still thrown away and gets a second opinion.
- **Not changed: the "suspicious" calls on genuine messages.** They are bank fraud alerts, blocked cards, NHS messages with a link and a council letter with a link. These are exactly what scammers copy, and "check it through the official route" is the right advice for them. Loosening the prompt to clear them would trade a phone call for a real risk of a missed scam. The stronger model already cleared 20 such messages the fast model was unsure about.
- **Not changed: the 3 false alarms** (a card-purchase code mentioning HMRC, a bank saying "further texts will come from 07700…", a council message with a link and "please do not ignore"). Each looks like a scam pattern on the page. Two are in the held-back rows, so tuning for them would be overfitting. Watch them across runs.
- **Watch:** 13 checks over 8 s and 13 API timeouts (5 fast, 8 strong). The 9-second budget held: none went over 10 s.
