// Small helpers for spot-live.ts, kept apart so check:spot can test them without calling the AI.
import Anthropic from "@anthropic-ai/sdk";

export type ApiProblem = {
  /** Status and message from the API. Never holds a key. */
  text: string;
  /** Trying again won't help: no credit, a bad key, no access. */
  hopeless: boolean;
  /** Trying again straight away won't help, but a short wait might. */
  wait: boolean;
  /** What to do about it. */
  hint: string;
};

/** The API's own words for what went wrong. Anything that looks like a key is taken out, just in case. */
export function apiProblem(e: unknown): ApiProblem {
  const status = e instanceof Anthropic.APIError ? e.status : undefined;
  const body = e instanceof Anthropic.APIError ? (e.error as { error?: { message?: unknown } } | undefined) : undefined;
  const said = body?.error?.message ?? (e instanceof Error ? e.message : e);
  const message = String(said).replace(/sk-ant-[\w-]+/g, "[key removed]").replace(/\s+/g, " ").slice(0, 300);
  const money = /credit balance|billing|usage limit|spend limit/i.test(message);
  const access = status === 401 || status === 403;
  const hopeless = money || access || status === 402;
  return {
    text: `${status ?? (e instanceof Error ? e.constructor.name : "error")}: ${message}`,
    hopeless,
    wait: !hopeless && (status === 429 || (status ?? 0) >= 500),
    hint: money || status === 402
      ? "Check your credit and spend limit in the Anthropic Console, then run again with --unfinished."
      : access
        ? "Check ANTHROPIC_API_KEY in .env.local, then run again with --unfinished."
        : status === 429
          ? "That's a rate limit. Wait a few minutes, then run again with --unfinished."
          : "Wait a few minutes, then run again with --unfinished.",
  };
}

/** Games that passed in earlier reports for this prompt version, as "drill title: player name". */
export function passedBefore(version: string, reports: string[]): Set<string> {
  const passed = new Set<string>();
  for (const text of reports) {
    if (!text.includes(`Prompt ${version}.`)) continue;
    for (const part of text.split(/^## /m).slice(1)) {
      const name = part.match(/^(.+) player \(expect /)?.[1];
      if (name && part.includes(" · AS EXPECTED · ")) passed.add(name);
    }
  }
  return passed;
}
