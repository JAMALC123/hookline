// Spot the Scam: the "this is happening now" note at the end of each drill.
//
// Honesty rules (docs/brief.md: no invented statistics or claims):
// - Every figure comes from the named source, and the player sees who said it and when.
// - Say what was counted. A figure for all scam texts is never passed off as a figure for one scam.
// - "Millions" and "a day" only where the source's own numbers support it. The sums are in the comments.
// - No official count for a scam? Say so.
// Figures go out of date. All were read on CHECKED. Re-check them before launch, then every six months.

export type Source = { name: string; date: string; url: string };
export type Fact = {
  /** How common it is, and that it is active. */
  now: string;
  /** Why it is worth knowing: what stays the same when the story changes. */
  pattern: string;
  sources: Source[];
};

export const CHECKED = "2026-12-26";

/** Suspicious texts of all kinds. Survey: February 2026, asking about the three months before. */
const OFCOM_TEXTS: Source = {
  name: "Ofcom",
  date: "July 2026",
  url: "https://www.ofcom.org.uk/siteassets/resources/documents/consultations/category-3-4-weeks/consultation-combatting-mobile-messaging-scams/main-document/statement-combatting-mobile-messaging-scams.pdf?v=423155",
};
const OFCOM_FESTIVE: Source = {
  name: "Ofcom",
  date: "November 2026",
  url: "https://www.ofcom.org.uk/phones-and-broadband/scam-calls-and-messages/avoid-being-ho-ho-hoaxed-five-festive-scams-to-watch-out-for",
};
/** Cases banks reported, January to June 2026 (181 days). One case is one account, not one person. */
const UK_FINANCE: Source = {
  name: "UK Finance",
  date: "November 2026",
  url: "https://www.ukfinance.org.uk/system/files/2026-11/HalfYearFraudReport2026_November.pdf",
};

export const FACTS: Record<string, Fact> = {
  // 40% of UK mobile users (Ofcom, para 3.20). Four in ten of tens of millions of users is millions of people.
  "hi-mum": {
    now: "Four in ten UK mobile users got a suspicious text in just three months. That's millions of people. Ofcom names messages like this one as a scam going round now.",
    pattern: "The name changes, but the pattern stays the same: a new number, then a rush to get money from you.",
    sources: [OFCOM_TEXTS, OFCOM_FESTIVE],
  },
  // "In the order of 100 million" a year (Ofcom, para 3.20, "broadly indicative"). / 365 = about 274,000 a day.
  "parcel-fee": {
    now: "Ofcom's rough estimate is 100 million suspicious texts a year reaching UK phones. That's hundreds of thousands a day. Fake delivery messages are among them.",
    pattern: "The delivery firm changes, but the pattern stays the same: a problem, a small fee, then a link.",
    sources: [OFCOM_TEXTS, OFCOM_FESTIVE],
  },
  // 48,119 reports of scams impersonating HMRC in 12 months. / 365 = 132 a day.
  "tax-refund": {
    now: "HMRC, the UK's real tax office, had 48,119 reports of scammers pretending to be them in a year. That's about 130 a day, and only the ones people reported.",
    pattern: "The amount changes, but the pattern stays the same: surprise money, a deadline, then a link.",
    sources: [{ name: "HMRC", date: "November 2026", url: "https://www.gov.uk/government/news/nearly-2000-self-assessment-scams-reported" }],
  },
  // 4,073 cases, £31.1m (p30). / 181 = 22.5 a day.
  "safe-account": {
    now: "UK banks reported 4,073 cases of scammers posing as a bank or the police in the first half of 2026. That's about 22 a day, and £31.1 million lost.",
    pattern: "The bank changes, but the pattern stays the same: they scare you, then tell you to move your money.",
    sources: [UK_FINANCE],
  },
  // No count found for this scam alone. The Which? page lists dated alerts for 10 June and 7 October 2026.
  "subscription-failed": {
    now: "Which? warned about fake \"payment failed\" messages posing as streaming services in June and October 2026. We found no official count of these. But four in ten UK mobile users got a suspicious text of some kind in three months.",
    pattern: "The service changes, but the pattern stays the same: a failed payment, a threat, then a link.",
    sources: [{ name: "Which?", date: "2026 alerts", url: "https://www.which.co.uk/news/article/the-latest-scam-alerts-from-which-aBRLy2b02WkC" }, OFCOM_TEXTS],
  },
  // 3,800 cases, £16.8m (p28). / 181 = 21 a day.
  romance: {
    now: "UK banks reported 3,800 romance scam cases in the first half of 2026. That's about 21 a day, and £16.8 million lost.",
    pattern: "The person changes, but the pattern stays the same: they get close fast, never meet you, then need money.",
    sources: [UK_FINANCE],
  },
  // 7,805 cases, £126.3m (p28). / 181 = 43 a day. All investment scams: crypto isn't counted on its own.
  "crypto-mentor": {
    now: "UK banks reported 7,805 investment scam cases in the first half of 2026, crypto included. That's about 43 a day, and £126.3 million lost.",
    pattern: "The investment changes, but the pattern stays the same: a friendly guide, easy profits, then a fee to withdraw.",
    sources: [UK_FINANCE],
  },
  // UK Finance p29: "an increased number of recruitment scams reported in more recent times". No separate count.
  "job-tasks": {
    now: "UK banks say reports of fake job scams have gone up recently, and Ofcom warned about them in November 2026. We found no official count of these alone.",
    pattern: "The job changes, but the pattern stays the same: easy money first, then you have to pay to carry on.",
    sources: [UK_FINANCE, OFCOM_FESTIVE],
  },
  // UK Finance p14: criminals trick customers into sharing one-time passcodes. Police Scotland's page has no date.
  "marketplace-buyer": {
    now: "UK banks say criminals are still tricking people into sharing one-time codes. Police Scotland warns sellers about fake payment emails. We found no official count of scams on sellers.",
    pattern: "The item changes, but the pattern stays the same: a keen buyer, a payment you can't see, then a code.",
    sources: [UK_FINANCE, { name: "Police Scotland", date: "read December 2026", url: "https://www.scotland.police.uk/advice/scams-and-frauds/online-marketplace-fraud/" }],
  },
  // 32% of mobile users had a suspicious call in three months (Ofcom, para 2.11). The alert is about a £100 energy payment.
  "energy-refund": {
    now: "About a third of UK mobile users got a suspicious call in just three months. That's millions of people. An October 2026 police alert said fraudsters were targeting homes over energy payments.",
    pattern: "The scheme changes, but the pattern stays the same: you're owed money, but you have to pay a fee first.",
    sources: [OFCOM_TEXTS, { name: "Humberside Police alert", date: "October 2026", url: "https://neighbourhoodalert.co.uk/Alerts/A/518182/Household-Energy-Payment-Fraud---Trigger-Fraud-Alert-51-October-2026" }],
  },
};
