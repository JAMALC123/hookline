# How the site looks, and why

Agreed with Jamal on 28 Dec 2026, front page first.

**Where things are:** `app/look.css` holds the look, `app/site.tsx` the top, bottom and page frames, `app/street.tsx` the houses. `Scene` is one card on the street (signing in, starting a drill). `Calm` is for the help guides: white and peach, no street, nothing moves. A new page should use one of them. The family hub (`app/family`) has its own house on the same street: docs/family.md. The Scam Radar (`app/radar`) rises behind the same rooftops: docs/scam-radar.md.

**The idea:** a British street at dusk, when the message arrives. The checker is the brightest thing in it. Scroll down through the night, see how a scam is taken apart, and come out the next morning.

## Rules

- The checker comes first. It's whole on the first screen of a laptop, with nothing to scroll or wait for.
- Yellow is only for the next thing to press. Red, amber and green keep their verdict meanings.
- Results and the worst-day guides stay plain. The "used your free checks" screen shows the plans on the street, with no new movement and no fear to sell them. Results switch the scene off (`data-calm`), and the only movement is the marks being drawn once on the message (docs/check-page.md).
- Text is on the page from the start. Movement never hides it until you scroll, and never changes how scrolling works. There are two exceptions, and both are illustrations that play once: the chat beside Spot the Scam, and the light that crosses the Scam Radar in 2 seconds. Everything the radar shows is in words beside it.
- "Reduce motion" on the person's device switches every movement off.
- The main text is at least 18px, buttons at least 56px tall, contrast at least 4.5:1.
- No invented reviews, numbers or badges. Example messages use invented companies and `.example` addresses.
- The video training section says "coming soon", with no price, link or sign-up, until the course exists. Accuracy is never given as a number we haven't measured.
- The name is in `lib/brand.ts`. There's no logo until step 7.7.
- Pictures are drawn in code, so there's nothing heavy to download on a phone.

## What the research says (read 26 Dec 2026)

| Finding | Source | What we did |
| --- | --- | --- |
| People judge a site's looks within 17 to 50 milliseconds, and prefer simple, familiar layouts | [Google Research](https://research.google/blog/users-love-simple-and-familiar-designs-why-websites-need-to-make-a-great-first-impression/) | One picture, one job, a familiar layout |
| Over-65s finished 55% of tasks against 75% for younger people, and gave up about twice as often. Use large text and targets, and no hover menus (2013 study) | [Nielsen Norman Group](https://www.nngroup.com/articles/usability-seniors-improvements/) | 18px text, big buttons, no hidden menus |
| Scroll effects suit secondary content, should play once, and annoy people who came to do a job | [Nielsen Norman Group](https://www.nngroup.com/articles/scroll-animations/) | The checker never waits for an effect |
| Fades over half a second feel slow, and cause more trouble on phones | [Nielsen Norman Group](https://www.nngroup.com/articles/scroll-fading-101/) | Each movement is under half a second; depth effects are laptop only |
| Taking over the scroll disorients people | [Nielsen Norman Group](https://www.nngroup.com/articles/scrolljacking-101/) | Scrolling is always normal |
| Movement on scroll can cause dizziness and nausea | [W3C](https://w3c.github.io/wcag/understanding/animation-from-interactions) | All of it obeys "reduce motion" |
| Size and contrast matter more than the font | [University of Minnesota](https://cla.umn.edu/psychology/news-events/story/umn-study-reveals-what-truly-matters-reading-accessibility) | Large text first. Atkinson Hyperlegible Next was picked because l, I and 1 look different, as scam links swap them. We don't claim it's easier to read. |

None of this shows that a particular look brings in more customers. We'd have to measure that ourselves.
