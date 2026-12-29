// The parts a whole story and a locked one share.
import { sourceText, WAYS, type Source, type Way } from "@/lib/radar/edition";
import WayIcon from "./way-icon";

export function StoryHead({ id, title, by, n, trick }: { id: string; title: string; by: Way; n: number; trick?: string }) {
  return (
    <header className="flex items-start gap-4 sm:gap-6">
      <span aria-hidden="true" className="radar-n is-big">{n}</span>
      <div>
        <p className="flex items-center gap-2 text-lg font-bold text-violet-800"><WayIcon by={by} />{WAYS[by].label}</p>
        <h2 id={`${id}-title`} className="home-h2 mt-1">{title}</h2>
        {trick && <p className="mt-3 max-w-3xl text-balance text-xl font-semibold"><strong className="text-violet-800">The trick:</strong> {trick}</p>}
      </div>
    </header>
  );
}

/** The source, straight under what it backs up. */
export function Cite({ sources, light }: { sources: Source[]; light?: boolean }) {
  return (
    <p className={`mt-1 ${light ? "text-indigo-100" : "text-neutral-700"}`}>
      Source: {sources.map((s, i) => <span key={s.id}>{i > 0 && " and "}<Out source={s}>{sourceText(s)}</Out></span>)}
    </p>
  );
}

export function Out({ source, children }: { source: Source; children: React.ReactNode }) {
  return <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{children}<span className="sr-only"> (opens their website)</span></a>;
}
