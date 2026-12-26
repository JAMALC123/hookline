"use client";
// "See how it works": an example message on a phone. As each step scrolls past, its part of the message is marked.
// Normal scrolling: the phone just stays in view beside the steps. All the words are on the page from the start.
import { useEffect, useRef, useState } from "react";
import { LEVEL_COPY } from "@/lib/check-ui";

/** An invented company and an address that can't exist (.example is reserved), as in the drills. */
const STEPS = [
  { title: "It offers money you weren't expecting", text: "A surprise refund gets your hopes up. Scammers count on that, so you act before you think." },
  { title: "The link belongs to someone else", text: "It starts with the company's name, but the part that counts comes at the end: claim-refund.example. We also look up how new a website is, and whether it's on a list of known dangerous ones." },
  { title: "It rushes you", text: "“Before 6pm today” leaves no time to ask anyone. A real refund doesn't vanish at teatime." },
  { title: "Then you get a clear answer", text: "Red, amber or no red flags found. You see what we spotted and what to do next, in plain English." },
];

export default function Story() {
  const [step, setStep] = useState(0);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    // A step is current while it crosses the middle of the screen.
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setStep(Number((e.target as HTMLElement).dataset.step))),
      { rootMargin: "-48% 0px -48% 0px" },
    );
    for (const li of list.current?.children ?? []) seen.observe(li);
    return () => seen.disconnect();
  }, []);

  const mark = (n: number) => `story-mark ${step >= n ? "is-on" : ""} ${step === n ? "is-now" : ""}`;
  return (
    <div className="story">
      <div className="story-stage">
        <figure className="handset">
          <figcaption className="handset-bar">Example message</figcaption>
          <div className="handset-screen">
            <p className="handset-from"><span aria-hidden="true">M</span>Merrowby Water</p>
            <p className="handset-bubble">
              Merrowby Water: <span className={mark(0)}>you&apos;re owed a refund of £84.20.</span> Claim it{" "}
              <span className={mark(2)}>before 6pm today</span> or it will be cancelled:{" "}
              <span className={`${mark(1)} [overflow-wrap:anywhere]`}>merrowby-water.claim-refund.example</span>
            </p>
          </div>
          <div className={`handset-verdict ${step === 3 ? "is-on" : ""}`}>
            <p className="text-2xl font-extrabold leading-tight">{LEVEL_COPY.scam.headline}</p>
            <p className="mt-1 font-semibold">{LEVEL_COPY.scam.sub}</p>
          </div>
        </figure>
      </div>
      <ol ref={list} className="story-steps">
        {STEPS.map((s, i) => (
          <li key={s.title} data-step={i} className={step === i ? "is-now" : ""}>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
