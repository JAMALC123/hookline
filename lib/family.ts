// The family hub's shapes, words and small helpers (plan step 4.7). No server code: this file reaches the browser.
// Who may see and do what is decided in the database: supabase/migrations/20261228150000_family_hub.sql.

export const MAX_PEOPLE = 6;
export const INVITE_DAYS = 7;

export type Person = {
  /** A reference for buttons. Not their user id. */
  id: string;
  name: string;
  payer: boolean;
  me: boolean;
  /** false: they keep their practice private (drawn as closed curtains), so `beaten` and `last` are null for everyone but them. */
  sharing: boolean;
  /** Their own tick. We never know the word. */
  knows_word: boolean;
  beaten: number | null;
  last: string | null;
};
export type Invite = { id: string; name: string; until: string };
export type Family = { mine: boolean; active: boolean; people: Person[]; invites: Invite[] };

// ---------- Names ----------

/**
 * A first name, or null. Letters, spaces and ' - . & only: a stranger reads it on an invitation, so it must not be able
 * to carry a link, a phone number or hidden characters. The database has its own version of this rule.
 */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== "string" || raw.length > 200) return null;
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if ([...name].length > 30 || !/^[\p{L}\p{M}][\p{L}\p{M} '’.&-]*$/u.test(name) || /\.\S/.test(name)) return null;
  return name;
}

// ---------- Invitations ----------

/** 128 random bits. In the part of the address after "#", which browsers never send, so it's in nobody's logs. */
export const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
export const inviteLink = (origin: string, token: string) => `${origin}/family/join#${token}`;

export function inviteMessage(to: string, from: string, link: string): string {
  return `Hi ${to}, it's ${from}. I'd like you in our family on Hookline, so we can all get good at spotting scams. Ring me if you want to check this is really from me. Here's your invitation: ${link}`;
}

/** Kept on the invited person's device while they sign in, which takes them to their inbox and back. */
const WAITING = "hookline.invite";
export function keepInvite(token: string): void {
  try {
    window.localStorage.setItem(WAITING, token);
  } catch {
    // Storage is blocked: they open the invitation again after signing in.
  }
}
export function waitingInvite(): string | null {
  try {
    const token = window.localStorage.getItem(WAITING);
    return token && TOKEN_RE.test(token) ? token : null;
  } catch {
    return null;
  }
}
export function forgetInvite(): void {
  try {
    window.localStorage.removeItem(WAITING);
  } catch {
    // Nothing there.
  }
}

// ---------- Days and progress in words ----------

const DAY = 86_400_000;
const ukDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", dateStyle: "short" }).format(d);

/** When someone last practised. Never a nudge: nobody is told off for a gap. */
export function lastText(last: string | null, now: Date): string {
  if (!last) return "Ready for a first drill";
  const days = Math.round((Date.parse(ukDay(now)) - Date.parse(last)) / DAY);
  if (days <= 0) return "Practised today";
  if (days === 1) return "Practised yesterday";
  if (days < 7) return `Practised ${days} days ago`;
  return `Last practised on ${new Date(`${last}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`;
}

export const beatenText = (n: number, drills: number) => `${n} of ${drills} drills beaten`;

export function wordText(people: Person[]): string {
  const know = people.filter((p) => p.knows_word).length;
  if (know === people.length) return people.length === 2 ? "You both know your safe word" : `All ${people.length} of you know your safe word`;
  if (!know) return "You haven't agreed one yet";
  return `${know} of ${people.length} know your safe word`;
}

/** "Ann", "Ann and Mum", "Ann, Mum and Dad". */
export const listNames = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// ---------- This week ----------

/** One drill a week for the whole family, with something to ask each other. Everyone gets the same one. */
export const WEEKLY: { drill: string; ask: string }[] = [
  { drill: "hi-mum", ask: "If one of us messaged from a new number, how would you check it was really us?" },
  { drill: "safe-account", ask: "Your bank rings and tells you to move your money. What do you do?" },
  { drill: "parcel-fee", ask: "How would you check on a parcel without tapping the link in a text?" },
  { drill: "marketplace-buyer", ask: "What would make you walk away from a buyer or a seller online?" },
  { drill: "energy-refund", ask: "A caller says you're owed money. Who would you ring to check, and on what number?" },
  { drill: "romance", ask: "If someone you met online asked for money, who in the family would you tell first?" },
  { drill: "subscription-failed", ask: "Which subscriptions do we each pay for? Where would you look to check one?" },
  { drill: "crypto-mentor", ask: "Has anyone offered to show you how to invest? What did they promise?" },
  { drill: "tax-refund", ask: "If the tax office owed you money, how would you find out for yourself?" },
  { drill: "job-tasks", ask: "Would a real job ever ask you to pay first?" },
];

/** Changes every Monday, UK time. */
export function thisWeek(now: Date): (typeof WEEKLY)[number] {
  const weeks = Math.floor((Date.parse(ukDay(now)) / DAY + 3) / 7); // 1 January 1970 was a Thursday
  return WEEKLY[weeks % WEEKLY.length];
}

// ---------- What to do next ----------

export type Next = "invite" | "word" | "drill";
/** One thing at a time: people first, then the safe word, then practice. */
export function nextStep(f: Family): Next {
  const me = f.people.find((p) => p.me);
  if (f.people.length < 2) return f.mine && f.active && !f.invites.length ? "invite" : "drill";
  return me?.knows_word ? "drill" : "word";
}

// ---------- What is shared. Every page that says it uses these, so they can't disagree ----------

export const THEY_SEE = ["Your first name", "How many drills you've beaten", "The day you last practised", "If you've ticked “I know our safe word”"];
export const THEY_NEVER_SEE = ["Any message you check", "If you've checked one, or when", "What you say in a drill, or that you got caught", "Your email address"];
