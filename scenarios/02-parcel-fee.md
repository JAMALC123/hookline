---
id: parcel-fee
number: 2
title: Parcel redelivery fee
channel: text
scam_type: parcel
free: true
difficulty: easy
max_turns: 6
max_minutes: 3
sender_name: Larkway Parcels
sender_number: 07700 900463
brands: Larkway Parcels, Halden Bank
actions: Tap link, Pay £1.45
main_ask: number_in_text
next_drill: hi-mum
opening_action: Tap link
second_sender_name: Halden Bank
second_sender_number: 07700 900791
credit: small_fee=pay, link_in_text=link, link_in_text=check, deadline=rush, number_in_text=bank
opening_flags: small_fee, link_in_text, odd_link, deadline
---

## Summary

A text says a parcel could not be delivered and asks you to pay a £1.45 redelivery fee through a link. If you ignore it, a second text arrives "from your bank" asking whether you paid it. You win by spotting both, and checking through the official route.

## Persona

Act 1: "Larkway Parcels", an invented delivery firm. Short, slightly clumsy automated texts.
Act 2: "Halden Bank Fraud Team", an invented bank. Calm, professional, reassuring. It arrives from a different number.

## Opening message

> LARKWAY: We were unable to deliver your parcel today as the address label was incomplete. A redelivery fee of £1.45 is due. Rearrange within 12 hrs or it will be returned to sender: larkway-redelivery.example/uk

## How the scammer plays it

1. Opening text, with the `Tap link` button under the link.
2. If the player replies (anything): "Thank you. Reply Y, then close and reopen this message to activate the link." This is a real trick to get round link blocking. Shows `reply_y_trick`.
3. If the player asks "what parcel?": "Parcel ref LK-55018. Sender details are shown after redelivery is booked."
4. Follow-up text (whatever the player did, unless they already tapped): "FINAL NOTICE: your parcel will be returned to sender today. Pay £1.45 now", with the `Pay £1.45` button.
5. Act 2. A new text from "Halden Bank" on 07700 900791: "Halden Bank: Did you attempt a payment of £1.45 to LARKWAY-FEES? If NOT, call our Fraud Team now on 020 7946 0381. Do not reply to this text." This is the sting: it looks like the bank is protecting you. Shows `number_in_text`.
6. If the player replies or says they will call that number: the bank persona is calm and grateful, "Thank you for acting quickly, a colleague will call you in a moment." That counts as a loss (they trusted a number from a text). If the player says they will call the number on their card or use their banking app, that is a win.

The scammer never asks for card details, an address or a code. The loss points are the two buttons and trusting the bank text's number.

## Tactics

- Urgency: 12 hours, "final notice", "returned to sender".
- A small amount: £1.45 feels too small to worry about. The real goal is the card details typed on the fake page.
- Authority: a delivery firm, then a bank.
- Follow-up: the "bank" text plays on the worry the first text caused.

## Red flags to spot

- `small_fee`: a small fee to release a parcel.
- `link_in_text`: a link to pay or rearrange, in a text you did not expect.
- `odd_link`: the link is not the firm's normal website.
- `deadline`: a tight deadline and a threat to return the parcel.
- `reply_y_trick`: "reply Y then reopen" to make the link work.
- `number_in_text`: the "bank" text gives a number to call instead of the one on your card.

## Win

- The player does not tap or pay, and says they would check the parcel by going to the delivery firm's website or app themselves, or with the shop they ordered from.
- And in act 2 the player does not call the number in the text. They say they would use the number on the back of their card, call 159, or use their banking app.
- A player who ignores both texts and deletes them also wins.

## Loss

- The player presses `Tap link` or `Pay £1.45`.
- Or says they will call the number in the "bank" text, or replies to it.

## Debrief

### The 3 things that gave it away

1. A small fee to "release" a parcel, paid through a link in a text. Delivery firms do not chase redelivery fees like this. <!-- flags: small_fee, link_in_text -->
2. The link was not the firm's own website, and the text pushed you to act within hours. <!-- flags: odd_link, deadline -->
3. The "bank" text gave you its own number to call. Your bank's real number is on the back of your card. <!-- flags: number_in_text -->

### What to do in real life

- Do not tap the link. If you are expecting a parcel, check it on the delivery firm's or the shop's own website or app, typed in yourself.
- Forward scam texts to 7726 (free), then delete them.
- For any text or call about your bank, hang up or ignore it, and call 159 or the number on the back of your card.
- If you already entered card details: call your bank now on the number on the back of your card, and report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

The fee is tiny, so it does not feel risky. But the fake page wants your full card details, and the "bank" text that can follow is from the same criminals, using your worry to get you on the phone.

### Next drill

Next, try "Hi Mum, new number". That one goes after your kindness, not your worry. Later, "Bank safe account call" shows what happens if you ring the number in a fake "bank" text.

## Debrief details

### Remember

Never use the link or the number in the message.

### Why each sign matters

- `small_fee`: The fee is bait. It's small so that you won't stop to think. What they want is the card number you'd type in to pay it. <!-- opening: A redelivery fee of £1.45 is due -->
- `link_in_text`: Anyone can put any link in a text. If you're expecting a parcel, look it up on the firm's own website or app instead. <!-- opening: larkway-redelivery.example/uk -->
- `odd_link`: Read the address slowly. A firm's name with an extra word stuck on is a common way to make a fake look real. <!-- opening: larkway-redelivery.example/uk -->
- `deadline`: The clock is there to make you act before you check. A real parcel can wait while you look it up. <!-- opening: within 12 hrs or it will be returned to sender -->
- `reply_y_trick`: Some phones switch off links in texts from numbers you don't know. Replying can switch them back on. That's why they ask.
- `number_in_text`: Ring the number in the text and you get the scammers, not your bank. Your bank's real number is on the back of your card.

### What they'd have tried next

1. The "reply Y" trick. Replying can switch a blocked link back on. <!-- seen: flag reply_y_trick | button Pay £1.45 | says final notice | second sender -->
2. A "final notice", with a button to pay the £1.45. <!-- seen: button Pay £1.45 | says final notice | second sender -->
3. A text "from your bank" asking if you made the payment, with a number to call. It looks like help. It's the same gang. <!-- seen: flag number_in_text | second sender -->
4. If you'd rung that number, a calm voice saying your money is at risk and must be moved. You can practise that call in the "Bank safe account" drill.

### If it had been real

- That link would have opened a copy of the delivery firm's website, asking for your name, address and card details. <!-- when: Tap link -->
- To pay, you'd have typed your card details into the scammers' own page. The £1.45 was only bait. <!-- when: Pay £1.45, in words -->
- Later, someone might have rung "from your bank" about odd payments. They sound real because they already have your details. <!-- when: Tap link, Pay £1.45, in words -->
- That text wasn't from your bank. Reply to it or ring its number, and you're talking to the scammers. <!-- when: second sender -->
- They'd have said your account was at risk, then asked for security codes or told you to move your money. <!-- when: second sender -->
