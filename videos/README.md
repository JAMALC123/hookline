# The videos

Cartoon videos about Hookline, made entirely in code: the drawings, the movement, the music and the sounds. The voices are
computer voices. Nobody drawn or heard is a real person, and no line is a customer's quote.

Finished videos don't live in git (they're big). They're in the project's files.

| Film | What it's for |
| --- | --- |
| `01-hook` | The main one: what Hookline is. Upright and widescreen |
| `02-check` | The message checker: one scam text, taken apart |
| `03-spot-the-scam` | The practice drills |
| `04-safe-word` | The family plan and the family safe word |
| `05-radar` | Scam Radar |
| `06-been-scammed` | The free help after a scam |
| `07-magic-trick` | Why Hookline is different |
| `08-whats-in-it` | What's free, what each plan costs, what's coming later |
| `09` to `12` | "Learn the trick": one scam, one lesson, about 30 seconds |

## Make one

```
./setup.sh                 # once, on a new machine: fetches the voice and the instruments
./make.sh 01-hook          # upright, 1080 x 1920
./make.sh 01-hook --wide   # widescreen, 1920 x 1080 (only 01-hook is laid out for it so far)
```

The video lands in `out/<film>/`. It takes about a minute and costs nothing: no AI service is called.

To look at a film without making it, `node render.mjs 01-hook --sheet auto` puts stills on one page.

## Change the name, the address or the launch date

They're in `brand.json`. Change them there and make every film again. Films call us "Hookline" in the script, and the kit swaps it.
If the new name is said oddly, set how to say it with `{Shown|spoken}` in the script.

## Before you post, or change a script

- Prices come from `lib/plans.ts`, the drills from `scenarios/`, the after-a-scam steps from `lib/worst-day.ts`. If one of those
  changes, films 04, 06, 08 and 11 may be wrong.
- Film 05 shows stories from the Scam Radar edition of 28 December 2026.
- Anything not built yet says "Coming later" on screen (film 08). When it's built, take the label off.
- Invented brands only, `.example` links, and phone numbers from Ofcom's ranges for drama (020 7946 0xxx).
- Never say a message is "safe". The only "safe account" is the scammer's phrase, in quotation marks.
- No accuracy figures, no reviews, no promise of a refund.
- Yellow is only for the button to press next. Red and green are only for verdicts and the answer to "is it a scam".

## How a film works

A film is a file in `films/`: `lines` is the script and `build(S)` is what's on screen. The voice is made first, and it says when
each word is spoken, so pictures can wait for a word: `S.at("bank", "parcel")` is the moment "parcel" is said in the line `bank`.

- `kit/art.js` draws people, the street and the Angler (the scammer). Every pose is a set of numbers, so anything can move.
- `kit/sets.js` has rooms, rooftops, the family's house and the radar. `kit/stage.js` has scenes, phones, captions and endings.
- `sound/` has the voice, the music (written for these films) and every sound effect (made from scratch).

In a script, `{159|one five nine}` shows one thing and says another, `*word*` picks out a word in the captions, and ` / ` starts a new caption.

## Licences

Voice: Kokoro-82M, Apache 2.0. Instruments: MuseScore General, MIT. Movement: GSAP, its standard no-charge licence.
Lettering: Atkinson Hyperlegible Next, SIL Open Font Licence.
