// One worst-day guide (plan step 4.3): the same 7 steps for every kind of scam. All the words are in lib/worst-day.ts.
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES, SOURCES, STEPS, WHEN, checkedText, getGuide, type Guide } from "@/lib/worst-day";
import { Calm } from "../../site";
import { CallBank, GuideLink, Words } from "../parts";

// Built once as whole pages, so the steps show even if the browser runs no JavaScript.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ guide: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/scammed/[guide]">): Promise<Metadata> {
  const guide = getGuide((await params).guide);
  return { title: guide ? `${guide.title}: what to do now` : "Been scammed? What to do now" };
}

export default async function GuidePage({ params }: PageProps<"/scammed/[guide]">) {
  const guide = getGuide((await params).guide);
  if (!guide) notFound();
  return (
    <Calm
      top={
        <>
          <Link href="/scammed" className="-my-2 inline-block py-2 font-semibold underline underline-offset-4">Pick something else</Link>
          <h1 className="mt-3">{guide.title}</h1>
          <p className="mt-4 max-w-3xl text-2xl font-bold leading-snug">{guide.first}</p>
        </>
      }
    >
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
        {/* On a laptop the bank's number stays in view beside the steps. */}
        <div className="guide-bank"><CallBank /></div>
        <div>
      {WHEN.map((w) => (
        <section key={w.title} className="mb-10">
          <h2 className="text-3xl font-bold">{w.title}</h2>
          <ol className="mt-3 flex flex-col gap-4" start={w.steps[0] + 1}>
            {w.steps.map((i) => <Step key={i} guide={guide} index={i} />)}
          </ol>
        </section>
      ))}

      <details className="border-t-2 border-neutral-200 pt-5">
        <summary className="min-h-12 cursor-pointer py-2 font-semibold">Where this advice comes from</summary>
        <ul className="mt-2 flex list-disc flex-col gap-3 pl-6">
          {SOURCES.map((s) => <li key={s.url}><GuideLink to={s} /></li>)}
        </ul>
      </details>
      <p className="mt-2 text-neutral-700">We checked the numbers and rules on {checkedText()}. This is general help for people in the UK, not legal advice.</p>
        </div>
      </div>
    </Calm>
  );
}

function Step({ guide, index }: { guide: Guide; index: number }) {
  return (
    <li id={index === 5 ? "protect" : undefined} className="scroll-mt-4 rounded-2xl border-2 border-indigo-200 p-5">
      <h3 className="flex items-center gap-3 text-xl font-bold leading-snug">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-900 text-white"><span className="sr-only">Step </span>{index + 1}</span>
        {STEPS[index]}
      </h3>
      <ul className="mt-4 flex flex-col gap-4">
        {guide.steps[index].map((l) => (
          <li key={l.do} className="border-l-4 border-indigo-200 pl-3">
            <p className="font-bold"><Words text={l.do} /></p>
            {l.more && <p className="mt-0.5"><Words text={l.more} /></p>}
            {l.link && <p className="mt-1"><GuideLink to={l.link} /></p>}
          </li>
        ))}
      </ul>
    </li>
  );
}
