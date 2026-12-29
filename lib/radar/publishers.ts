// Who the Scam Radar may quote (docs/scam-radar.md). The address decides the name, so a page can't be passed off as
// somebody else's. A publisher that isn't here can't be used: adding one is a change to review, like any other code.
//
// kind:
//   official   police, regulators, government and the bodies they back
//   consumer   independent groups that help the public
//   news       papers, broadcasters and trade press. Never enough on their own.

export type Kind = "official" | "consumer" | "news";
export type Publisher = {
  name: string;
  /** Shown beside the name, for people who haven't heard of them. */
  who: string;
  kind: Kind;
  hosts: string[];
};

/** Police forces share this alert service. */
const ALERTS = ["www.neighbourhoodalert.co.uk", "neighbourhoodalert.co.uk"];
/** News sites that carry other papers' stories, for when the original can't be opened without paying or signing in. */
const REPRINTS = ["uk.news.yahoo.com", "www.yahoo.com", "www.aol.co.uk"];

const LIST = {
  "report-fraud": { name: "Report Fraud", who: "the UK's fraud reporting service, run by City of London Police", kind: "official", hosts: ["www.reportfraud.police.uk", "reportfraudalert.co.uk", "www.cityoflondon.police.uk"] },
  psni: { name: "Police Service of Northern Ireland", who: "the police in Northern Ireland", kind: "official", hosts: ["www.psni.police.uk"] },
  "police-scotland": { name: "Police Scotland", who: "the police in Scotland", kind: "official", hosts: ["www.scotland.police.uk"] },
  "avon-somerset-police": { name: "Avon and Somerset Police", who: "the police in Bristol and Somerset", kind: "official", hosts: ["www.avonandsomerset.police.uk"] },
  "sussex-police": { name: "Sussex Police", who: "the police in Sussex", kind: "official", hosts: ["www.sussex.police.uk"] },
  "met-police": { name: "Metropolitan Police", who: "the police in London", kind: "official", hosts: ["www.met.police.uk", "www.metengage.co.uk", ...ALERTS] },
  ncsc: { name: "National Cyber Security Centre", who: "the government's cyber security experts", kind: "official", hosts: ["www.ncsc.gov.uk"] },
  hmrc: { name: "HMRC", who: "the UK's tax office", kind: "official", hosts: ["www.gov.uk"] },
  slc: { name: "Student Loans Company", who: "the government body that pays student loans", kind: "official", hosts: ["www.gov.uk"] },
  dwp: { name: "Department for Work and Pensions", who: "the government department for benefits and pensions", kind: "official", hosts: ["www.gov.uk"] },
  dvla: { name: "DVLA", who: "the government agency for drivers and vehicles", kind: "official", hosts: ["www.gov.uk"] },
  fca: { name: "Financial Conduct Authority", who: "the regulator for UK finance companies", kind: "official", hosts: ["www.fca.org.uk"] },
  ofcom: { name: "Ofcom", who: "the UK's phone and internet regulator", kind: "official", hosts: ["www.ofcom.org.uk"] },
  ico: { name: "Information Commissioner's Office", who: "the UK's data protection regulator", kind: "official", hosts: ["ico.org.uk"] },
  "trading-standards": { name: "National Trading Standards", who: "the team that protects shoppers in England and Wales", kind: "official", hosts: ["www.nationaltradingstandards.uk"] },
  "trading-standards-scotland": { name: "Trading Standards Scotland", who: "the team that protects shoppers in Scotland", kind: "official", hosts: ["www.tsscot.co.uk"] },

  which: { name: "Which?", who: "a UK consumer group", kind: "consumer", hosts: ["www.which.co.uk"] },
  "citizens-advice": { name: "Citizens Advice", who: "a charity that gives free advice", kind: "consumer", hosts: ["www.citizensadvice.org.uk"] },
  "age-uk": { name: "Age UK", who: "a charity for older people", kind: "consumer", hosts: ["www.ageuk.org.uk"] },
  "stop-scams": { name: "Stop Scams UK", who: "the group behind the 159 number", kind: "consumer", hosts: ["stopscamsuk.org.uk"] },
  crimestoppers: { name: "Crimestoppers", who: "a crime-fighting charity", kind: "consumer", hosts: ["crimestoppers-uk.org"] },
  "uk-finance": { name: "UK Finance", who: "the group that speaks for UK banks", kind: "consumer", hosts: ["www.ukfinance.org.uk"] },
  cifas: { name: "Cifas", who: "a not-for-profit that fights fraud", kind: "consumer", hosts: ["www.cifas.org.uk"] },

  bbc: { name: "BBC News", who: "the UK's public broadcaster", kind: "news", hosts: ["www.bbc.co.uk", "www.bbc.com", ...REPRINTS] },
  guardian: { name: "The Guardian", who: "a national newspaper", kind: "news", hosts: ["www.theguardian.com", ...REPRINTS] },
  lbc: { name: "LBC", who: "a national news radio station", kind: "news", hosts: ["www.lbc.co.uk"] },
  "north-wales-live": { name: "North Wales Live", who: "a news website for North Wales", kind: "news", hosts: ["www.dailypost.co.uk", ...REPRINTS] },
  "retail-tech": { name: "Retail Technology Innovation Hub", who: "a trade news website", kind: "news", hosts: ["retailtechinnovationhub.com"] },
} satisfies Record<string, Publisher>;

export type PublisherId = keyof typeof LIST;
export const PUBLISHERS: Record<PublisherId, Publisher> = LIST;
export const PUBLISHER_IDS = Object.keys(LIST) as [PublisherId, ...PublisherId[]];
