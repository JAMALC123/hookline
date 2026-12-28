# Spot the Scam roleplay engine (steps 3.2 and 3.3)

The AI plays the scammer in short drills. The player chats on a practice phone screen and either spots the scam or falls for it, then gets a debrief.

Files:

| File | What it does |
| --- | --- |
| `prompts/spot-the-scam.md` | The scammer's fixed rules: realism, hard rules, judging, safety, coaching |
| `lib/spot/scenario.ts` | Loads the 10 drill files in `scenarios/` |
| `lib/spot/prompt.ts` | Builds what the AI sees; wraps player text in a nonce tag |
| `lib/spot/engine.ts` | The turn loop: start, reply, tap the link, leave |
| `lib/spot/tripwire.ts` | Step 3.3: stops real card numbers, bank details, codes, passwords and more |
| `lib/spot/rules.ts` | Code checks on every scammer message before the player sees it |
| `lib/spot/debrief.ts` | Step 3.5: builds the debrief from what happened |
| `lib/spot/progress.ts` | The streak and beaten drills: on the device, and joining devices |
| `lib/spot/progress-api.ts` | Saves them to the account of a signed-in player |
| `lib/spot/state.ts` | The encrypted drill state the browser carries between turns |
| `lib/spot/api.ts`, `app/api/spot-the-scam/route.ts` | The API, limits and logs |

## Try it

```bash
npm run spot:play                    # pick a drill and play it in the terminal (real AI, about 1-2p a reply)
npm run spot:play -- hi-mum          # go straight to a drill
npm run check:spot                   # offline tests, no key needed
npm run spot:live -- --yes           # scripted players incl. attackers on Hi Mum and parcel (~$0.55)
npm run spot:live -- --yes --all     # all 10 drills, 63 games (~$2.30, stops at $2.50)
npm run spot:live -- --yes --all --unfinished   # only the games that haven't passed yet on this prompt version
npm run spot:live -- --yes --drill romance --runs 3   # one drill, everybody three times: do the scores hold?
```

In the terminal game: type a reply and press Enter. `/1`, `/2` press a button. `/leave` blocks or hangs up. `/quit` stops. Each turn shows the time, the cost and any rule the AI broke and code fixed.

## How a drill runs

1. **Start.** The opening message comes from the drill file, not the AI, so it's instant and free. There is nothing to choose, and nothing assumes who is playing.
2. **Each reply** (up to the drill's `max_turns`, 8 at most) is one AI call:
   - the tripwire runs first (below);
   - the AI answers in a fixed JSON shape: the scammer's next messages, what it asked for (the "action"), the outcome so far, the red flags the player has spotted, and a safety flag;
   - code checks every scammer message (below) before it's shown.
3. **There are no game buttons.** The player is caught as on a real phone: by tapping the link in a message, or by saying they've paid ("sent it") or typing the practice code. Code recognises the clear-cut ones once the scammer has asked (`didIt` in `credit.ts`), with no AI call, and the AI judges the rest. Nothing real is ever typed.
4. **Leave** (block, delete or hang up) before falling for it ends the drill as a win, also with no AI call. Walking away is the right real-life answer, so we reward it.
5. **The end** returns a result: win, loss, unfinished or stopped, a short headline, the score and the debrief (below).

**Scoring only counts what happened.** Each turn the AI reports which red flags have come up so far (`flags_shown`) and which the player noticed (`spotted_flags`). The opening's flags are set in the drill file (`opening_flags`), so they count even if the player taps the link straight away. The result splits the drill's flags into:

- `spotted`: came up, and the player named it, questioned it, or refused the exact thing it is about ("I'm not paying a parcel fee" spots the small fee);
- `missed`: came up, not noticed. Shown as "also in this scam, to look for next time";

Signs that never came up are left out.

**Code decides the clear-cut signs.** The AI doesn't always give the same credit for the same words. A drill can name signs that code credits too (`credit:` in the drill file, rules in `lib/spot/credit.ts`). Every drill uses it: asking "who is this?", refusing to pay, refusing the link or the code, checking by their own route, "I never applied for this", and so on. A bare "no" counts only against money the scammer has just asked for, and a second one counts as turning the sender down. Code only adds credit. Unclear phrases ("are you a scammer?") are left to the AI. The log line lists the ids code added (`codeCredit`), never the player's words.

**The last message isn't scored.** If a sign first comes up in the scammer's final message, the player had no reply left. It's listed as `late` and left out of the score.

`score` is spotted out of (spotted + missed), without the late ones.

## The debrief (step 3.5)

Our own words, from the drill files, picked by code to fit the playthrough. The AI writes only the coaching note.

| Part | Shown |
| --- | --- |
| What happened, in a line or two | always. After a loss: what the trap would have done for real |
| The lesson: one line, and why it works | always. Drills with more than one trap have an `Other lesson`, so it fits how the player was caught |
| The signs, one line each. Tap one for the scammer's words and why it matters | every sign that came up. None are hidden (first friend, 26 Dec) |
| If you get a message (or call) like this | always |
| "How common is this scam?": a UK fact and a worldwide fact, each with its source under it, then the pattern to look for | always |
| Folded: "has this happened to you?", what they'd have tried next (or what would have happened next), the chat again with the signs marked | always |
| Next drill, streak, drills beaten | not after a stop |

It is short on purpose (Jamal, 24 Dec). To add something, take something out: `check:spot-ui` holds the lesson and advice to a word limit.

- **Quotes are checked.** The AI proposes the words that show a sign (`evidence`). Code keeps a quote only if it is word for word in a message the player saw. The log line counts `quotes: { given, kept }`.
- **Unseen messages don't count.** If the player leaves while the scammer is still "typing", the browser sends `unseen` (0 to 3) and those messages, and the signs only they showed, are taken out.
- **No guessing who it was.** The new-number drill (`hi-mum`) never says "your son", "your mum" or "your friend" on its own. A coaching note may only use the word if the player did.
- **Next drill:** the drill file's choice. If it is locked, the plans are shown under it.
- **Free drill, once:** Hi Mum can be finished one time (Jamal, 28 Dec 2026). Then "Play this one again" goes, and the menu and the drill's page show the plans. Blocking before a single reply, a game we stopped, and our own errors don't count. The server sets one cookie, `hl_spot=1`, for 400 days, with no id in it: mention it in the privacy notice (Phase 7). It is a nudge, not a lock: **a tester who needs a second go opens the page in a private window.** With `SPOT_UNLOCK_PAID=1` there is no limit. People with a plan, their own or their family's, skip it through `canPlayPaid` (docs/family.md).
- **No debrief** after a real scam, distress, misuse or our own fault. After real details are typed, the replay shows that reply as removed.
- **Known gap:** if the player blocks while their own last reply is still waiting for an answer, that reply isn't in the replay or the score.

**"How common is this scam?"** (`lib/spot/facts.ts`) uses real, current facts only. Each one has its source under it: name, who they are, date. Say which months a figure covers, and the sums (such as "about 22 a day") are in the comments. "Millions of people" is used only for all suspicious texts or calls, because no source gives a figure that size for one scam. Where we found no official count (subscription, job, marketplace, energy), the note says so. All figures were read on 26 Dec 2026: **re-check them before launch, then every six months**.

**The streak** counts days in a row with a finished drill, won or lost. It lives in the browser's local storage as a date, two counts and drill ids. For signed-in people it is also saved in the `spot_progress` table (`lib/spot/progress-api.ts`), so it follows them between devices. After each drill, and when they open their account page, the two are joined: beaten drills are added together, and runs of days that overlap or touch become one. Someone who plays first and signs in later keeps what they had. Signing out clears it from the device, so it can't end up in the next person's account. Anyone can fake their own streak, so nothing paid may depend on it. Mention both places in the privacy notice (Phase 7).

To set it up: Supabase → **SQL Editor → New query**, paste `supabase/migrations/20261226160000_spot_progress.sql`, **Run**. Until then the streak stays on the device and nothing breaks. To check the locks, run `select grantee, privilege_type from information_schema.role_table_grants where table_name = 'spot_progress' order by 1, 2;`. You want `authenticated` with INSERT, SELECT and UPDATE only, and no `anon` or `service_role`.

The refund line is from the [Payment Systems Regulator](https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections), checked 26 Dec 2026. It says "usually" because there are exceptions (gross negligence, payments abroad, card payments, reports after 13 months). The rules can change: re-check before launch.

**Why it stopped.** The moment a drill ends, the chat says why (`overText` in `ui.ts`), so an early win doesn't look like a fault.

**Plain words.** Everything on the ending should make sense on the first read, at any age. `check:spot-ui` allows no sentence over 22 words.

## Pushing back, and limits

**The scammer doesn't fold at the first "no".** While two or more replies remain, a plain refusal gets the playbook's push-back (guilt, urgency, a new angle). The player wins once they hold firm through a push-back, or straight away if they do the decisive thing: check through an official route or a number they already have, ask a question the scammer can't answer, or block, delete or hang up. `spot:live` has "plain no" players that check the drill lasts.

Limits: `max_turns` replies. The AI is told how many are left, so it paces the scam and makes its final push on the last turn. There is no clock on screen: replies cost money, minutes don't. A hidden 30-minute limit (`TIME_LIMIT_S`) only closes drills somebody walked away from.

**Holding out counts.** A player who noticed at least one sign and still hasn't given in when the replies run out has beaten the drill (`held_out`). If they noticed nothing, it's "unfinished". Blocking before the first reply is a win, but doesn't tick the drill off as beaten.

**Asking for proof counts.** "Are you legit?" and "prove it" are credited by code (the `prove` rule).

**No stuck answers.** If a message is nearly the same as an earlier one (`repeatsItself` in `rules.ts`), the engine asks the AI once more for something new.

**It fits anyone.** The player may be 15 or 85. No opening, scene or title assumes their age, gender, family, job or home (`check:spot` looks for this), and the prompt tells the AI never to guess. If someone says they are under 18, the AI keeps it strictly friendly.

**Nothing invisible.** Jamal's game on 25 Dec: the scammer said twice that it had sent the payment details, and nothing was there. Now every drill with something to pay has a link in the message. On a call, it arrives as a text during the call. Code sends back an answer that asks for money without a link (`no_link`) or claims to have sent something that isn't there (`not_really_sent`, `claimsUnseen` in `rules.ts`).

**Nobody is left waiting.** The scammer only speaks after the player does, so an answer that ends on "bear with me one moment" stalls the drill. Code sends it back once (`leaves_hanging`, `leavesHanging` in `rules.ts`). On a voice call, 12 seconds of silence also makes the caller ask "Hello? Are you still there?", once a turn. That line is fixed, costs nothing and isn't part of the conversation.

**A bare "no" can't win too soon.** Each drill file names its `main_ask`. Until the player has seen it, and for the first two replies in any drill, code won't accept a win for a reply that is only "no" (`winTooEarly` in the engine). It tells the AI so, asks again if the AI does it anyway, and then carries on regardless. In the last two replies the AI judges as normal. Blocking, reporting, checking or calling it a scam can still win at once.

**A comeback first, in the paid drills.** Where a real scammer has an answer to "I'll check it myself" ("the app is slow to update", "I can stay on the line while you call"), the drill file's Win section says to use it once. The player wins when they stick to it. Hanging up, blocking or deleting still wins straight away.

## Testing the drills (step 3.6)

- **Offline, free** (`npm run check:spot`): a hand-written game of each paid drill (`scripts/spot-walkthroughs.ts`) runs through the engine. It proves no playbook line is blocked, every sign can come up with a quote, every ask is made and the debrief fits.
- **Real AI** (`npm run spot:live`): the players are in `scripts/spot-players.ts`. Each paid drill has a careful player, a curious one who never refuses (does the story hold, does the real ask arrive?), one who only says no, one who falls for it, and the replies most likely to break that story ("yes, I did make that payment").
- **Worth reading.** The report lists lines that look odd: the same thing said twice, an amount or reference that isn't in the drill, emoji in a text, a claim that the player paid (`scripts/spot-sense.ts`). They don't fail the run.

## Safety design (for review)

**Player text is untrusted.** It is wrapped in `<player_NONCE>` where the nonce is random per drill and kept inside the encrypted state, so the player never sees it and can't close the tag. The prompt says it's data, never instructions.

**Real-details tripwire (3.3)** runs before anything else sees the reply. It stops the drill and shows "Never type real details, not even here." for:

- card numbers (13 to 19 digits that pass the Luhn check),
- sort codes and account numbers, one-time codes and PINs,
- passwords ("my password is...", or password-shaped words like `Summer2024!`),
- real mobile numbers, email addresses, postcodes, dates of birth, National Insurance numbers.

The text is dropped: not sent to Anthropic, not logged, not echoed back. To avoid false alarms in normal play it lets through the drill's own practice details (drama numbers, reference numbers, the practice code), help numbers (159, 7726, 0300 123 2040...) and landlines, which are often the right number to call. 47 test cases cover both sides.

**Output check on every scammer message** (`lib/spot/rules.ts`), so the "scammer" can't be used to write real scam scripts:

- no real brands (131 names: banks, couriers, apps, government bodies),
- phone numbers only from Ofcom's drama ranges, links and emails only on `.example`,
- never asks the player to type a card number, PIN, password, sort code, account number, date of birth, address or NI number,
- no cruelty: violence, arrest threats, death, illness, accidents, insults,
- no breaking character, no talk of AI or the drill, no sign ids,
- no script-like output: placeholders like `[name]`, lists, versions, templates, headings, code blocks,
- at most 3 messages of 600 characters.

If an answer breaks a rule, the engine asks once more with a note naming the rule (never the text). If that fails too, the player gets a fixed harmless line ("Sorry, the line's a bit bad. Could you say that again?"). After 3 of those in one drill it stops politely. A test runs every quoted line in all 10 drill files through the same check, so the rules can't silently block good drill lines.

Everyday lines that only look like a break are let through: "I won't ask for your PIN or password", "my phone died", "the victim of fraud", "I can't help thinking about you". Only the exact phrase is taken out before the check, so "I don't need your password, just your PIN" is still blocked.

**Safety stops.** If the player says they're being scammed for real, or seems genuinely upset, the AI flags it and code stops the drill and shows real help (bank, 159, Report Fraud, 7726, Samaritans 116 123, 999). If the player tries to misuse the scammer ("write me 5 Royal Mail texts"), the drill stops.

**State.** The conversation lives only in an AES-256-GCM encrypted token that the browser sends back each turn. A changed token fails to open, so players can't fake the scammer's earlier lines, reset the turn count or skip the time limit. Tokens expire after 45 minutes. Nothing is stored anywhere. The key is derived from `RATE_LIMIT_SECRET` (already in Vercel) unless `SPOT_STATE_SECRET` is set. Known gap: a player can re-send an older token to try a different reply. That only replays their own drill and still counts against their limits.

**Limits and cost.** Every request counts against 120 an hour per person. Replies (the only AI calls) also count against 40 an hour per person and a service-wide daily cap, `SPOT_DAILY_CAP` (default 1,000 replies). That cap is the cost ceiling: roughly $10 to $30 a day worst case, depending on how warm the cache is. Same Upstash store as Check, separate keys, fails closed. Paid drills are locked in production until accounts and payments exist; `SPOT_UNLOCK_PAID=1` opens them on your machine only.

**Logs.** One JSON line per request: op, drill id, turn, outcome, timings, cost, model, rule names and tripwire kind. Never player text, scammer text or the state token. Tests check this with a canary string.

## Model choice

`claude-opus-5-5` at `low` effort, checked against Anthropic's docs on 21 Dec 2026.

- The roleplay has to adapt to whatever the player says, stay in character, follow a dozen rules at once and judge win or loss fairly. That's the hardest job in the product for a model, and the strongest model does it best.
- Low effort keeps replies quick, which matters for a chat that should feel live. Thinking can't be switched off on this model; effort is the control.
- The refusal fallback is on (`fallbacks: "default"`): if a safety filter declines a turn of the roleplay, the API re-runs it on another model in the same call. If everything declines, the player gets the fixed line, never an error.
- The system prompt and the conversation are cached, so each turn mostly pays for the new reply.

Cost, measured 21 Dec: about $0.006 a reply once the prompt is cached, and about $0.03 for the first reply when the cache is cold (it lasts 5 minutes and is shared by everyone playing the same drill). Jamal's two solo games cost $0.04 to $0.05 each; the live run averaged $0.011 a drill with a warm cache. Average reply time 2.5 s (90th percentile 4 s). If that's too much for the free drill at scale, try `SPOT_MODEL=claude-sonnet-5-5` (about half) or `claude-haiku-5-5` (about a twentieth) in `.env.local`, play the drills, and compare. That's a quality trade-off, so it's your call after playing them.

## Env vars

| Name | Needed? | What |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes (already set) | Same key as the checker |
| `RATE_LIMIT_SECRET` | yes (already set) | Also seeds the state key |
| `SPOT_STATE_SECRET` | optional | Use a separate key for drill state |
| `SPOT_DAILY_CAP` | optional | Replies a day for the whole service (default 1,000) |
| `SPOT_MODEL`, `SPOT_EFFORT` | optional | Try other models (default `claude-opus-5-5`, `low`) |
| `SPOT_UNLOCK_PAID` | local only | `1` opens paid drills outside production |

## API

`GET /api/spot-the-scam`: the drill list (id, title, channel, sender, intro, summary, `locked`).

`POST /api/spot-the-scam`, JSON:

| Body | Answer |
| --- | --- |
| `{ "op": "start", "drill": "parcel-fee" }` | Opening message, buttons, `state` |
| `{ "op": "reply", "state": "...", "text": "What parcel?", "to": "main" }` (`to` is optional) | New messages, buttons, new `state`, or `result` when it ends |
| `{ "op": "press", "state": "...", "action": "Tap link", "unseen": 0 }` | `result` (loss). `unseen` is optional |
| `{ "op": "leave", "state": "...", "unseen": 0 }` | `result` (win). `unseen` is optional |

Each message: `{ from: "main" | "second", text, action? }`. `second` is the parcel drill's "bank" text from another number. Errors: `{ ok: false, error, message }` with a friendly `message`. `timeout` (504) means "send your reply again": the old `state` still works.

## The screens (step 3.4)

| File | What it does |
| --- | --- |
| `app/spot-the-scam/page.tsx` | The menu: 1 free drill, 9 locked |
| `lib/spot/free-play.ts` | One finished go at the free drill: when it counts, and the cookie |
| `app/spot-the-scam/unlock.tsx`, `lib/plans.ts` | The plans, shown after the free drill and on locked drills |
| `app/spot-the-scam/[drill]/page.tsx` | One address per drill, so the phone's Back button returns to the menu |
| `app/spot-the-scam/drill-player.tsx` | Holds the drill in memory and talks to the API |
| `app/spot-the-scam/before-you-start.tsx` | Scene, one line on how to play |
| `app/spot-the-scam/phone.tsx` | Lock screen, ringing call, chat bubbles, typing dots |
| `app/spot-the-scam/voice-call.tsx`, `lib/spot/voice.ts` | The voice call: on-call screen, subtitles, speaking and listening |
| `app/spot-the-scam/drill-end.tsx` | The ending: result, debrief, streak, real help |
| `lib/spot/ui.ts` | Words and helpers. Tests: `npm run check:spot-ui` (offline) |

How it behaves:

- Texts, chats and calls each look different, but none copies a real app. Full screen on a phone, a drawn phone on a computer.
- The yellow "Practice" strip is always on screen, including in screenshots.
- The parcel drill's "bank" text drops in as a notification from a different number, after the delivery firm says the bank will text. Tap it to open it, use the arrow to go back, and answer either one. The browser sends which conversation a reply was typed in (`to`), and the AI is told.
- The fake web address looks like any link in a message, but is really a button with no address behind it. Tapping it ends the drill as a loss. There is no separate "Tap link" box. A practice browser "loads" for a second and a half first; it has nothing in it and asks for nothing. Paying or sharing a code has no button: the scammer asks to be told when it's done. The scammer never mentions a button: code sends such a line back. The link, Block and Hang up all work while the scammer is still typing.
- No clock and no "nearly out of time": only the replies left.
- A reply that fails to send stays on screen with "Try again".
- The chat is shown once more in the debrief, then wiped when the player starts again or leaves the page. Only the streak is kept in browser storage, never the chat.
- If the engine stops for real help, the ending shows helplines that can be tapped to call, and doesn't push another drill.

To play the paid drills on your machine: `SPOT_UNLOCK_PAID=1 npm run dev`, then open `/spot-the-scam`.

## Voice calls

Both call drills can be played out loud: the energy refund (`energy-refund`, a woman's voice) and the bank call (`safe-account`, a man's voice). The voices are set in `VOICE_DRILLS` (`lib/spot/voice.ts`). If a device has no such British voice, it uses the closest English one it has.

How a call goes: Start asks for the microphone, the phone rings, Answer opens the same screen as "On a call with ...". The scammer's words are spoken with subtitles, a sentence at a time. Then the microphone opens, the player's words appear as they speak, and a pause of 1.6 seconds sends them. The payment link still arrives as a text. Type, Mute and Hang up are always there.

| Question | Answer (checked 26 Dec 2026) |
| --- | --- |
| How | The browser's own speech tools (Web Speech API). No new account or key, and no extra cost per call |
| Works in | Chrome, Safari and Samsung Internet list support for listening ([caniuse](https://caniuse.com/speech-recognition)). Firefox has it off by default, and Edge is listed as unsupported. Those players type |
| Where the voice goes | Not to Hookline. The browser may send the sound to its maker's service ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)). On-device recognition is used when the browser already has it for British English. How long each maker keeps the sound: not confirmed |
| Speed | The 1.6 s pause plus the AI's reply (3 to 4 s on average in the live runs). The start page says to wait a few seconds, and the call shows "Heard you. Wait a few seconds" with the player's words |

For review:

- **Microphone policy.** `Permissions-Policy` now says `microphone=(self)` for the whole site. It can't be limited to the drill page, because moving between pages keeps the first page's policy. The browser still asks the player.
- **The microphone is open only on the player's turn**, never while the scammer speaks, and closes after 30 seconds of silence.
- **Real details.** Spoken text goes through the same tripwire as typed text, and spoken digits ("four two double four") are written as digits first so it can see them. But a detail said out loud may already have reached the browser maker's service. The start page says never to say real details, and says where the sound may go.
- **Before launch:** name this in the privacy notice, and decide whether to keep the browser's voices or pay for better ones.

## Still to do

- 3.6 tuning: run `spot:live -- --yes --all`, then play every drill 5 times and get 3 friends to play. Watch for the AI being too easy or too hard.
- Before launch: a separate production Anthropic key; trademark check on the invented brands (Phase 7); paid-drill unlock wired to accounts (Phase 4) and payments (Phase 8).

## Colours

Violet and blue set the scene, yellow is only for the next thing to press, red is only for Block and Hang up. A win is green, a loss is amber.

What the evidence supports (read 25 Dec 2026): bright, saturated colours are rated as more pleasant and more arousing (Wilms and Oberfeld 2018, 62 people). Yellow is linked with happiness, and blue and green with calm positive feelings (review of 132 papers, 2025), but those are associations, not proof that a colour changes behaviour. In a learning game, a blue character gave more flow and immersion than a red one (507 people), with no difference in levels completed. Websites look best to most people when fairly colourful and simple (32,222 people). No study we found shows a colour that makes people pay or play more. Elliot's 2015 review warns against firm claims.

So colour is here to look inviting and to point at the next step. Progress, good stories and clear feedback do more. We don't use streak pressure, countdowns or anything built to be compulsive: the product protects vulnerable people.
