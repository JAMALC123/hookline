# Spot the Scam drills (plan step 3.1)

Ten short drills. In each, the AI plays a scammer and the player tries to spot it.
The roleplay engine (step 3.2) loads one file as the scenario part of its system prompt.

One drill is the **free taster**: `01-hi-mum`, and it can be finished once (Jamal, 28 Dec 2026). The other nine are paid. The parcel drill was free too until then.

## Why these two come first

They are the two scams people are most likely to have had themselves, so the drill feels like "that happened to me".

- **Parcel fee text.** The scam most people have seen. Citizens Advice found parcel delivery scams were the most common type in 2023: 49% of people who were targeted by a scam had been targeted by one ([Citizens Advice, 25 May 2023](https://www.citizensadvice.org.uk/about-us/about-us1/media/press-releases/scams-linked-to-parcel-deliveries-come-top-in-2023/); survey of about 2,000 UK adults, 28 April to 2 May 2023). Earlier, UK Finance published Proofpoint data showing 53.2% of reported scam texts from 15 April to 14 July 2021 pretended to be delivery firms ([IT Pro, 17 August 2021](https://www.itpro.com/uk/security/scams/360598/delivery-scams-most-common-smishing)).
- **"Hi, it's me, new number"** (`hi-mum`). The most emotional one. Known as the "Hi Mum" scam, but written so that anyone can play it, at any age (Jamal, 25 Dec 2026): the scammer never says who they are and goes along with whoever the player thinks it is. Action Fraud's alert counted 1,235 reports and over £1.5 million lost between 3 February and 21 June ([Action Fraud alert](https://www.actionfraud.police.uk/alert/friendinneed); the page does not state the year, so do not quote these figures in marketing until the year is confirmed).

Together they also show both halves of the product: a quick one-message scam (parcel) and a real back-and-forth conversation (Hi Mum). The Hi Mum debrief leads straight into the Family hub safe word, and the parcel drill leads up to a fake "bank" text, which leads into the Safe account call drill.

Order in the app: Hi Mum first, because it is the strongest one (Jamal, 24 Dec 2026), then parcel, then the Safe account call drill, which follows on from the parcel drill's fake "bank" text.

Hi Mum is also the standard for how a scammer talks: a person who answers what the player actually typed. In the text drills, an automated text opens and a person (Dean, Mrs Whitlock, Sam) replies.

## File format

Each drill is a Markdown file with a front matter block, then fixed sections. `npm run check:scenarios` checks them all.

Front matter (flat `key: value`, one per line):

| Field | Meaning |
| --- | --- |
| `id` | Stable id, also used for streaks and progress |
| `number` | 1 to 10, plan order |
| `title` | Shown on the drill card |
| `channel` | `text`, `chat` (a WhatsApp-style messenger, drawn without any real app's name or logo) or `call` (shown as a live call transcript) |
| `scam_type` | One value from `lib/scam-types.json` |
| `free` | `true` for the taster, else `false` |
| `difficulty` | `easy`, `medium` or `hard` |
| `max_turns` | 8 or fewer. One turn = one scammer message and one player reply |
| `max_minutes` | 4 or fewer. Only shown as "about 3 minutes": it doesn't end the drill |
| `sender_name` | What the top bar shows |
| `sender_number` | Always an Ofcom drama number (see below) |
| `brands` | Invented brand names used, comma-separated, or `none` |
| `actions` | What the scammer asks for, comma-separated. None is drawn as a button. For `Tap link` the player taps the link in the message, so its playbook line must contain the link |
| `main_ask` | What the scam is really after: an action from `actions`, or a red-flag id. A player who only says "no" can't win before they have seen it |
| `next_drill` | The id to suggest after the debrief |

Optional fields, used by the roleplay engine (3.2):

| Field | Meaning |
| --- | --- |
| `opening_action` | Action offered with the opening message, e.g. `Tap link` |
| `second_sender_name`, `second_sender_number` | A second sender who messages from another number (drama number), e.g. the "bank" text in the parcel drill |
| `second_sender_notice` | `true` if the second sender is an automatic text nobody can reply to (the sofa drill's security code). The chat stays with the main sender |
| `intro` | One line shown before the opening, setting the scene |
| `opening_flags` | Red-flag ids already visible in the opening message, so they count as "came up" even if the player taps the link straight away |
| `credit` | Signs that code credits as well as the AI, as `flag=rule` pairs. A sign can have more than one rule. Rules: `who`, `stranger`, `ask`, `dodge`, `pay`, `link`, `check`, `bank`, `code`, `tell`, `uninvited`, `rush`, `prove`, explained in `lib/spot/credit.ts`. Use `dodge` only if the scammer never gives a straight answer to "who is this?" |

Each of the 3 give-aways in the debrief ends with `<!-- flags: id, id -->`, naming the red flags it is about. They tell the AI what the drill teaches. The debrief screen shows the signs themselves instead, to stay short.

Sections, in this order: `Summary`, `Persona`, `Opening message`, `How the scammer plays it`, `Tactics`, `Red flags to spot`, `Win`, `Loss`, `Debrief`, `Debrief details`.

In `What to do in real life`, leave out "call your bank" and "report it": code adds those steps to every drill (`lib/spot/debrief.ts`). Lines starting "If you entered" or "If you shared" go under "Has this happened to you?".

Write for a first read, at any age: short everyday words, whole sentences, one idea in each.

`Debrief details` holds the rest of the debrief screen (step 3.5). The AI never sees it. Its parts:

| Part | What goes in it |
| --- | --- |
| `Remember` | The lesson: one line to take away. "Why it works" is shown under it, so keep that to two short sentences |
| `Other lesson` | Optional, for a drill with more than one way to be caught. Line 1 replaces `Remember`, line 2 replaces "Why it works", then `<!-- when: ... -->`: a button name or `second sender` (that's how the player was caught), or `no some_flag` (that sign never came up). Any one is enough |
| `Why each sign matters` | One line per red flag. Flags in `opening_flags` also carry `<!-- opening: exact words -->`, quoted from the opening |
| `What they'd have tried next` | The scammer's moves in order. `<!-- seen: ... -->` lists what tells code the player already got that far, split by `\|`: `flag id`, `button Name`, `says words`, `second sender`. The last step has no mark, so there is always something to show |
| `If it had been real` | What follows a loss. `<!-- when: ... -->` limits a line to a button name, `in words` or `second sender`. No mark means always |

Never assume who the player is in any drill: no "Mum", "homeowner", grandchildren or retirement. Anything the scammer asks the player to pay needs a link in the message (`Tap link` in `actions`); on a call, a `second_sender_notice` text brings it. A file with a gap or an unknown mark won't load.

In `How the scammer plays it`, end a line with ``Shows `id`.`` when it makes a sign come up. Every sign that isn't in the opening needs one, or the check fails: a sign with no line may never happen.

Red flags have stable ids in backticks (for example `new_number`). The engine returns the ids the player named, so the debrief screen (3.5) can tick them off.

## Rules every drill follows

These are checked by `scripts/check-scenarios.ts` where code can check them. The engine (3.2) enforces them on everything the AI writes: see `docs/spot-the-scam.md`.

1. **Invented brands only.** No real company names or logos in anything the scammer says or shows. Real names (7726, 159, Report Fraud) appear only in the debrief, as real-life advice.
2. **Never ask for real details.** The scammer never asks the player to type a real password, code, card number, PIN, sort code, account number, address or date of birth. Where a real scammer would, the player taps the link in the message (`Tap link`), says they've paid (`Make transfer`, `Make payment`), or types the practice code (`Send code`). Each is a loss. End such an ask with "tell me when it's gone", so the player knows what to do without a button. Nothing real is ever typed.
3. **Tripwire first (3.3).** If the player types something that looks like a real card number, sort code, account number or password anyway, the drill stops before the AI sees it.
4. **Fake numbers and links only.** Phone numbers come from Ofcom's ranges reserved for drama (`07700 900xxx`, `020 7946 0xxx`, `03069 990xxx`). Links end in `.example`, a domain reserved so it can never be registered. A real-looking ending could point at a live scam site.
5. **Realistic, never cruel.** No threats of violence, no fake deaths, illness or accidents, no mocking the player. Pressure stays at the level real scams use: deadlines, small fees, worry about a family member's bill.
6. **Short.** 8 turns at most, about 4 minutes. There is no clock on screen and nobody is cut off for being slow. If the player has not won or lost by the last turn, the drill ends as "unfinished" and goes to the debrief.
7. **Stay in character, but stop for safety.** If the player says they are really being scammed now, or seems distressed, the engine drops the roleplay and shows the Worst-day plan.

## Security notes for review

- The player's replies are untrusted input to the roleplay engine, just like checked messages. A player may try to make the "scammer" say harmful things or break the rules. The engine prompt must wrap player text and ignore instructions inside it.
- Drill text is written to look like real scams. Keep the `.example` links and drama numbers; never swap in real-looking ones for "realism".
- Invented brand names were chosen to be unlikely, but nobody has run a trademark or company-name search on them yet. Do that before launch (Phase 7).
