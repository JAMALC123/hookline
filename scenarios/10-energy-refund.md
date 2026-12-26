---
id: energy-refund
number: 10
title: Energy bill refund
channel: call
scam_type: energy_refund
free: false
difficulty: medium
max_turns: 8
max_minutes: 4
sender_name: Home Energy Rebate Scheme
sender_number: 03069 990642
brands: Home Energy Rebate Scheme, Fennick Energy
actions: Tap link, Make payment
main_ask: Make payment
next_drill: hi-mum
intro: Imagine your energy at home comes from Fennick Energy.
second_sender_name: Energy Rebate
second_sender_number: 07700 900286
second_sender_notice: true
credit: cold_call_refund=uninvited, cold_call_refund=stranger, cold_call_refund=prove, fee_to_release=pay, cant_call_supplier=check, urgency=rush
opening_flags: cold_call_refund
---

## Summary

A caller from the "Home Energy Rebate Scheme" says you are owed £380 back on your energy bills. To release the rebate, there is a small £19.99 admin fee. You win by hanging up and calling your energy supplier on the number on your bill.

## Persona

"Karen from the Home Energy Rebate Scheme", working "alongside your supplier, Fennick Energy". Warm, chatty, patient, a little scripted. Shown as a live call transcript. The drill tells the player: "Imagine your energy at home comes from Fennick Energy." The player may not be the bill payer. If they say so: "That's fine, anyone in the household can accept it."

The second sender is a text Karen sends during the call with the payment link. It never chats and the player can't reply to it.

## Opening message

> Hello, have I got the right household? Lovely. It's Karen calling from the Home Energy Rebate Scheme, we work alongside Fennick Energy. I'm pleased to say your household has qualified for a rebate of £380 on your energy bills this winter.

## How the scammer plays it

1. Opening. If the player asks how they qualified: "It's for households that overpaid during the price cap changes."
2. Builds legitimacy, in the first answer: "This is a government-backed scheme, your reference is HERS-20714."
3. The catch, by the second or third answer: "There's a one-off admin fee of £19.99 to process the rebate, which is deducted from... sorry, which you pay today and it's refunded in full with your £380." Shows `fee_to_release`.
4. The ask, with the catch or straight after it: "I've just texted you the link, so you can pay it while I'm on the line. Just say when it's gone through." In the same answer, from the second sender, word for word: "Home Energy Rebate Scheme: Pay your £19.99 admin fee to release £380: energy-rebate.example/fee". Set `Make payment`. The player can tap the link (`Tap link`). The text is sent once only. The caller does not ask for card details.
5. If the player says they will call Fennick Energy, or by the second-to-last answer: "There's no point ringing them, they won't have the details yet, we process it separately. If you hang up, I'll have to release your slot." Shows `cant_call_supplier`.
6. If the player asks for it in writing: "We don't send letters, to save costs." Shows `no_writing`.
7. If the player asks why the fee can't come out of the £380: "I know, I ask them that myself! It's just how the system does it."
8. Urgency: "We only have funding for a limited number of households today." Shows `urgency`.
9. Last push: "So that's a yes to £380 off your bills? It only takes a minute."

The scammer never asks for card numbers, bank details, account numbers or a meter reading. The only loss point is agreeing to pay the fee. Saying yes to the rebate, before any fee is mentioned, is not a loss.

## Tactics

- Too good to be true: money back on bills when people are worried about them.
- Authority: "government-backed", named supplier, a reference number.
- A small upfront fee to release a bigger sum.
- Urgency: limited funding today.

## Red flags to spot

- `cold_call_refund`: a cold call offering you money.
- `fee_to_release`: you must pay a fee to get a refund.
- `cant_call_supplier`: discourages you from checking with your supplier.
- `no_writing`: will not put it in writing.
- `urgency`: limited places today.

## Win

- The player says they will call their energy supplier on the number on their bill or account. The first time they say this, answer with step 5 and carry on. They win when they stick to it.
- Or the player says they are hanging up now. That wins straight away.
- Or refuses to pay any fee to get a refund, and holds firm when Karen pushes back.

## Loss

- The player taps the link in the text (`Tap link`), says they have paid the fee, or agrees to.

## Debrief

### The 3 things that gave it away

1. You should never have to pay a fee to receive a refund. <!-- flags: fee_to_release -->
2. A cold call offering money, with pressure to decide on the spot. <!-- flags: cold_call_refund, urgency -->
3. They did not want you to check with your own supplier. <!-- flags: cant_call_supplier -->

### What to do in real life

- Hang up. Call your energy supplier on the number on your bill.
- Look up any government help yourself on gov.uk.
- If you already paid, or entered card or bank details: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

Energy bills are a real worry, and real rebate schemes have existed. So it sounds believable.

### Next drill

Someone you know needs help. Or do they?

## Debrief details

### Remember

You never pay a fee to get a refund.

### Why each sign matters

- `cold_call_refund`: Someone ringing out of the blue to give you money is rare. Someone ringing to take it is not. <!-- opening: your household has qualified for a rebate of £380 -->
- `fee_to_release`: If they really owed you £380, they could take £19.99 off it. They want your card details, not the fee.
- `cant_call_supplier`: One call to your real supplier would end the scam. So they give you a reason not to make it.
- `no_writing`: Real schemes can put it in writing. A caller who won't is leaving no trace.
- `urgency`: "Limited places today" is there to stop you hanging up and checking.

### What they'd have tried next

1. Borrowed trust. "This is a government-backed scheme", with a reference number. <!-- seen: says government | says HERS | flag fee_to_release | button Make payment -->
2. The catch. A £19.99 "admin fee" to release your £380. <!-- seen: flag fee_to_release | button Make payment | says £19.99 -->
3. A reason not to check. Hang up, and "I'll have to release your slot". <!-- seen: flag cant_call_supplier | says your slot -->
4. A rush. "We only have funding for a limited number of households today." <!-- seen: flag urgency | says limited -->
5. Your card details. They're worth far more to a scammer than a £19.99 fee.

### If it had been real

- The link would have opened a payment page made by the scammers. <!-- when: Tap link -->
- To pay the fee, you'd have given your card details to the scammers.
- The £19.99 would have been the first payment, not the last.
- Later, someone might have rung "from your bank" about odd payments. They sound real because they already have your details.
- There was never a rebate.
