# The family hub (step 4.7)

Up to 6 people in one house on the street. Each joins for themselves. Everyone sees the same: progress only, and never what someone checked.

Files: `app/family/`, `app/api/family/`, `lib/family.ts` (words), `lib/family-api.ts` (the API), `lib/family-db.ts`, `lib/plan.ts` (who has a plan). SQL: `supabase/migrations/20261228150000_family_hub.sql`. Tests: `npm run check:family` (offline) and `supabase/tests/family_break_in.sql` (in the database).

## The pages

| Address | What it does |
| --- | --- |
| `/family` | The hub. Without a Family plan it shows what the plan is, with an example family |
| `/family/invite` | A name, then a link the payer sends themselves. We never message anyone |
| `/family/join` | Who the invitation is from and what would be shared, before signing in |
| `/family/safe-word` | Five short screens: why, choosing, what to say, using it, trying it |
| `/family/card` | A card to print for the fridge. No account needed |
| `/family/settings` | Your name, keeping your practice private, removing people, leaving, closing |

**The house:** a lit window is someone at home. Closed curtains are someone who keeps their practice private. An envelope is an open invitation. The lamp by the door lights when everyone has ticked "I know our safe word". Every one of these is also in words. A window never goes dark because someone hasn't practised: that would worry or shame people.

**One yellow button:** invite someone, then the safe word, then this week's drill. The drill and its question change every Monday, the same for the whole family.

## What a Family plan opens

`currentPlan()` in `lib/plan.ts` asks the database. With a plan, your own or your family's: all 10 drills, as often as you like, the whole Scam Radar, and no monthly limit on checks. The hourly limits still apply to everyone.

Payments don't exist yet, so `paid_plans` is changed by hand in the dashboard. **Phase 8:** the Stripe webhook writes to it. It will need a narrow grant for `service_role`: today that key can't touch it.

The front page still says "You get 2 free checks a month" to people with a plan. They aren't limited, but the line is wrong for them. Fix it in Phase 8 with the payments.

## What stops one family seeing another's

1. **No key can touch the tables.** RLS is on, with no policies, and `anon`, `authenticated` and `service_role` have no grants. The secret key isn't used here at all.
2. **Twelve database functions are the only way in.** Each works out who is asking from the verified login (`auth.uid()`), and their family from that. None takes a family id or a user id, so there's nothing to swap (no IDOR). Removing someone or cancelling takes a random reference, and only works inside your own family.
3. **`my_family()` is the only one that reads other people.** Name, number of drills beaten, last day practised, the safe-word tick. No email, no user id, no drill names, nothing from `checks`. `check:family` fails if the SQL ever mentions that table.
4. **Private means private in the database**, not hidden by the page. The numbers don't leave Postgres.
5. **Nobody can be added.** A person joins with their own login by pressing a button. One family each.
6. **Invitations** are 128 random bits, shown once, stored as a SHA-256 hash. They work once, for 7 days. The token is after the `#`, so it isn't sent when the page opens and isn't in our logs. It waits in that browser's storage while the person signs in, then it's deleted.
7. **Six places** are counted under a lock, with open invitations included, so a race can't make a seventh.
8. **Names** allow letters only: no digits, links or hidden characters. A stranger reads them on an invitation.
9. **Our API** needs our own origin and JSON, refuses unknown fields, and is rate-limited, failing closed. Logs hold the action and a code, never a name, token or id.

Known limits:

- **Whoever opens the link first can join.** A stranger who got hold of one would see first names and progress, and use the plan. The payer sees them in the house and can remove them. The page tells the payer to ring first.
- Progress comes from each player's own browser, so someone can fake their own. Nothing paid depends on it.
- A stolen login token works for up to an hour (docs/logins.md).
- The payer's plan ending keeps everyone's place, but closes the drills, the unlimited checks and new invitations.
- **Adults only for now**, in words, not checked. Whether under-18s may join is still to decide.

## Safe word

**We never ask for it.** There's no box to type it in and no column to keep it in, and the API refuses a field with it. Each person ticks "I know our safe word" for themselves. "We've chosen a new word" clears every tick.

The advice follows [Age UK](https://www.ageuk.org.uk/information-advice/money-legal/scams-fraud/ai-scams-how-to-spot-them-and-stay-safe/) (a voice can be copied from as little as 3 seconds of audio; agree a phrase with close family; never share it by text or online) and [Starling Bank](https://www.starlingbank.com/safe-phrases/) (simple but random, easy to remember, different from your passwords, shared in person, changed if it gets out). Read 28 Dec 2026. The conversation script and the practice call are ours.

## What the research changed

| Finding | Source | What we did |
| --- | --- | --- |
| In a US survey of 825 adults, about 60% of them 65 or over, being able to pause a family monitoring tool was the most valued control (94%) | [Berridge and others, 2022](https://thatlab.umd.edu/papers/2022_controlMatters.pdf) | "Keep my practice private", one button, any time |
| The same authors suggest reminding people what is shared, and with whom | As above | The same two lists on the invitation, the hub and the offer |
| Show one topic per screen, a Back link as well as the browser's, words beside icons, and a clear question before anything that can't be undone | [Smashing Magazine](https://smashingmagazine.com/2024/02/guide-designing-older-adults) | The safe word guide, "Back to your family", and the "Remove Mum?" screens |
| Families who share a plan expect to invite, accept, leave and be removed | [Apple Family Sharing](https://apple.com/uk/legal/privacy/data/en/family-sharing) | The same moves here, but nobody sees what anyone else buys or checks |

None of this shows that people will pay for it, or keep paying. Beta families will tell us.

**Different from the plan:** it said the payer sees "last check made". We left that out. Checks are stored with no name on them, on purpose, and a date alone tells a worried son or daughter that something happened.

## Set-up (about 5 minutes)

Do steps 1 to 3 **before** merging. Without them `/family` says "We can't open the door just now" to signed-in people. Everything else works.

1. Supabase, `hookline` project: **SQL Editor → New query**. Paste the whole of `supabase/migrations/20261228150000_family_hub.sql`. **Run**. Expect "Success". It is safe to run again.
2. New query. Paste the whole of `supabase/tests/family_break_in.sql`. **Run**. It makes two pretend families, attacks one from the other, and undoes itself. Expect one row: "All 98 tests passed".
3. New query. Give yourself a plan, with the email you sign in to Hookline with:
   ```sql
   insert into public.paid_plans (user_id, plan)
   select id, 'family' from auth.users where email = lower('YOUR EMAIL HERE')
   on conflict (user_id) do update set plan = 'family', until = null
   returning plan;
   ```
   Expect one row. To take it away: `delete from public.paid_plans;`
4. Nothing to do in Vercel.

## What can be tested before we have our own sign-in emails

- **You:** everything the payer does, and all 10 drills and unlimited checks on the live site.
- **The invitation:** open the link in a private window. You see what an invited person sees, up to signing in.
- **A second person:** only an address in our Supabase team can get a sign-in email (docs/logins.md). To play both parts, add a second address of your own to the team, then remove it afterwards. Don't add a real family member: the team can read the dashboard.
- **Real families:** once the domain and sign-in emails are set up (step 7.2).
