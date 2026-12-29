# The worst-day plan (step 4.3)

What to do straight after a scam. A list at `/scammed` and seven guides at `/scammed/<id>`: `bank-transfer`, `card`, `account-hacked`, `identity-stolen`, `romance`, `investment`, `hi-mum`. Free, no account, no AI, nothing stored, and it never uses up a check.

Files: `lib/worst-day.ts` (all the words, numbers and sources), `app/scammed/` (the pages). Tests: `npm run check:worst-day` (offline).

## Rules

- Every guide has the same 7 steps from the strategy tab, grouped as "Right now", "Today" and "This week".
- One action per line, in bold, then why or how. No sentence over 20 words (tested). The readers are upset, and many are older.
- "Call your bank now" is the first button on every page and dials 159.
- The pages are built once as whole HTML pages (`ensureStatic`), so every step shows even if JavaScript is off or fails.
- Never promise a refund. Keep "usually" next to the £85,000 rule (tested).
- Only checked numbers can appear or be tapped (tested).
- The product name isn't in the words (tested), so a rename doesn't touch them. Only the shared page header shows it.

## What each source said (all read 26 December 2026)

Re-check before launch, then every six months, and change `CHECKED` in `lib/worst-day.ts`.

| Advice | Source |
| --- | --- |
| Report Fraud 0300 123 2040, 24 hours (fewer staff 8pm to 8am) | [Report Fraud](https://www.reportfraud.police.uk/contact-us/) |
| Scotland: Police Scotland on 101 | [Report Fraud](https://www.reportfraud.police.uk/reporting-a-fraud/) |
| Northern Ireland: Report Fraud, but PSNI on 101 if it's happening now, was in the last 24 hours, or the victim is vulnerable | [PSNI](https://www.psni.police.uk/crime/fraud/Reporting-Fraud/) |
| 159: most UK banks, never calls you | [Stop Scams UK](https://stopscamsuk.org.uk/campaign/get-help-now/) |
| Bank transfers: up to £85,000, 13 months, 5 working days (up to 35), up to £100 kept. UK transfers only; not cards, cash or credit unions. Not if grossly negligent. | [Payment Systems Regulator](https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections), [consumer guide](https://ulsterbank.co.uk/content/dam/Ulster/fraud-and-security/ni/documents/app-reimbursement-consumer-guide.pdf) |
| Payments you didn't make: refund by the end of the next business day, tell the bank within 13 months | [FCA](https://www.fca.org.uk/consumers/fraudulent-payments) |
| Chargeback, Section 75 (over £100, under £30,000), gift cards and money transfer shops unlikely | [Citizens Advice](https://www.citizensadvice.org.uk/consumer/scams/check-if-you-can-get-your-money-back-after-a-scam/) |
| Ombudsman 0800 023 4567, free, Monday to Friday 8am to 5pm | [Financial Ombudsman Service](https://www.financial-ombudsman.org.uk/contact-us) |
| Crypto and payments to your own account: outside the refund rule, but the ombudsman can look at whether the bank should have stepped in | [Financial Ombudsman Service](https://www.financial-ombudsman.org.uk/businesses/complaints-deal/fraud-scams/app-fraud-scams-involving-authorised-payments) |
| Hacked accounts: provider's help page, forwarding rules, passwords, log out everywhere, 2-step, updates, tell contacts | [NCSC](https://www.ncsc.gov.uk/guidance/recovering-a-hacked-account) |
| They controlled your device: use a different one to call the bank | [Report Fraud](https://www.reportfraud.police.uk/news/more-than-50-million-lost-to-remote-access-tool-scams-last-year/) |
| Credit reports, notice of correction password, lost documents, Cifas £30 for two years | [Stop! Think Fraud](https://stopthinkfraud.campaign.gov.uk/recovery-from-fraud/recovering-losses/what-to-do-if-your-identity-has-been-stolen), [Cifas](https://www.cifas.org.uk/pr) |
| Threats to share private photos: don't pay, 101, StopNCII | [Report Fraud](https://www.reportfraud.police.uk/sextortion/), [Police Scotland](https://www.scotland.police.uk/advice/cybercrime/sextortion/) |
| FCA 0800 111 6768, can't get money back; "we'll recover your money" scams | [FCA](https://www.fca.org.uk/consumers/report-scam-us), [FCA on recovery scams](https://www.fca.org.uk/consumers/recovery-room-scams) |
| Victim Support: England and Wales, Scotland, Northern Ireland | [Stop! Think Fraud](https://stopthinkfraud.campaign.gov.uk/recovery-from-fraud/get-support-after-fraud/) |
| Victim Support Scotland 0800 160 1985: 8am to 8pm Monday to Friday, 10am to 4pm at weekends, closed some bank holidays (read 29 December 2026) | [Victim Support Scotland](https://victimsupport.scot/) |
| Samaritans 116 123, free, day and night | [Samaritans](https://www.samaritans.org/how-we-can-help-you/contact) |

Our own judgement, not from a source: the words to say to the bank, freezing a card in the banking app, not paying to get a hacked account back, and never sending a safe word in a message.

## Known gaps

- **The refund rule may change.** The regulator was due to consult from December 2026, with a decision expected in May 2027 ([Bratby Law](https://bratby.law/app-fraud-reimbursement-evaluation/), not an official source).
- WhatsApp takeovers have no steps of their own: WhatsApp's help page couldn't be read when this was written, so the guide sends people to the company's own help pages.
- UK only. Someone abroad gets no local numbers.
- The Check result, the free-limit screen and the drill endings still have their own short help. They could link here.
