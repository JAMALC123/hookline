# The Scam Radar (step 4.4)

A new edition every Monday: three UK scams, the trick behind each one, how to spot it and what to do. Then what's still going round, what's coming up, and one message to send the family.

| Address | What it does |
| --- | --- |
| `/radar` | The newest edition |
| `/radar/2026-12-28` | That week's, at an address that never changes |

**Who reads what:** the rest of the Radar needs a plan, your own or your family's (`lib/radar/access.ts`).

| Part | Without a plan | With one |
| --- | --- | --- |
| First story | All of it | All of it |
| Stories 2 and 3 | The name, the warning and its source, then a locked outline | All of it |
| Still going round, coming up | The names | All of it |
| Message for the family | Yes | Yes |

**The sneak peek** (Jamal asked for it on 29 Dec 2026, to turn free readers into subscribers). The free story shows how good the whole thing is. The others start, then stop. Three rules:

- The warning itself is always free. People pay for how to spot it and what to do, not to find out that a scam exists. The page also points to a free check.
- The locked words never leave the server (`lib/radar/peek.ts`). The grey lines are drawn, the same every time. Nothing is blurred or hidden.
- No pressure: no countdowns, no "last chance". Nobody can pay until Phase 8, so the buttons say "See the plans", and the plans say when they open.

**The feeling it should leave** (Jamal, 29 Dec 2026): "I know exactly the scams going round right now." So each story has its trick in one line, and the Radar ends with "You're up to date", the three tricks again, and the day the next one is due. The row of windows shows it: one for each scam that week, lit when you've read it. Free readers see one lit. "Up to date" always means with this week's Radar. We never say it covers every scam.

**Phase 8:** put the pay buttons in `app/radar/locked.tsx` (`RadarPlans`), in place of "Try Spot the Scam".

A Vercel preview shows all of it, because that's where Jamal reads the draft. A line at the top switches to what free readers see (`?free`).

**The picture:** the radar rises behind the street. It's a chart. Left to right is how a scam reaches you, and the nearer the street, the sooner. The page says all of it in words too.

## How an edition goes out

1. **Monday, about 7am:** a scheduled Claude task reads the sources below, writes `radar/<Monday's date>.json`, adds its two lines to `lib/radar/editions.ts`, runs the checks and opens a pull request.
2. **The preview link is the draft.** Jamal reads it and says what to change in the thread. "A word from Jamal" goes in only if Jamal wrote it.
3. **Merging is publishing.** Nothing goes out without that click. If Monday is missed, the site keeps showing the last edition with its own date on it.

The plan first said Make.com. This is safer and simpler: Make.com would need a key to our database, and there's almost nothing in the patterns table before launch. This way there are no new keys, no new monthly cost, and every edition has a history that can be undone.

## What makes it accurate

Rules the build checks (`lib/radar/rules.ts`). An edition that breaks one can't go live: the build stops and the old site stays up.

- Every fact names its source, and every source has the exact words we rely on, 125 characters at most.
- Every figure and date we give has to be in those words. £800,000 in the source can't become "nearly £1 million".
- Each of the three needs two different publishers, at least one that isn't the news, and something from the last 14 days.
- "Still going round" is 45 days at most, from an official or consumer source. "Coming up" is 60.
- Sources come from a fixed list (`lib/radar/publishers.ts`), and the web address has to match the name.
- Never "safe" (except "safe account" in quotes and "safe word"), no promises, no "millions of people", no blame, no sentence over 24 words.
- Examples are our own, with invented names and `.example` addresses.

**What code can't check** is whether we understood the source. So whoever writes an edition does this, every time:

1. Open every source and read it. A search result or somebody's summary isn't a source.
2. When the draft is finished, open them all again and check each quote and each sentence of ours against the page. On the first edition this second reading caught four things: a warning whose date couldn't be confirmed (dropped), a date that was the article's and not the company's, a claim Which? hadn't made, and a police warning that didn't say how the scammers got in touch.
3. If the source doesn't say it, neither do we. That includes how the scam arrives, where it is and who is behind it.
4. If two sources disagree, say so or leave it out. If there aren't three good stories, use an older one and say when it's from. Never pad.

`npm run radar:verify` opens each source again and looks for our quotes, word for word. It works from a normal connection, such as a Codespace. The cloud session's network blocks most of these sites, so the Monday task reads them with its web tools instead.

## Where to look

Read first, every week:

- [Which? scam alerts](https://www.which.co.uk/news/article/the-latest-scam-alerts-from-which-aBRLy2b02WkC), dated, about one a week
- [Report Fraud news](https://www.reportfraud.police.uk/collection/newsroom) and [City of London Police](https://www.cityoflondon.police.uk/news/city-of-london/news/)
- Police forces: [Northern Ireland](https://www.psni.police.uk/latest-news), [Scotland](https://www.scotland.police.uk), and any force with a warning that week
- [National Trading Standards](https://www.nationaltradingstandards.uk) and [Trading Standards Scotland](https://www.tsscot.co.uk)
- GOV.UK news from HMRC, the Student Loans Company, DWP and DVLA
- [FCA](https://www.fca.org.uk), [Ofcom](https://www.ofcom.org.uk), [NCSC](https://www.ncsc.gov.uk)

Then the news (BBC, The Guardian) for real cases. News is never enough on its own. Sites that collect scam alerts are leads, not sources.

**Choosing the three:** the most likely to reach an ordinary family this week, and three different kinds. Put the one that could cost the most first, because that's the free one. "Coming up" is for dates scammers use: tax returns, student loans, energy bills, holidays, Black Friday.

## The words in an edition

- Names of real companies are fine in the facts, because that's the news. Never in the example.
- `trick` is what's clever about the scam, in one line of 90 characters or fewer. It has to be in the sources, like everything else.
- `{1|words}` in the example marks what sign 1 is about. Marks go 1, 2, 3.
- `drill` is the Spot the Scam drill that practises it, if one fits. `guide` is the worst-day guide for someone who has already paid.
- `share` is what people send on. It has to make sense by itself, with no link: we teach people not to trust links.

## If something is wrong

Fix the file, add a line to `changes` with the date and what changed, and merge. It shows near the top of the page. Don't correct quietly.

## The weekly email

Made from the same file as the page (`lib/radar/email.ts`), so the two never disagree. See it with `npm run radar:email`, or `npm run radar:email -- free`.

**It isn't sent anywhere yet.** It needs our own domain (step 7.2), people who have ticked a clear box to get it, and the sending job. Rules it already keeps, checked by the tests:

- Every link goes to our own site. It also tells people they can type our address instead.
- A link to stop in every email. No pictures, no forms, nothing that counts who opened it.
- Free readers' emails have the same sneak peek as the page.

Still to build with the domain: the box to tick, one-press stop, the sending job, and who we are and how to reach us at the bottom, which UK email marketing rules ask for. Check the [ICO's guide](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/) then.

## Tests

`npm run check:radar`, offline. It breaks a good edition in more than 30 ways and checks each one is caught, that nothing locked is on a free reader's page, in their email or in browser code, and the email rules above.

To see the whole page on your own machine: `RADAR_UNLOCK=1 npm run dev`. That switch does nothing on the live site.
