# Hookline

Scam protection for ordinary people and their families. What it is and the rules it must follow: [docs/brief.md](docs/brief.md).

## Run it

Use Node 22.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The pages work without any keys, but checks, drills and logins need them. Keys go in `.env.local`, never in git. The page for each part, below, says which ones it needs.

## Test it

```bash
npm run lint
npm run typecheck
npm run build
```

Every `check:` command in `package.json` is a free, offline test, except `check:live`. These call the real AI or other live services, and can cost money: `check:live`, `eval`, `compare:speed`, `spot:play`, `spot:live` and `lookup:live`.

`supabase/tests/family_break_in.sql` tries to break into the database. Run it in the Supabase SQL Editor. It undoes itself.

## Where things are written down

| Part | Read |
| --- | --- |
| Checking a message | [check-page](docs/check-page.md), [check-api](docs/check-api.md), [check](docs/check.md), [extract](docs/extract.md), [lookups](docs/lookups.md), [verdict-format](docs/verdict-format.md) |
| Testing the checker | [eval](docs/eval.md) |
| Spot the Scam | [spot-the-scam](docs/spot-the-scam.md) |
| Family hub | [family](docs/family.md) |
| Help after a scam | [worst-day](docs/worst-day.md) |
| Logins | [logins](docs/logins.md) |
| Stored checks and the 30-day delete | [storage](docs/storage.md) |
| Votes and the admin page | [admin](docs/admin.md) |
| Look and movement | [design](docs/design.md) |

Merging to `main` puts the site live through Vercel. Database changes in `supabase/migrations/` are run by hand in the Supabase SQL Editor.
