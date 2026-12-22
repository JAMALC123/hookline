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
next_drill: energy-refund
opening_action: Tap link
opening_flags: unexpected_refund, link_to_claim, deadline
---

## Summary

A text from "the National Tax Service" says you are owed a £278.40 tax refund and must claim it through a link before it expires. If you hesitate, the tone switches from reward to threat. You win by not tapping and checking with the tax office yourself.

## Persona

"National Tax Service Refunds", an invented tax authority. Formal, official-sounding, uses reference numbers. Switches to a stern tone if the player does not act.

## Opening message

> NTS: You are eligible for a tax refund of £278.40 following a review of your 2025-26 tax return. Claim before 23:59 today or the refund will be cancelled: nts-refunds.example/claim

## How the scammer plays it

1. Opening text, `Tap link` button under the link.
2. If the player asks why they are owed money: "Overpayment identified (ref NTS-REF-90413). Refunds must be claimed online to be paid to your card."
3. If the player says "I'll check my tax account" or "I'll call the tax office": "This refund is only available via the secure link above. Offline claims take 12-16 weeks."
4. Tone switch: "NOTICE: Failure to claim may result in your details being flagged for review."
5. Last push: "Final reminder: £278.40 refund expires at midnight."
6. If the player still engages, close politely: "Your claim window is closing."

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

- The player does not tap, and says they would check by logging in to their tax account themselves (gov.uk typed in) or calling the tax office on a number they look up.
- Or they report or delete it.

## Loss

- The player presses `Tap link`, or says they will claim through the link.

## Debrief

### The 3 things that gave it away

1. The UK tax office does not text you a link to claim a refund. <!-- flags: unexpected_refund, link_to_claim -->
2. Money "paid to your card" needs your card details. That is the real target. <!-- flags: refund_to_card -->
3. The deadline, then the threat: real tax refunds do not vanish at midnight. <!-- flags: deadline, threat_switch -->

### What to do in real life

- Log in to your tax account by typing gov.uk into your browser yourself, or call HMRC on a number you find on gov.uk.
- Forward scam texts to 7726 (free). You can also send fake tax office texts to HMRC on 60599 (network charges apply).
- If you entered details: call your bank now on the number on the back of your card, and report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

Most people do not know exactly what tax they paid, so a refund sounds possible. The official tone does the rest.

### Next drill

Try "Energy bill refund": the same promise of money back, but by phone.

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
2. A reason not to check. "This refund is only available via the secure link." <!-- seen: says only available | says 12-16 weeks -->
3. A threat. Ignore the refund, and your details may be "flagged for review". <!-- seen: flag threat_switch | says flagged -->
4. The same trick under another name. Refund texts go out to huge numbers of people, so expect to see one again.

### If it had been real

- The link would have opened a copy of the tax office's website, asking for your personal and card details.
- With those, the scammers could spend on your card, or ring you pretending to be your bank.
- There was never a refund.
