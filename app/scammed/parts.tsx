// Shared pieces of the worst-day plan pages (plan step 4.3). No browser code: the pages must work on any phone.
import NextLink from "next/link";
import { splitNumbers, type Link } from "@/lib/worst-day";

const link = "font-bold text-indigo-900 underline underline-offset-4";

/** Our own fixed text, with the real helplines ready to tap. */
export function Words({ text }: { text: string }) {
  return <>{splitNumbers(text).map((p, i) => (p.tel ? <a key={i} href={`tel:${p.tel}`} className={`whitespace-nowrap ${link}`}>{p.text}</a> : p.text))}</>;
}

export function GuideLink({ to }: { to: Link }) {
  return to.url.startsWith("/")
    ? <NextLink href={to.url} className={link}>{to.text}</NextLink>
    : <a href={to.url} target="_blank" rel="noopener noreferrer" className={link}>{to.text}</a>;
}

/** The first thing on every page. 159 works from any UK phone; the card number is there for everyone else. */
export function CallBank() {
  return (
    <div className="rounded-3xl bg-white p-5 sm:p-6">
      <a href="tel:159" className="btn-primary min-h-16 w-full text-xl">Call your bank now: 159</a>
      <p className="mt-3">159 connects you to most UK banks. Not working? Ring the number on the back of your card.</p>
      <p className="mt-1"><Words text="In danger right now? Call 999." /></p>
    </div>
  );
}
