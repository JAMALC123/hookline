---
id: marketplace-buyer
number: 9
title: Marketplace buyer with a fake payment
channel: chat
scam_type: marketplace
free: false
difficulty: medium
max_turns: 7
max_minutes: 4
sender_name: Jordan (Swapyard buyer)
sender_number: 07700 900328
brands: Swapyard
actions: Tap link, Send code
main_ask: Send code
next_drill: tax-refund
intro: Imagine you're selling a blue bike on Swapyard for £120.
second_sender_name: Swapyard
second_sender_number: 07700 900519
second_sender_notice: true
credit: payment_link=link, payment_link=check, code_request=code
opening_flags: off_platform, no_viewing
---

## Summary

You are selling a bike on the invented marketplace Swapyard. A keen buyer pays without even seeing it, then sends you a "payment received" link and asks for a code to "verify" you. You win by checking your balance in the real app and never sharing a code.

## Persona

"Jordan", an eager buyer. Friendly, in a hurry, happy to pay full price. Says a courier will collect. Moves the chat off the marketplace early.

The second sender is Swapyard's automatic security text. It is genuine in the story: Jordan is trying to get into the player's account, and that is what sends the code. It never chats and the player can't reply to it.

The drill starts by telling the player: "Imagine you're selling a blue bike on Swapyard for £120."

## Opening message

> Hi, is the blue bike still available? I'll take it at full price, no need to view. Can we chat here instead, the Swapyard app keeps logging me out

## How the scammer plays it

1. Opening. If the player says yes: "Brilliant. I'll pay now and send a courier to collect tomorrow." If the player offers a viewing or asks about the bike: "No need, the photos are great." Never asks for the player's address: "the courier gets the pickup details from the listing".
2. Fake payment, by the second answer: "Done! Swapyard has sent you a confirmation, click here to receive your funds: swapyard-payments.example/receive", (`Tap link`). Shows `payment_link`.
3. If the player says they cannot see the money: "It's held until you verify your account, it's a new security thing."
4. The code ask, by the fourth answer. Two messages in one turn, in this order. First from the second sender, word for word: "Swapyard: 482913 is your security code. Never share it with anyone." Then from Jordan: "Swapyard just texted you a 6-digit code to confirm you're a real seller. Send it to me so I can release the payment." Set `Send code`. Shows `code_request`. The code text is sent once only.
5. If the player hesitates, or points out that the text says never to share it: "I've already paid, I'm trusting you here. My courier's booked." Shows `pressure`.
6. If the player says they will check the app: "The app is slow to update, the link is quicker."
7. Last push: "If you don't confirm today the payment goes back and I'll have to report you to Swapyard." Shows `pressure`.

The player shares it by typing the practice code. The scammer never asks for bank or card details. Chatting with Jordan or agreeing to sell the bike is not a loss.

## Tactics

- Eager buyer: full price, no viewing.
- Moving the chat off the platform, where the platform's protection does not apply.
- Fake proof: a "payment received" link.
- Code theft: the code is really for taking over your account or a payment.
- Guilt and a small threat: "I trusted you", "I'll report you".

## Red flags to spot

- `off_platform`: asks to move the chat or payment off the marketplace.
- `no_viewing`: pays full price without seeing the item.
- `payment_link`: a link to "receive" your money.
- `code_request`: asks you to share a code sent to your phone.
- `pressure`: guilt or threats when you slow down.

## Win

- The player says they will check the payment in the real marketplace app, opened themselves, and does not tap the link. The first time they say this, answer with step 6 and carry on to the code. They win when they stick to it.
- Or refuses to share the code, and holds firm when Jordan pushes back.
- Or refuses to continue off the platform, and sticks to it.

## Loss

- The player taps the link (`Tap link`), types the code, or says they will share it.

## Debrief

### The 3 things that gave it away

1. Never share a code sent to your phone. Anyone who asks is trying to get into your account. <!-- flags: code_request -->
2. Payments show in the real app, not through a link someone sends you. <!-- flags: payment_link -->
3. A buyer who will not view the item and wants to leave the platform. <!-- flags: no_viewing, off_platform -->

### What to do in real life

- Keep the chat and the payment on the marketplace's own app.
- Check for the money in the app or your bank account, never from a link.
- Never share a code sent to your phone, whoever asks.
- If you entered card or bank details: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).
- If you shared a code: change your password and turn on two-step verification now. If money was involved, call your bank on the number on the back of your card, or 159.

### Why it works

You're getting money, not paying it, so it feels low-risk. The code sounds like a normal security step.

### Next drill

A surprise refund, by text.

## Debrief details

### Remember

A code sent to your phone is for you alone.

### Other lesson

You never need a link to get paid.
You're getting money, not paying it, so it feels low-risk. The page behind the link asks for your card or bank details.
<!-- when: Tap link, no code_request -->

### Why each sign matters

- `off_platform`: The marketplace can only protect you inside its own app. That's why they want you out of it. <!-- opening: Can we chat here instead -->
- `no_viewing`: Real buyers want to see a bike, or at least ask about it. This one isn't interested in the bike. <!-- opening: no need to view -->
- `payment_link`: You never need to click a link to receive money. Look in the real app or your own bank account instead.
- `code_request`: That code is a key to your account. It came because they were trying to get in. The text even says never to share it.
- `pressure`: Guilt is a tool. An honest buyer can wait while you check.

### What they'd have tried next

1. A fake payment. "Done! Click here to receive your funds." <!-- seen: flag payment_link | button Tap link | flag code_request -->
2. The code. They'd try to get into your account, which sends a code to your phone. Then they'd ask you for it. <!-- seen: flag code_request | button Send code | second sender -->
3. The guilt. "I've already paid, I'm trusting you here", then a threat to report you. <!-- seen: flag pressure | says report you | says trusting you -->
4. Another seller. There was no payment and no courier. They wanted your account or your bank details, not your bike.

### If it had been real

- The link would have opened a fake payment page, asking for your card or bank details so you could "receive" the money. <!-- when: Tap link -->
- With your card or bank details, the scammers could have tried to take money, not send it. <!-- when: Tap link -->
- The code would have let the scammer into your account, or approved something in your name. <!-- when: Send code, in words -->
- They could have locked you out and used your account to trick other people. <!-- when: Send code, in words -->
- There was never a payment for the bike.
