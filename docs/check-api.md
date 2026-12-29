# The check API (step 2.6)

`POST /api/check`. Files: `app/api/check/route.ts` (thin), `lib/check-api.ts` (the logic), `lib/ratelimit.ts` (limits). Tests: `npm run check:route` (offline, no keys).

## Request

- Text: `Content-Type: application/json`, body `{ "text": "...", "channel"?: "text" | "email" | ..., "sender"?: "..." }`. Up to 5,000 characters. Any other field is refused.
- Screenshot: `multipart/form-data` with exactly one field, `image`. PNG, JPEG, WebP or GIF, up to 4 MB. The type is checked from the file's first bytes, not its name.

## Response

- `200 { ok: true, kind, verdict, transcript?, checksLeftThisHour, free? }`. `free` is `{ limit, left, resetsOn, withAccount? }`, the monthly allowance. `verdict` is the 2.2 format. `transcript` (screenshots only) is what we read, so the person can see it.
- Errors: `{ ok: false, error, message }`. `message` is a friendly sentence for the screen.

| Status | error | When |
| --- | --- | --- |
| 400 | bad_request | Empty, broken or unexpected input |
| 402 | sign_up | The free checks that need no account are used up. Comes with `free`, where `withAccount` is how many a month a free account gives |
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

Tests: `npm run check:free-limit`. Code: `lib/free-limit.ts`. There are two stages:

| Stage | Without an account | With a free account |
| --- | --- | --- |
| **Now** | 2 a month | 2 a month |
| **Launch** (`SIGN_UPS_OPEN` = `1`) | 1, once | 1 a month, then a paid plan |

**Don't set `SIGN_UPS_OPEN` until our own sign-up emails work** (docs/logins.md, "Before anyone else can log in"). Until then only our Supabase team can sign up, so everyone else would be stuck after one check.

Change any number in Vercel → Settings → Environment Variables, then redeploy:

| Name | Default | What |
| --- | --- | --- |
| `SIGN_UPS_OPEN` | off | `1` moves from "Now" to "Launch" |
| `BETA_CHECKS_PER_MONTH` | 2 | Now: free checks a month for everyone |
| `FREE_CHECKS_WITHOUT_ACCOUNT` | 1 | Launch: checks before we ask for a sign-up |
| `FREE_CHECKS_PER_MONTH` | 1 | Launch: free checks a month with an account |

What stops people collecting free checks:

1. **The device is remembered.** A cookie, `hl_checks=2026-12.1.1`, holds the month, checks this month, and checks ever done without an account. No id. A second account in the same browser gets nothing more that month.
2. **One inbox, one count.** `jane+1@gmail.com`, `j.ane@gmail.com` and `jane@googlemail.com` share one count, kept in Redis, on every device (`lib/same-inbox.ts`).
3. **Throwaway email services are refused** at sign-in, using a pinned list (`disposable-email-domains-js`). Apple, Firefox and DuckDuckGo private addresses still work.
4. **Limits per connection.** 10 sign-in links a day (`SIGN_IN_PER_CONNECTION_PER_DAY`, docs/logins.md), and 5 checks without an account a day. Past the 5, people are asked to sign up, not shut out.

Before launch: a captcha on sign-up.

It can still be got round with several real email addresses on several devices or with cleared cookies. So a family of four with their own phones and emails gets four free checks a month. That's accepted: this is a nudge to buy, not a security control. The hourly and daily limits above protect the AI bill.

- **Our failures are free.** An error, a timeout, an unreadable screenshot, or both AI models failing doesn't use up a check.
- **Months are UK months.** The count starts again on the 1st.
- **At the limit** the message isn't checked, sent to the AI or kept. The screen says what to do right now (159, Report Fraud) before it shows any plans.
- **Shared browsers share a count.** Two people on one tablet share one free allowance a month, even with an account each.
- People with a plan, their own or their family's, have no monthly limit: `allowance` in `app/api/check/route.ts` asks `lib/plan.ts` first (docs/family.md).

## Privacy

- Images are never stored. Raw text (or the text read from a screenshot) is saved to the `checks` table after the answer is sent, and deleted after 30 days. See docs/storage.md.
- Redis holds only hashed addresses and counters, which expire within two days, and hashed email addresses with a monthly count, which expire about 40 days after the last check.
- Logs: one JSON line per request with outcome, timings, cost, models, verdict level and scam type. No text, transcript, quotes or IP.

## Environment variables (server only, never `NEXT_PUBLIC_`)

| Name | Needed | What |
| --- | --- | --- |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Production | Set by the Vercel Upstash integration. `UPSTASH_REDIS_REST_URL`/`_TOKEN` also work. |
| `RATE_LIMIT_SECRET` | Production | Random secret for hashing addresses. `openssl rand -hex 32`. Without it, production refuses checks. |
| `CHECK_DAILY_CAP` | Optional | Whole-service checks a day. Default 500. |
| `SIGN_UPS_OPEN` and the free check numbers | Optional | See "Free checks a month" above. |
| `ANTHROPIC_API_KEY`, `WEB_RISK_API_KEY` | Already set | From 2.4 and 2.5. |

## Known limits, for 2.7 and later

- Screenshots share the 10-second budget: reading takes up to 5 s, leaving less time for the stronger model. Measure in 2.7.
- On a timeout the person gets "try again" at 10 s. The AI call in progress is stopped and no second one starts, so little is spent. The check stops itself at about 9 s anyway.
- Plan says 5 MB images. Vercel caps request bodies at 4.5 MB on our plan, so the limit is 4 MB. 2.8 should shrink large screenshots in the browser before sending.
- People behind one shared address (a care home, an office, some mobile networks) share 20 an hour. Signed-in users can get their own limit later.
- The IP headers are trusted because Vercel overwrites them. On any other host this must be revisited.
