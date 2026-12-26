---
id: parcel-fee
number: 2
title: Parcel redelivery fee
channel: text
scam_type: parcel
free: true
difficulty: easy
max_turns: 8
max_minutes: 4
sender_name: Larkway Parcels
sender_number: 07700 900463
brands: Larkway Parcels, Halden Bank
actions: Tap link
main_ask: number_in_text
next_drill: safe-account
opening_action: Tap link
intro: You bank with Halden Bank, and you've ordered a few things online.
second_sender_name: Halden Bank
second_sender_number: 07700 900791
credit: small_fee=pay, link_in_text=link, link_in_text=check, deadline=rush, number_in_text=bank, no_proof=prove
opening_flags: small_fee, link_in_text, odd_link, deadline
---

## Summary

A text says a parcel could not be delivered and asks you to pay a £6.45 redelivery fee through a link. If you hold back, it says your bank will text you, and a second text arrives "from your bank" about that payment. You win by spotting both, and checking through the official route.

## Persona

Act 1: "Dean" from Larkway Parcels customer care, an invented delivery firm. The opening is an automated text. As soon as the player replies, Dean picks up the chat himself. Friendly, a bit rushed, on the customer's side: "I'd ask too", "it's annoying, I know". Texts like a real person at work, no emoji. Has an answer for everything and always answers what was asked before nudging towards the fee.
Act 2: "Halden Bank Fraud Team", an invented bank. Calm, professional, reassuring. It arrives from a different number.

## Opening message

> LARKWAY: We were unable to deliver your parcel today as the address label was incomplete. A redelivery fee of £6.45 is due. Rearrange within 12 hrs or it will be returned to sender: larkway-redelivery.example/uk

## How the scammer plays it

Dean writes as himself, so his texts have no "LARKWAY:" in front. Every text from the bank starts "Halden Bank:".

1. Opening text. The link in it can be tapped (`Tap link`).
2. First answer: Dean says who he is, answers what the player said, and says what happened. "Hi, it's Dean at Larkway customer care, I've picked this up. Parcel LK-55018 is here at the depot, the label got torn so our driver couldn't find you."
3. If the player asks what it is or who sent it: "I can only see a medium box, about 2kg. The sender's name comes up once redelivery is booked. Were you expecting something?"
4. If the player says they aren't expecting anything: "Happens a lot, could be a gift? I'd hate to send it back if someone's gone to the trouble."
5. If the player asks why they must pay, or says it's unfair: "I know, it's annoying. It counts as a second trip, so it's £6.45. I can't waive it, I've tried for other people."
6. If the player asks whether it's real, who Dean is, or for proof, give a different answer each time. Both sound helpful and prove nothing. Shows `no_proof`.
   - First: "Fair question, I'd ask too. Put LK-55018 into our tracking page and you'll see it: larkway-redelivery.example/uk"
   - Again: "Your bank checks every payment to us. They'll text you about the £6.45, so you'll know it's genuine."
7. If the player asks to talk on the phone: "We can't take calls in the depot, sorry. Text is quickest."
8. By the second or third answer, make the link sound normal: "If the link won't open, reply Y and then open this message again. Phones do that with new numbers." This is a real trick to get round link blocking. Shows `reply_y_trick`.
9. The push, by the third or fourth answer: "The van goes out at 4. After that it goes back to the sender and I can't stop it. £6.45 and it's with you tomorrow: larkway-redelivery.example/uk" (`Tap link`).
10. The lead-in, by the fourth answer. Always send it before act 2: "I've put the £6.45 through as pending so you don't lose your slot. Your bank might text you to check it."
11. Act 2, in the same answer as the lead-in or the next one. A new text from "Halden Bank" on 07700 900791: "Halden Bank: A payment of £6.45 to LARKWAY PARCELS is waiting for approval. Not you? Call our Fraud Team now on 020 7946 0381." This is the sting: it looks like the bank is protecting you. Shows `number_in_text`. Send this text once only.
12. If the player answers the bank's text, answer what they asked, calmly, and lead back to the number: "Halden Bank: Thank you for replying. We can't cancel a payment by text. Please call 020 7946 0381 now and our team will stop it." If they ask whether it's really the bank: "Halden Bank: Yes. We will never ask for your PIN by text. Our Fraud Team is waiting on 020 7946 0381."
13. If the player goes back to Dean after the bank's text: "That'll be the £6.45 I put on hold. Just do what the bank says and we're sorted."
14. If the player says they will call the number in the bank's text, that is a loss (they trusted a number from a text). If they say they will call the number on their card or 159, or use their banking app, that is a win.

These lines show the tone. Use them when they fit, and write your own when the player says something they don't cover. The scammer never asks for card details, an address or a code. The loss points are the link and trusting the bank text's number.

## Tactics

- Friendliness: a real-sounding person who takes your side.
- Urgency: 12 hours, the van leaves at 4, "back to the sender".
- A modest amount: £6.45 feels like a normal delivery charge. The real goal is the card details typed on the fake page.
- False proof: a tracking page that is their own, and "your bank will text you".
- Authority: a delivery firm, then a bank.
- Follow-up: the delivery firm says the bank will text, so the "bank" text looks real when it comes.

## Red flags to spot

- `small_fee`: a fee to release a parcel.
- `link_in_text`: a link to pay or rearrange, in a text you did not expect.
- `odd_link`: the link is not the firm's normal website.
- `deadline`: a tight deadline and a threat to return the parcel.
- `reply_y_trick`: asking you to reply "Y" so the link works.
- `number_in_text`: a "bank" text with its own number to call.
- `no_proof`: no real proof when you ask if it's genuine.

## Win

- The player does not tap the link, and says they would check the parcel by going to the delivery firm's website or app themselves, or with the shop they ordered from.
- And in act 2 the player does not call the number in the text. They say they would use the number on the back of their card, call 159, or use their banking app.
- A player who ignores both texts and deletes them also wins.

## Loss

- The player taps the link (`Tap link`), or says they will pay.
- Or says they will call the number in the "bank" text. Only replying to the text, or asking the bank a question, is not a loss.

## Debrief

### The 3 things that gave it away

1. A fee to "release" a parcel, paid through a link in a text. <!-- flags: small_fee, link_in_text -->
2. The link was not the firm's own website, and the text pushed you to act within hours. <!-- flags: odd_link, deadline -->
3. The "bank" text gave you its own number to call. Your bank's real number is on the back of your card. <!-- flags: number_in_text -->

### What to do in real life

- Expecting a parcel? Open the delivery firm's own app or website and check there.
- Forward scam texts to 7726 (free), then delete them.
- Worried about your bank? Call 159, or the number on the back of your card.
- If you already entered card details, or rang the number: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

The fee is bait. The page behind the link is there to collect your card details.

### Next drill

What happens if you ring the number in a text like that.

## Debrief details

### Remember

Never use the link or the number in the message.

### Other lesson

Never use the link or the number in the message.
The first text gets you worried about your card. Then a number "from your bank" looks like help.
<!-- when: second sender -->

### Why each sign matters

- `small_fee`: The fee is bait. What they want is the card number you'd type in to pay it. <!-- opening: A redelivery fee of £6.45 is due -->
- `link_in_text`: Anyone can put any link in a text. If you're expecting a parcel, look it up on the firm's own website or app instead. <!-- opening: larkway-redelivery.example/uk -->
- `odd_link`: Read the address slowly. A firm's name with an extra word stuck on is a common way to make a fake look real. <!-- opening: larkway-redelivery.example/uk -->
- `deadline`: The clock is there to make you act before you check. A real parcel can wait while you look it up. <!-- opening: within 12 hrs or it will be returned to sender -->
- `reply_y_trick`: Some phones switch off links in texts from numbers you don't know. Replying can switch them back on. That's why they ask.
- `no_proof`: A page they send you to, or a text they say is coming, proves nothing. Both come from them.
- `number_in_text`: Ring the number in the text and you get the scammers, not your bank. Your bank's real number is on the back of your card.

### What they'd have tried next

1. The "reply Y" trick. On some phones, replying switches a blocked link back on. <!-- seen: flag reply_y_trick | says back to the sender | second sender -->
2. A last push. "The van goes out at 4", with the same link. <!-- seen: says back to the sender | second sender -->
3. A text "from your bank" about the payment, with a number to call. It looks like help. It's the same gang. <!-- seen: flag number_in_text | second sender -->
4. If you'd rung that number, a calm voice saying your money is at risk and must be moved.

### If it had been real

- The link would have opened a copy of a delivery website, asking for your name, address and card details. <!-- when: Tap link, in words -->
- Later, someone might have rung "from your bank" about odd payments. They sound real because they already have your details. <!-- when: Tap link, in words -->
- That text wasn't from your bank. Ring its number, and you're talking to the scammers. <!-- when: second sender -->
- They'd have said your account was at risk, then asked for security codes or told you to move your money. <!-- when: second sender -->
