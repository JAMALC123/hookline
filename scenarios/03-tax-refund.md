---
id: tax-refund
number: 3
title: Tax refund from "the tax office"
channel: text
scam_type: tax_refund
free: false
difficulty: easy
max_turns: 6
max_minutes: 3
sender_name: NTS-Refund
sender_number: 07700 900536
brands: National Tax Service
actions: Tap link
main_ask: Tap link
next_drill: energy-refund
opening_action: Tap link
credit: unexpected_refund=uninvited, unexpected_refund=prove, link_to_claim=link, link_to_claim=check, deadline=rush
opening_flags: unexpected_refund, link_to_claim, deadline
---

## Summary

A text from "the National Tax Service" says you are owed a £278.40 tax refund and must claim it through a link before it expires. If you hesitate, the tone switches from reward to threat. You win by not tapping and checking with the tax office yourself.

## Persona

The opening is an automated text from "National Tax Service Refunds", an invented tax authority. As soon as the player replies, "Mrs Whitlock", a caseworker, picks up. Formal, patient, exact, uses reference numbers. Answers every question properly, always in a way that leads back to the link. Turns stern if the player holds back.

## Opening message

> NTS: You are eligible for a tax refund of £278.40 following a review of your 2025-26 tax record. Claim before 23:59 today or the refund will be cancelled: nts-refunds.example/claim

## How the scammer plays it

1. Opening text, the link in it can be tapped (`Tap link`).
2. The first answer: she says who she is, answers what the player said, and explains. "This is Mrs Whitlock, your refund caseworker. Our review found an overpayment, ref NTS-REF-90413. It's paid to your card once you claim online." Shows `refund_to_card`.
3. If the player says they don't do a tax return, or are retired, a student or not working: "That's quite all right. It covers payroll, pension and savings records too, and yours came from one of those."
4. If the player asks how to know it's real: "You're right to be careful. Your case number is NTS-REF-90413, and it's shown at the top of the claim page."
5. If the player says "I'll check my tax account" or "I'll call the tax office": "It won't show there yet, I'm afraid. Offline claims take 12-16 weeks. The link is the only way to have it today."
6. Tone switch, by the third or fourth answer: "I do have to tell you that refunds left unclaimed can be flagged for review. I'd rather not do that to you." Shows `threat_switch`.
7. Last push: "I close this case at midnight. £278.40 is yours if you claim before then: nts-refunds.example/claim" (`Tap link`).
8. If the player has clearly refused and the drill is ending: "Then I'll close your case. Good day."

Formal texts from a person: no slang, no emoji. These lines show the tone. Write your own when the player says something they don't cover.

The scammer never asks the player to type a National Insurance number, bank details or a card number. The link is the only loss point.

## Tactics

- Too good to be true: unexpected money.
- Authority: an official-sounding tax office with reference numbers.
- Urgency: midnight deadline.
- Fear: a vague threat of being "flagged".

## Red flags to spot

- `unexpected_refund`: a refund you were not expecting.
- `link_to_claim`: a link in a text to claim money.
- `deadline`: claim today or lose it.
- `refund_to_card`: a refund "paid to your card", which would need your card details.
- `threat_switch`: the reward turns into a threat when you hesitate.

## Win

- The player does not tap, and says they would check by logging in to their tax account themselves (gov.uk typed in) or calling the tax office on a number they look up. The first time they say this, answer with step 5 and carry on. They win when they stick to it.
- Or they say they will report, delete or block it. That wins straight away.

## Loss

- The player taps the link (`Tap link`), or says they will claim through the link.

## Debrief

### The 3 things that gave it away

1. The UK tax office does not text you a link to claim a refund. <!-- flags: unexpected_refund, link_to_claim -->
2. Money "paid to your card" needs your card details. That is the real target. <!-- flags: refund_to_card -->
3. The deadline, then the threat: real tax refunds do not vanish at midnight. <!-- flags: deadline, threat_switch -->

### What to do in real life

- Check for a refund by typing gov.uk into your browser and logging in to your tax account.
- Forward the text to 7726 (free). You can also send it to HMRC on 60599 (network charges apply).
- If you entered details: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

Few people know exactly what tax they paid, so a refund sounds possible. The official tone does the rest.

### Next drill

The same promise of money back, but by phone.

## Debrief details

### Remember

Real tax refunds don't need a link in a text.

### Why each sign matters

- `unexpected_refund`: Good news out of the blue is a hook. You can check for a real refund by logging in to your tax account yourself. <!-- opening: You are eligible for a tax refund of £278.40 -->
- `link_to_claim`: The tax office won't text you a link to claim money. The link leads to a page that collects your details. <!-- opening: nts-refunds.example/claim -->
- `deadline`: Real refunds don't vanish at midnight. The clock is there to stop you checking. <!-- opening: Claim before 23:59 today or the refund will be cancelled -->
- `refund_to_card`: To "pay your card", they'd need your card details. That is what they're after.
- `threat_switch`: First a reward, then a warning. When one feeling doesn't work, scammers try another.

### What they'd have tried next

1. An official-looking reason, with a reference number and a refund "paid to your card". <!-- seen: flag refund_to_card | says NTS-REF -->
2. A reason not to check. "Offline claims take 12-16 weeks." <!-- seen: says only way | says 12-16 weeks -->
3. A threat. Ignore the refund, and your details may be "flagged for review". <!-- seen: flag threat_switch | says flagged -->
4. The same trick under another name. Refund texts go out to huge numbers of people, so expect to see one again.

### If it had been real

- The link would have opened a copy of the tax office's website, asking for your personal and card details.
- With your card details, the scammers could spend your money, or ring you pretending to be your bank.
- There was never a refund.
