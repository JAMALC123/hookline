// Spot the Scam: the "How common is this scam?" part of the ending.
//
// Honesty rules (docs/brief.md: no invented statistics or claims):
// - Every fact comes from one named source, shown right under it with its date and a few words on who they are.
// - Say what was counted and when. A figure for all scam texts is never passed off as a figure for one scam.
// - "Millions" and "a day" only where the source's own numbers support it. The sums are in the comments.
// - No official count for a scam? Say so.
// Wording: anyone should follow it on the first read. No "in just three months": say which months.
// Figures go out of date. All were read on CHECKED. Re-check them before launch, then every six months.

export type Source = { name: string; who: string; date: string; url: string };
export type Fact = { where: "In the UK" | "Around the world"; text: string; source: Source };
export type Note = {
  facts: Fact[];
  /** What stays the same when the story changes. */
  pattern: string;
};

export const CHECKED = "2026-12-26";

/** Survey in February 2026, asking about the three months before. */
const OFCOM: Source = {
  name: "Ofcom",
  who: "the UK's phone and internet regulator",
  date: "July 2026",
  url: "https://www.ofcom.org.uk/siteassets/resources/documents/consultations/category-3-4-weeks/consultation-combatting-mobile-messaging-scams/main-document/statement-combatting-mobile-messaging-scams.pdf?v=423155",
};
/** Cases from January to June 2026 (181 days). One case is one account, not one person. */
const UK_FINANCE: Source = {
  name: "UK Finance",
  who: "the group that speaks for UK banks",
  date: "November 2026",
  url: "https://www.ukfinance.org.uk/system/files/2026-11/HalfYearFraudReport2026_November.pdf",
};
const INTERPOL: Source = {
  name: "INTERPOL",
  who: "the international police organisation",
  date: "March 2026",
  url: "https://www.interpol.int/en/content/download/24291/file/INTERPOL%20Global%20Financial%20Fraud%20Threat%20Assessment%202026.pdf",
};
/** Survey of 58,900 adults in 42 markets. */
const GASA: Source = {
  name: "Global Anti-Scam Alliance",
  who: "a group that works against scams",
  date: "November 2026",
  url: "https://gasa.org/knowledge-base/blog/global-scams-remain-widespread-nearly-two-in-three-adults-worldwide-report-scam-encounters-9-lost-money",
};

/** 64% of adults, any kind of scam, past 12 months. */
const ANY_SCAM_WORLDWIDE: Fact = {
  where: "Around the world",
  text: "Nearly 2 in 3 adults came across a scam of some kind in the past year. That's from a survey in 42 countries and regions.",
  source: GASA,
};

export const FACTS: Record<string, Note> = {
  // 40% of UK mobile users (Ofcom, para 3.20). "Hi Mum" is one of the scams described (para 3.5).
  "hi-mum": {
    facts: [
      { where: "In the UK", text: "In February 2026, 4 in 10 mobile users said they'd had a suspicious text in the last 3 months. That's millions of people. \"New number\" messages like this one are one kind.", source: OFCOM },
      ANY_SCAM_WORLDWIDE,
    ],
    pattern: "The name changes, but the pattern stays the same: a new number, then a rush to get money from you.",
  },
  // "In the order of 100 million" a year (Ofcom, para 3.20, "broadly indicative"). / 365 = about 274,000 a day.
  "parcel-fee": {
    facts: [
      { where: "In the UK", text: "Roughly 100 million suspicious texts reach people's phones every year. That's hundreds of thousands a day. Fake delivery texts are one kind.", source: OFCOM },
      ANY_SCAM_WORLDWIDE,
    ],
    pattern: "The delivery firm changes, but the pattern stays the same: a problem, a small fee, then a link.",
  },
  // 48,119 reports of scams impersonating HMRC in 12 months. / 365 = 132 a day. INTERPOL p26.
  "tax-refund": {
    facts: [
      { where: "In the UK", text: "In one year, people made 48,119 reports about scammers pretending to be the tax office. That's about 130 a day.", source: { name: "HMRC", who: "the UK's tax office", date: "November 2026", url: "https://www.gov.uk/government/news/nearly-2000-self-assessment-scams-reported" } },
      { where: "Around the world", text: "Scammers pretend to be from the government in other places too, including North and South America.", source: INTERPOL },
    ],
    pattern: "The amount changes, but the pattern stays the same: surprise money, a deadline, then a link.",
  },
  // 4,073 cases, £31.1m (p30). / 181 = 22.5 a day. INTERPOL p31.
  "safe-account": {
    facts: [
      { where: "In the UK", text: "From January to June 2026, banks recorded 4,073 cases of scammers pretending to be a bank or the police. That's about 22 a day. People lost £31.1 million.", source: UK_FINANCE },
      { where: "Around the world", text: "Scammers pretend to be banks and the police in other parts of Europe too.", source: INTERPOL },
    ],
    pattern: "The bank changes, but the pattern stays the same: they scare you, then tell you to move your money.",
  },
  // No count found for this scam alone. The Which? page lists dated alerts for 10 June and 7 October 2026.
  "subscription-failed": {
    facts: [
      { where: "In the UK", text: "People were warned about \"payment failed\" messages in June and October 2026. The scammers pretended to be TV streaming services. We couldn't find an official number for this scam.", source: { name: "Which?", who: "a UK consumer group", date: "2026 alerts", url: "https://www.which.co.uk/news/article/the-latest-scam-alerts-from-which-aBRLy2b02WkC" } },
      ANY_SCAM_WORLDWIDE,
    ],
    pattern: "The service changes, but the pattern stays the same: a failed payment, a threat, then a link.",
  },
  // 3,800 cases, £16.8m (p28). / 181 = 21 a day. INTERPOL p12, on romance scams that turn into fake investments.
  romance: {
    facts: [
      { where: "In the UK", text: "From January to June 2026, banks recorded 3,800 cases of romance scams. That's about 21 a day. People lost £16.8 million.", source: UK_FINANCE },
      { where: "Around the world", text: "Romance scams that lead to fake investments have spread from South-East Asia to Africa, Latin America and Europe.", source: INTERPOL },
    ],
    pattern: "The person changes, but the pattern stays the same: they get close fast, never meet you, then need money.",
  },
  // 7,805 cases, £126.3m (p28). / 181 = 43 a day. All investment scams: crypto isn't counted on its own. INTERPOL p12.
  "crypto-mentor": {
    facts: [
      { where: "In the UK", text: "From January to June 2026, banks recorded 7,805 cases of investment scams, including crypto. That's about 43 a day. People lost £126.3 million.", source: UK_FINANCE },
      { where: "Around the world", text: "Investment scams cost each victim some of the biggest amounts of any scam.", source: INTERPOL },
    ],
    pattern: "The investment changes, but the pattern stays the same: a friendly guide, easy profits, then a fee to withdraw.",
  },
  // UK Finance p29: "an increased number of recruitment scams reported in more recent times". No separate count. INTERPOL p10.
  "job-tasks": {
    facts: [
      { where: "In the UK", text: "Banks say more fake job scams are being reported. We couldn't find an official number for this scam.", source: UK_FINANCE },
      { where: "Around the world", text: "International police say fake job scams are going up.", source: INTERPOL },
    ],
    pattern: "The job changes, but the pattern stays the same: easy money first, then you have to pay to carry on.",
  },
  // UK Finance p14: criminals trick customers into sharing one-time passcodes. INTERPOL p32: fake buyers on marketplaces.
  "marketplace-buyer": {
    facts: [
      { where: "In the UK", text: "Banks say criminals are still tricking people into sharing the codes sent to their phones. We couldn't find an official number for scams on sellers.", source: UK_FINANCE },
      { where: "Around the world", text: "Scammers pretend to be buyers on selling sites in other parts of Europe too.", source: INTERPOL },
    ],
    pattern: "The item changes, but the pattern stays the same: a keen buyer, a payment you can't see, then a code.",
  },
  // The alert is about a £100 energy payment. GASA: "unexpected money" is among the types people most often interacted with.
  "energy-refund": {
    facts: [
      { where: "In the UK", text: "In October 2026, people were warned about fake calls, texts and emails offering energy payments. We couldn't find an official number for this scam.", source: { name: "Humberside Police", who: "a police force in England", date: "October 2026", url: "https://neighbourhoodalert.co.uk/Alerts/A/518182/Household-Energy-Payment-Fraud---Trigger-Fraud-Alert-51-October-2026" } },
      { where: "Around the world", text: "Offers of unexpected money are one of the scams people reply to most.", source: GASA },
    ],
    pattern: "The scheme changes, but the pattern stays the same: you're owed money, but you have to pay a fee first.",
  },
};
