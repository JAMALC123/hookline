"use client";
// The short chat beside Spot the Scam. The messages arrive one by one, once, when it scrolls into view.
import { useEffect, useRef, useState } from "react";

const LINES = [
  { me: false, text: "Hiya, it's me! Dropped my phone in the sink, so this is my new number" },
  { me: true, text: "Oh no! Who's this?" },
  { me: false, text: "Guess who 😄 Are you busy? I need a quick favour" },
  { me: true, text: "What was our first dog called?" },
];

export default function Chat() {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"still" | "waiting" | "playing">("still");
  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver(([e]) => {
      setState(e.isIntersecting ? "playing" : "waiting");
      if (e.isIntersecting) seen.disconnect();
    }, { threshold: 0.35 });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={box} className={`handset chat is-${state}`}>
      <p className="handset-bar">Practice</p>
      <div className="handset-screen">
        {LINES.map((l, i) => (
          <p key={l.text} className={l.me ? "chat-me" : "chat-them"} style={{ animationDelay: `${i * 900}ms` }}>
            <span className="sr-only">{l.me ? "You: " : "Scammer: "}</span>
            {l.text}
          </p>
        ))}
      </div>
    </div>
  );
}
