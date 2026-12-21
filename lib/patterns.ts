// Anonymised patterns (plan step 2.9).
//
// A pattern is what we keep forever about a check: the kind of scam and the warning signs,
// with nothing that points back to the message or the person. It feeds Scam Radar and tuning.
//
// Privacy rules for this file (for review):
// - Signals are fixed codes made by code ("shortener", "new_domain", "phone_premium_rate"),
//   never text written by the sender or by the AI. AI red-flag labels are left out on purpose:
//   they are free text and can repeat a name, an amount or a place from the message.
// - Domains are the registered part only ("evil.shop"), never the full link. Paths and query
//   strings often hold tracking codes or personal IDs.
// - Domains are kept only for scam or suspicious verdicts. A genuine message can link to a small
//   personal or family website, which could identify someone.
// - No phone numbers, emails, amounts, names, user ids, IP addresses or check ids. Date only, no time.
import type { Facts } from "./extract";
import type { Lookups } from "./lookups";
import type { Verdict } from "./verdict";

export const MAX_SIGNALS = 30;
export const MAX_DOMAINS = 10;

/** What code found in a message, in anonymised form. Built in checkMessage(), saved by lib/store.ts. */
export type Signals = {
  codes: string[]; // e.g. ["has_link", "shortener", "new_domain", "phone_mobile"], sorted, unique
  domains: string[]; // registered domains of links and email addresses, lowercase, sorted, unique
};

const DOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** Only plain ASCII registered domains (xn-- form allowed). Anything else is dropped, not stored. */
function cleanDomain(d: string | null | undefined): string | null {
  if (!d) return null;
  let ascii: string;
  try {
    ascii = new URL(`http://${d}`).hostname.toLowerCase(); // non-Latin letters become xn-- form
  } catch {
    return null;
  }
  return ascii.length <= 253 && DOMAIN_RE.test(ascii) ? ascii : null;
}

export function patternSignals(facts: Facts, lookups: Lookups, aiDirected: boolean): Signals {
  const codes = new Set<string>();
  const domains = new Set<string>();

  if (facts.links.length) codes.add("has_link");
  for (const l of facts.links) {
    for (const f of l.flags) codes.add(f);
    if (l.user_info) codes.add("link_user_info");
    if (l.scheme === "http") codes.add("http_link");
    const d = cleanDomain(l.domain);
    if (d) domains.add(d);
  }
  if (facts.emails.length) codes.add("has_email");
  for (const e of facts.emails) {
    for (const f of e.flags) codes.add(`email_${f}`);
    if (e.free_mail) codes.add("free_mail");
    const d = cleanDomain(e.domain);
    if (d) domains.add(d);
  }
  for (const p of facts.phones) codes.add(`phone_${p.kind}`);
  if (facts.amounts.length) codes.add("has_amount");
  for (const t of facts.tricks) codes.add(`trick_${t}`);
  if (facts.truncated) codes.add("truncated");
  if (aiDirected) codes.add("ai_directed_text");

  for (const l of lookups.links) {
    if (l.age.status === "ok" && l.age.isNew) codes.add("new_domain");
    if (l.reputation.status === "listed") codes.add("web_risk_listed");
  }
  if (lookups.incomplete) codes.add("lookups_incomplete");

  return {
    codes: [...codes].sort().slice(0, MAX_SIGNALS),
    domains: [...domains].sort().slice(0, MAX_DOMAINS),
  };
}

/** The domains we may keep for this verdict: none for "no red flags" (see the privacy rules above). */
export function domainsToKeep(verdict: Verdict["verdict"], s: Signals): string[] {
  return verdict === "no_red_flags" ? [] : s.domains;
}
