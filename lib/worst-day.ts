// The worst-day plan (plan step 4.3): what to do straight after a scam. One guide per kind of scam.
//
// The reader is upset, may be older, and may be reading on a phone while the money is still moving. So:
// - Every guide has the same 7 steps in the same order (strategy tab, "Worst-day plan").
// - Each line is one action, in bold, then at most two short sentences on why or how. Nobody should need to read it twice.
// - Name an organisation, then say who it is.
//
// Accuracy (checked by scripts/check-worst-day.ts where code can check it):
// - Every number and rule was read on its official page on CHECKED. The pages are in SOURCES, and what each one says
//   is in docs/worst-day.md. RE-CHECK before launch and then every six months.
// - Refunds are never promised. "Usually" and "may" are there because the rules have exceptions: don't take them out.
// - Our own name isn't in any of this text, so a rename doesn't touch it.

export const CHECKED = "2026-12-26";

/** When to do each group of steps, so seven steps don't feel like one long list. Numbers are positions in STEPS. */
export const WHEN = [
  { title: "Right now", steps: [0, 1, 2] },
  { title: "Today", steps: [3, 4] },
  { title: "This week", steps: [5, 6] },
];

/** `text` is shown on the page. Only these fixed addresses are ever links. */
export type Link = { text: string; url: string };
export type Line = { do: string; more?: string; link?: Link };
export type Guide = {
  id: string;
  /** What happened, in the reader's own words. */
  title: string;
  /** Under the title in the list: which people this one is for. */
  who: string;
  /** Under the title on the page: the most urgent thing to know. */
  first: string;
  /** One list per step, in the order of STEPS. */
  steps: [Line[], Line[], Line[], Line[], Line[], Line[], Line[]];
};

export const STEPS = [
  "Stop all contact",
  "Call your bank",
  "Lock them out of your accounts",
  "Report it",
  "Ask for your money back",
  "Protect your identity",
  "Get some support",
] as const;

export const SOURCES: Link[] = [
  { text: "Report Fraud: contact details", url: "https://www.reportfraud.police.uk/contact-us/" },
  { text: "Stop Scams UK: 159", url: "https://stopscamsuk.org.uk/campaign/get-help-now/" },
  { text: "Payment Systems Regulator: bank transfer refunds", url: "https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections" },
  { text: "Financial Conduct Authority: payments you didn't make", url: "https://www.fca.org.uk/consumers/fraudulent-payments" },
  { text: "Financial Ombudsman Service", url: "https://www.financial-ombudsman.org.uk/contact-us" },
  { text: "Citizens Advice: getting your money back", url: "https://www.citizensadvice.org.uk/consumer/scams/check-if-you-can-get-your-money-back-after-a-scam/" },
  { text: "National Cyber Security Centre: hacked accounts", url: "https://www.ncsc.gov.uk/guidance/recovering-a-hacked-account" },
  { text: "Stop! Think Fraud (UK government)", url: "https://stopthinkfraud.campaign.gov.uk/reporting-fraud" },
  { text: "Cifas: Protective Registration", url: "https://www.cifas.org.uk/pr" },
  { text: "Police Service of Northern Ireland: reporting fraud", url: "https://www.psni.police.uk/crime/fraud/Reporting-Fraud/" },
];

// ---------- Lines more than one guide uses ----------

const KEEP_PROOF: Line = { do: "Keep the messages.", more: "Take screenshots of messages, names, numbers and payments. The bank and the police may ask for them." };
const BLOCK: Line = { do: "Then block them.", more: "You don't have to explain, or say goodbye." };
const HANG_UP: Line = { do: "On the phone to them? Hang up now." };

const CALL_159: Line = { do: "Ring 159, or the number on the back of your card." };
const SAY_SCAM: Line = { do: "Say: “I've been scammed.”", more: "Tell them what you paid and when. Ask them to stop the payment and protect your account." };
const NEVER_CALLS: Line = { do: "Ignore anyone who calls you “from 159”.", more: "159 never calls you. You call it." };

const EMAIL_FIRST: Line = { do: "Change your email password first.", more: "Your email can be used to get into your other accounts." };
const TWO_STEP: Line = { do: "Turn on 2-step verification.", more: "It asks for a code as well as your password. Never share that code." };
const DEVICE: Line = { do: "Did they control your phone or computer? Stop using it.", more: "Use a different one to call your bank and change passwords. Ask someone you trust to get yours checked." };
const GAVE_PASSWORD: Line = { do: "Gave them a password or code? Change that password now.", more: "Change it anywhere else you use it too. Start with your email." };

const REPORT_FRAUD: Line = { do: "England, Wales or Northern Ireland: call Report Fraud on 0300 123 2040.", more: "This is the police service for reporting fraud. It's open day and night.", link: { text: "Or report it online", url: "https://www.reportfraud.police.uk/reporting-a-fraud/" } };
const SCOTLAND: Line = { do: "Scotland: call the police on 101." };
const NI: Line = { do: "Northern Ireland, in the last 24 hours? Call the police on 101 instead." };
const REFERENCE: Line = { do: "Write down your crime reference number.", more: "Your bank may ask for it." };
const REPORT = [REPORT_FRAUD, SCOTLAND, NI, REFERENCE];

const TRANSFER: Line = { do: "Paid by bank transfer? Ask your bank for a refund.", more: "UK banks usually have to refund scam victims, up to £85,000." };
const TRANSFER_WHEN: Line = { do: "Ask today if you can.", more: "The limit is 13 months from your last payment. Many refunds take 5 working days, but some take 35." };
const TRANSFER_LIMITS: Line = { do: "Know what the rule leaves out.", more: "It doesn't cover payments abroad, cards or cash. Your bank may also keep up to £100." };
const PAID_BY_CARD: Line = { do: "Paid by card? Ask your bank for a “chargeback”.", more: "That means your bank asks the seller's bank for the money back." };
const NOT_YOU: Line = { do: "Payments you didn't make? Ask your bank to refund them.", more: "They usually have to, by the end of the next working day. Tell them within 13 months." };
const HARD_TO_GET: Line = { do: "Paid by gift card, cash or money transfer shop? Still report it.", more: "It's unlikely you'll get this money back, but your report can help the police." };
const SAID_NO: Line = { do: "Bank said no? Complain to the bank.", more: "Still not happy? Call the Financial Ombudsman on 0800 023 4567. It's free, and it settles complaints about banks." };
const SECOND_SCAM: Line = { do: "Someone offers to get your money back for a fee? Say no.", more: "That's another scam. They often target people who have just lost money." };

const SHARED_ID: Line = { do: "Shared your ID or personal details? Protect your name.", more: "A scammer could try to borrow money as you. You can check for free.", link: { text: "How to protect your identity", url: "/scammed/identity-stolen#protect" } };
const CIFAS: Line = { do: "Think about Cifas Protective Registration.", more: "It costs £30 for two years. Companies then make extra checks before they open accounts in your name.", link: { text: "Apply on the Cifas website", url: "https://www.cifas.org.uk/pr" } };
const WATCH_BANK: Line = { do: "Check your bank statements every week for a while.", more: "Tell your bank about anything you don't recognise." };

const NOT_YOUR_FAULT: Line = { do: "This is a crime, and it isn't your fault.", more: "Scammers do this all day, to all kinds of people. Tell someone you trust today." };
const VICTIM_SUPPORT: Line = { do: "England and Wales: call Victim Support on 0808 168 9111.", more: "They help people after a crime. It's free, day and night." };
const VICTIM_SUPPORT_ELSEWHERE: Line = { do: "Scotland: 0800 160 1985. Northern Ireland: 028 9024 3133.", more: "These are Victim Support too. The Scottish line is open 8am to 8pm, or 10am to 4pm at weekends." };
const SAMARITANS: Line = { do: "Feeling you can't cope? Call Samaritans on 116 123.", more: "Someone will listen. It's free, day and night." };
const SUPPORT = [NOT_YOUR_FAULT, VICTIM_SUPPORT, VICTIM_SUPPORT_ELSEWHERE, SAMARITANS];

// ---------- The guides ----------

export const GUIDES: Guide[] = [
  {
    id: "bank-transfer",
    title: "I sent a bank transfer",
    who: "You moved money to someone who tricked you.",
    first: "Call your bank now. The sooner they know, the better the chance of stopping the money.",
    steps: [
      [HANG_UP, { do: "Don't send any more money.", more: "Not even to get the first payment back." }, KEEP_PROOF, BLOCK],
      [CALL_159, SAY_SCAM, { do: "Give them the account you paid.", more: "The account number and sort code are in your banking app." }, NEVER_CALLS],
      [GAVE_PASSWORD, TWO_STEP, DEVICE],
      REPORT,
      [TRANSFER, TRANSFER_WHEN, TRANSFER_LIMITS, SAID_NO, SECOND_SCAM],
      [SHARED_ID, WATCH_BANK],
      SUPPORT,
    ],
  },
  {
    id: "card",
    title: "I paid by card, or gave my card details",
    who: "You typed your card into a fake website, or read it out on the phone.",
    first: "Call your bank now. Ask them to stop your card, so nobody else can use it.",
    steps: [
      [HANG_UP, { do: "Don't type your details in again.", more: "Close the website. Don't tap any more links from the message." }, KEEP_PROOF, BLOCK],
      [CALL_159, { do: "Say: “A scammer has my card details.”", more: "Ask them to stop the card and send you a new one." }, { do: "Go through your latest payments with them.", more: "Point out any you don't recognise." }, NEVER_CALLS],
      [{ do: "Can you freeze your card in your banking app? Do it now.", more: "Many banks let you. It stops new payments while you wait on the phone." }, GAVE_PASSWORD, DEVICE],
      REPORT,
      [NOT_YOU, PAID_BY_CARD, { do: "Paid more than £100 on a credit card? Ask about “Section 75” too.", more: "This law can make the card company pay you back. It covers items up to £30,000." }, SAID_NO, SECOND_SCAM],
      [SHARED_ID, WATCH_BANK],
      SUPPORT,
    ],
  },
  {
    id: "account-hacked",
    title: "Someone got into my account",
    who: "Your email, social media, shopping or chat account has been taken over.",
    first: "Money missing, or was it your bank account? Call your bank first. If not, start at step 1.",
    steps: [
      [{ do: "Don't reply to them, or send them any codes." }, { do: "Don't pay to get your account back.", more: "Get it back through the company's own website or app." }, KEEP_PROOF],
      [{ do: "Money or card details in that account? Ring 159.", more: "Or ring the number on the back of your card." }, { do: "Say: “Someone has got into my account.”", more: "Ask them to look for payments you didn't make." }, NEVER_CALLS],
      [
        { do: "Locked out? Go to the company's own website.", more: "Look for “help” or “support”, then “hacked account”. Type the address in yourself." },
        EMAIL_FIRST,
        { do: "Look at “forwarding” in your email settings.", more: "Scammers use it to get copies of your emails. Turn off anything you didn't set up." },
        { do: "Change the password on the hacked account.", more: "Change it anywhere else you use the same one." },
        { do: "Choose “log out of all devices”.", more: "It's usually in the settings. It throws the scammer out." },
        TWO_STEP,
        { do: "Update your phone and computer." },
      ],
      [{ do: "Warn your family and friends.", more: "Tell them to ignore messages from that account, above all if they ask for money or codes." }, ...REPORT],
      [NOT_YOU, SAID_NO, SECOND_SCAM],
      [{ ...SHARED_ID, do: "Was your ID or address in that account? Protect your name." }, WATCH_BANK],
      SUPPORT,
    ],
  },
  {
    id: "identity-stolen",
    title: "Someone is using my name or details",
    who: "There's a loan, account or bill in your name that isn't yours, or your ID was stolen.",
    first: "Call your bank first, so they can watch your account. Then work through the steps.",
    steps: [
      [{ do: "Don't give out any more details.", more: "Not to anyone who contacts you first, even if they say they can help." }, { do: "Don't ignore letters about debts that aren't yours.", more: "Keep every letter. You'll need them to show it wasn't you." }],
      [CALL_159, { do: "Say: “Someone is using my identity.”", more: "Ask them to check for new accounts, loans and payments." }, NEVER_CALLS],
      [EMAIL_FIRST, { do: "Then change your bank and social media passwords.", more: "Use a different password for each one." }, TWO_STEP],
      [...REPORT, { do: "Passport or driving licence lost or stolen? Report that too.", more: "Tell the Passport Office or DVLA. In Northern Ireland, licences are with DVA." }],
      [{ do: "Tell the company that gave the loan or account.", more: "Say it's fraud and you didn't open it. Ask them to put that in writing." }, NOT_YOU, SAID_NO, SECOND_SCAM],
      [
        { do: "Check your credit reports.", more: "They show loans and accounts in your name. They're free." },
        { do: "Check all three: Experian, Equifax and TransUnion.", more: "Tell them about anything that isn't yours. They will contact the lender. It can take several weeks." },
        { do: "Ask each one for a “notice of correction” with a password.", more: "It's free. Lenders must then ask for the password before they lend in your name." },
        CIFAS,
      ],
      SUPPORT,
    ],
  },
  {
    id: "romance",
    title: "Someone I met online asked me for money",
    who: "You got close to someone online, and now you think they're not real.",
    first: "Don't send any more money. If you've already paid, call your bank now.",
    steps: [
      [{ do: "Stop replying, even if they beg or get angry.", more: "They may say they're ill, stuck or heartbroken. It's part of the scam." }, KEEP_PROOF, BLOCK, { do: "Threatening to share private photos? Don't pay.", more: "Call the police on 101. If you pay, they may just ask for more." }],
      [CALL_159, { do: "Say: “I've been sending money to a scammer.”", more: "Tell them about every payment, even old or small ones." }, { do: "Don't be embarrassed.", more: "Bank staff hear this often. They're there to help." }, NEVER_CALLS],
      [GAVE_PASSWORD, TWO_STEP, DEVICE],
      [...REPORT, { do: "Report their profile too.", more: "Tell the dating site or app where you met. It can stop them doing it to someone else." }],
      [TRANSFER, TRANSFER_WHEN, TRANSFER_LIMITS, HARD_TO_GET, SAID_NO, SECOND_SCAM],
      [SHARED_ID, WATCH_BANK, { do: "Sent private photos? You can ask for them to be blocked.", more: "StopNCII is a free service for adults. It helps stop them being shared online.", link: { text: "Go to StopNCII", url: "https://stopncii.org" } }],
      [{ do: "You've lost someone you cared about.", more: "Those feelings were real, even if the person wasn't. Tell someone you trust today." }, ...SUPPORT.slice(1)],
    ],
  },
  {
    id: "investment",
    title: "I put money into a fake investment",
    who: "It could be crypto, shares or a trading app, and now you can't get your money out.",
    first: "Don't pay a “fee” or “tax” to get your money out. Call your bank now.",
    steps: [
      [{ do: "Don't pay anything more.", more: "The profit on the screen is made up. The fee is part of the scam." }, HANG_UP, KEEP_PROOF, BLOCK],
      [CALL_159, { do: "Say: “I've put money into a fake investment.”", more: "Tell them about every payment, starting with the newest." }, { do: "Used a crypto app? Tell that company too.", more: "Open the app yourself. Don't use a link or number from the scammer." }, NEVER_CALLS],
      [DEVICE, GAVE_PASSWORD, TWO_STEP],
      [...REPORT, { do: "Then tell the Financial Conduct Authority on 0800 111 6768.", more: "They check up on UK finance companies. They can't get your money back, but they can warn others." }],
      [TRANSFER, TRANSFER_WHEN, { do: "Bought crypto first? Still ask your bank.", more: "The refund rule may not cover it. The Financial Ombudsman can look at whether your bank should have stopped it." }, TRANSFER_LIMITS, SAID_NO, SECOND_SCAM],
      [SHARED_ID, WATCH_BANK],
      SUPPORT,
    ],
  },
  {
    id: "hi-mum",
    title: "I paid someone who pretended to be family",
    who: "You got a “Hi Mum” or “this is my new number” message, and it wasn't them.",
    first: "Call your bank now. Then ring your real family member on the number you already had.",
    steps: [
      [{ do: "Don't send any more money." }, { do: "Ring your real family member on their old number.", more: "Tell them what happened. Ask them to warn the rest of the family." }, KEEP_PROOF, { do: "Report the number in your chat app, then block it." }],
      [CALL_159, SAY_SCAM, { do: "Give them the account you paid.", more: "The account number and sort code are in your banking app." }, NEVER_CALLS],
      [GAVE_PASSWORD, TWO_STEP],
      [...REPORT, { do: "Was it a text? Forward it to 7726.", more: "It's how you report scam texts to your phone company." }],
      [TRANSFER, TRANSFER_WHEN, TRANSFER_LIMITS, PAID_BY_CARD, SAID_NO, SECOND_SCAM],
      [SHARED_ID, WATCH_BANK],
      [...SUPPORT, { do: "Later, agree a family safe word.", more: "Anyone asking for money has to say it. Never send it in a message." }],
    ],
  },
];

export const getGuide = (id: string): Guide | undefined => GUIDES.find((g) => g.id === id);

/** "26 December 2026" */
export const checkedText = (iso = CHECKED) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// ---------- Numbers you can tap ----------

/** The real numbers these pages may show, and nothing else. `null`: a number for texts, not calls. */
export const NUMBERS: Record<string, string | null> = {
  "0300 123 2040": "03001232040", // Report Fraud
  "0800 023 4567": "08000234567", // Financial Ombudsman Service
  "0800 111 6768": "08001116768", // Financial Conduct Authority
  "0808 168 9111": "08081689111", // Victim Support, England and Wales
  "0800 160 1985": "08001601985", // Victim Support Scotland
  "028 9024 3133": "02890243133", // Victim Support NI, Belfast
  "116 123": "116123", // Samaritans
  "159": "159",
  "101": "101",
  "999": "999",
  "7726": null,
};

const CALLABLE = Object.keys(NUMBERS).filter((n) => NUMBERS[n]);
const FIND = new RegExp(`(?<![\\d£])(${CALLABLE.join("|")})(?!\\d)`);

/** Splits our own text so the numbers can be tapped to call. Never use it on text from a user or the AI. */
export function splitNumbers(text: string): { text: string; tel?: string }[] {
  return text
    .split(FIND)
    .map((t, i) => (i % 2 ? { text: t, tel: NUMBERS[t]! } : { text: t }))
    .filter((p) => p.text);
}
