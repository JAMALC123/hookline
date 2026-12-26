# The check API (step 2.6)

`POST /api/check`. Files: `app/api/check/route.ts` (thin), `lib/check-api.ts` (the logic), `lib/ratelimit.ts` (limits). Tests: `npm run check:route` (offline, no keys).

## Request

- Text: `Content-Type: application/json`, body `{ "text": "...", "channel"?: "text" | "email" | ..., "sender"?: "..." }`. Up to 5,000 characters. Any other field is refused.
- Screenshot: `multipart/form-data` with exactly one field, `image`. PNG, JPEG, WebP or GIF, up to 4 MB. The type is checked from the file's first bytes, not its name.

## Response

- `200 { ok: true, kind, verdict, transcript?, checksLeftThisHour, free? }`. `free` is `{ limit, left, resetsOn }`, the monthly allowance. `verdict` is the 2.2 format. `transcript` (screenshots only) is what we read, so the person can see it.
- Errors: `{ ok: false, error, message }`. `message` is a friendly sentence for the screen.

| Status | error | When |
| --- | --- | --- |
| 400 | bad_request | Empty, broken or unexpected input |
| 402 | free_limit | This month's free checks are used up. Comes with `free`. The screen shows what to do now, then the plans |
| 403 | bad_origin | Sent from another website. In development only, a Codespace's own forwarded address also counts as ours |
| 413 | too_large | Over 5,000 characters or 4 MB |
| 415 | unsupported_type | Not JSON or a form, or not a real image |
| 422 | unreadable | Screenshot couldn't be read: ask for the text. Never a guessed verdict |
| 429 | rate_limited | Over 20 checks an hour (`Retry-After` header) |
| 503 | busy | Daily service cap hit, or the rate limiter is down or not set up |
| 504 | timeout | No answer in 10 seconds: "try again" |
| 500 | error | Anything else |

Rate-limit, busy and timeout messages still carry the basic safety advice.

## Order of work

Cheapest first, so junk costs nothing: same-site check, size, shape, free checks left, rate limit, then the check (2.3 to 2.5) raced against a 10-second clock. Junk input is turned away before it uses up any of the person's checks.

## Limits

- 20 checks an hour per person (sliding window). "Person" means network address, IPv6 grouped by /64.
- `CHECK_DAILY_CAP` checks a day for the whole service (default 500). This is the cost ceiling if someone uses many addresses. At about 1p a check that's a worst case of roughly £5 a day. Raise it as real use grows.
- Store: Upstash Redis via Vercel. Without it, local dev uses an in-memory limiter; production refuses every check (fails closed).

## Free checks a month (step 4.2)

**4 a month** per person: `FREE_CHECKS_PER_MONTH` in `lib/free-limit.ts`. Tests: `npm run check:free-limit`.

- **No account needed.** This browser's count is in a cookie, `hl_checks=2026-12.3`: the month and a number, with no id. Signed in, the account is also counted in Redis, so it follows the person between devices. The higher count applies, so signing in or out doesn't give 4 more.
- **Our failures are free.** An error, a timeout, an unreadable screenshot, or both AI models failing doesn't use up a check.
- **Months are UK months.** The count starts again on the 1st.
- **At the limit** the message isn't checked, sent to the AI or kept. The screen says what to do right now (159, Report Fraud) before it shows any plans.
- **It can be got round** by clearing cookies or using a private window. That's accepted: it's a nudge to buy, not a security control. The hourly and daily limits above protect the AI bill. We don't count by network address, because thousands of people on one mobile network can share one.
- **Shared browsers share a count.** Two people on one tablet get 4 between them.
- **For the beta or your own testing**, set `FREE_CHECKS_PER_MONTH` (such as `50`) in Vercel → Settings → Environment Variables, then redeploy. It changes the limit for everyone. Remove it before launch.
- **In Phase 8**, paying people skip `allowance` in `app/api/check/route.ts`.

## Privacy

- Images are never stored. Raw text (or the text read from a screenshot) is saved to the `checks` table after the answer is sent, and deleted after 30 days. See docs/storage.md.
- Redis holds only hashed addresses and counters, which expire within a day, and hashed account ids with a monthly count, which expire about 40 days after the last check.
- Logs: one JSON line per request with outcome, timings, cost, models, verdict level and scam type. No text, transcript, quotes or IP.

## Environment variables (server only, never `NEXT_PUBLIC_`)

| Name | Needed | What |
| --- | --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Production | Set by the Vercel Upstash integration. `UPSTASH_REDIS_REST_URL`/`_TOKEN` also work. |
| `RATE_LIMIT_SECRET` | Production | Random secret for hashing addresses. `openssl rand -hex 32`. Without it, production refuses checks. |
| `CHECK_DAILY_CAP` | Optional | Whole-service checks a day. Default 500. |
| `FREE_CHECKS_PER_MONTH` | Optional | Free checks a month. Default 4. |
| `ANTHROPIC_API_KEY`, `WEB_RISK_API_KEY` | Already set | From 2.4 and 2.5. |

## Known limits, for 2.7 and later

- Screenshots share the 10-second budget: reading takes up to 5 s, leaving less time for the stronger model. Measure in 2.7.
- On a timeout the person gets "try again" at 10 s, but the check finishes in the background (it stops itself at about 9 s), so it is still paid for.
- Plan says 5 MB images. Vercel caps request bodies at 4.5 MB on our plan, so the limit is 4 MB. 2.8 should shrink large screenshots in the browser before sending.
- People behind one shared address (a care home, an office, some mobile networks) share 20 an hour. Signed-in users can get their own limit later.
- The IP headers are trusted because Vercel overwrites them. On any other host this must be revisited.
