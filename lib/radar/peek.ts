// What someone without a plan sees of a locked story: enough to know the scam is out there, and what the rest holds.
// Everything about a locked story goes through here, so its signs, its example and what to do never leave the server.
// The warning itself is always free. People pay for how to spot it and what to do, not to find out that it exists.
import type { Edition, Fact, Source, Story, Way } from "./edition";

export type Peek = {
  id: string;
  title: string;
  by: Way;
  /** The outline to draw. Its lines are the same every time, and say nothing about the real words. */
  shape: "web" | "paper" | "phone";
  opening: Fact["text"];
  sources: Source[];
  /** What the rest has in it. Counted from the story, so it's never a promise we don't keep. */
  inside: string[];
};

const WHAT: Record<Story["example"]["form"], string> = { call: "What the caller says", text: "The text", chat: "The message", email: "The email", web: "The website", card: "The card" };

export function peek(s: Story): Peek {
  const [first] = s.facts;
  const { form } = s.example;
  return {
    id: s.id,
    title: s.title,
    by: s.by,
    shape: form === "web" ? "web" : form === "email" || form === "card" ? "paper" : "phone",
    opening: first.text,
    sources: first.from.map((id) => s.sources.find((x) => x.id === id)!),
    inside: [
      "The trick they use",
      `${WHAT[form]}, with ${s.signs.length} signs marked`,
      `What to do, in ${s.todo.length} steps`,
      ...(s.real.length ? ["How the real ones behave"] : []),
      ...(s.drill ? ["A drill to practise on"] : []),
    ],
  };
}

export type Teaser = { title: string; by: Way; when?: string };
/** Titles only. */
export const teasers = (e: Edition): { also: Teaser[]; ahead: Teaser[] } => ({
  also: e.also.map(({ title, by }) => ({ title, by })),
  ahead: e.ahead.map(({ title, by, when }) => ({ title, by, when })),
});
