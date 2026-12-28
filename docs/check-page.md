# The Check page (step 2.8)

Files: `app/page.tsx` (shell), `app/check-form.tsx` (the form and result screens), `lib/check-ui.ts` (all the words, share text), `lib/shrink-image.ts` (screenshot shrinking). Tests: `npm run check:ui` (offline).

## Screens

1. **Form**: one paste box, "Add a screenshot", "Check this message". Pasting a copied image into the box also works.
2. **Checking**: "Checking your message… about 5 seconds", over their own message or screenshot with a line of light passing down it (`app/scanning.tsx`). It lasts only as long as the check.
3. **Result**: traffic-light card, red flags (each with its quote), "What to do now", what we read from a screenshot (folded away), **Ask family**, **Check another message**.
   Under those, "Was this right?" with a thumbs up and down (docs/admin.md).
4. **No free check left** (`app/free-limit.tsx`). Signed out with more on offer: "Sign up free", then what to do right now. All used: one line of help, then the plans, then what to do right now in full (Jamal asked for the plans first, 28 Dec 2026).
   Every result and this screen start with "Back to the main page", and the name at the top goes there too (`app/home-link.tsx`).
5. **Problems** show on the form screen, with the message still in the box so trying again is one tap.

| Verdict | Card | Icon |
| --- | --- | --- |
| scam | Red, white text: "This looks like a scam" | Stop sign with a cross |
| suspicious | Amber, black text: "Be careful: this could be a scam" | Warning triangle |
| no_red_flags | Pale green: "No red flags found" + "That doesn't prove it's genuine" | Information "i", never a tick |

Colour is never the only signal: each card also has a word badge and an icon.

## The marked message

On the result, the red flags are shown on the person's own message, which also replaces the folded-away screenshot text.

`lib/highlight.ts` finds the words, `app/marked-message.tsx` draws them. Tests: `npm run check:highlight` (offline).

- Each quoted red flag is highlighted in the person's own message, with a number straight after it. A note with the same number names the sign ("Urgency") and explains it. Tapping the words or the number goes to the note, and "Back to the message" returns. Look-ups mark the link, email address or number they are about.
- It changes how a verdict is shown, never the verdict. The AI prompt and its answer format are the same as before.
- The label comes from the red flag's wording, matched in code. If nothing fits it says "Warning sign". To add or fix a label, edit `KINDS`.
- The marks are drawn once, one after another, within two seconds. After that nothing moves by itself. "Reduce motion" on the person's device turns all of this off.
- Within a message, every kind of sign has its own colour, and signs of the same kind share it. Each kind has a usual colour. If two clash, the later one takes a free colour. Colour is never the only signal: the number and words say the same thing.
- Hidden characters are taken out first, as the checker does (`lib/clean-text.ts`).
- Long unmarked stretches are shortened, with "Show the whole message".
- If no red flag points at particular words (for example, the check failed), the flags are listed on their own and a screenshot's text is folded away, as before. "No red flags found" shows no marked message.

## Rules the page keeps

- Never says "safe" (tested in `check:ui`, including the strings in the component).
- Evidence, advice and transcripts are plain React text. No links, no injected HTML (tested). Phones' auto-linking of numbers and emails is turned off (`format-detection` in `app/layout.tsx`).
- **Ask family** opens the phone's share menu (or copies the text on computers). It shares the verdict, red-flag titles and advice, never the message or the quotes, which could carry the scammer's link or number into a family chat where it becomes tappable.
- Screenshots are redrawn in the browser: long edge at most 2,400 px, JPEG, under 3 MB. This also removes hidden data such as GPS location, and turns iPhone HEIC photos into JPEG where the browser can open them. If the browser can't open the picture, we ask for the text instead.
- The message and result are never kept in the browser. One cookie holds the month and how many free checks were used, and stays up to 400 days (docs/check-api.md). Mention it in the privacy notice (Phase 7).
- Text is at least 18 px (`1rem` = 18 px, grows with the person's own browser setting), buttons at least 56 px tall, high contrast, focus moves to the result heading for screen readers.
- Pre-launch: `noindex` so search engines skip the app. Security headers in `next.config.ts` (no framing, no referrer, camera/mic/location off).

## Known gaps

- No full Content-Security-Policy yet (needs nonces for Next's inline scripts). Later.
- Light mode only. Dark mode comes with the brand colours (7.7).
- People on a shared address (care home, office) share 20 checks an hour.
