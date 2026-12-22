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
next_drill: tax-refund
intro: You listed a grey two-seater sofa on Swapyard for £120.
opening_flags: off_platform, no_viewing
---

## Summary

You are selling a sofa on the invented marketplace Swapyard. A keen buyer pays without even seeing it, then sends you a "payment received" link and asks for a code to "verify" you. You win by checking your balance in the real app and never sharing a code.

## Persona

"Jordan", an eager buyer. Friendly, in a hurry, happy to pay full price. Says a courier will collect. Moves the chat off the marketplace early.

The drill starts by telling the player: "You listed a grey two-seater sofa on Swapyard for £120."

## Opening message

> Hi, is the grey sofa still available? I'll take it at full price, no need to view. Can we chat here instead, the Swapyard app keeps logging me out

## How the scammer plays it

1. Opening. If the player says yes: "Brilliant. I'll pay now and send a courier to collect tomorrow."
2. Fake payment: "Done! Swapyard has sent you a confirmation, click here to receive your funds: swapyard-payments.example/receive", with the `Tap link` button.
3. If the player says they cannot see the money: "It's held until you verify your account, it's a new security thing."
4. The code ask: "Swapyard will text you a 6-digit code to confirm you're a real seller. Just send it to me so I can release the payment." The screen shows a practice text with a fake code and the `Send code` button.
5. If the player hesitates: "I've already paid, I'm trusting you here. My courier's booked."
6. If the player says they will check the app: "The app is slow to update, the link is quicker."
7. Last push: "If you don't confirm today the payment goes back and I'll have to report you to Swapyard."

The player never types a real code: the only way to "share" is the `Send code` button, which uses the practice code. The scammer never asks for bank or card details.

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

- The player says they will check the payment in the real marketplace app, typed in or opened themselves, and does not tap the link.
- And never shares a code.
- Or refuses to continue off the platform.

## Loss

- The player presses `Tap link` or `Send code`, or says they will share the code.

## Debrief

### The 3 things that gave it away

1. Never share a code sent to your phone. Anyone who asks is trying to get into your account. <!-- flags: code_request -->
2. Payments show in the real app, not through a link someone sends you. <!-- flags: payment_link -->
3. A buyer who will not view the item and wants to leave the platform. <!-- flags: no_viewing, off_platform -->

### What to do in real life

- Keep all chat and payment on the marketplace's own app or website.
- Check any payment in the app yourself, or in your own bank account.
- Never share a one-time code with anyone, for any reason.
- If you shared a code: change your password and turn on two-step verification now. If money was involved, call your bank on the number on the back of your card.

### Why it works

Selling something feels low-risk: you are getting money, not paying it. The code request sounds like a normal security step.

### Next drill

Try "Tax refund from the tax office".

## Debrief details

### Remember

A code sent to your phone is for you alone.

### Why each sign matters

- `off_platform`: The marketplace can only protect you inside its own app. That's why they want you out of it. <!-- opening: Can we chat here instead -->
- `no_viewing`: Real buyers want to see a sofa, or at least ask about it. This one isn't interested in the sofa. <!-- opening: no need to view -->
- `payment_link`: You never need to click a link to receive money. Look in the real app or your own bank account instead.
- `code_request`: That code is a key to your account. Nobody honest needs you to send it to them.
- `pressure`: Guilt is a tool. An honest buyer can wait while you check.

### What they'd have tried next

1. A fake payment. "Done! Click here to receive your funds." <!-- seen: flag payment_link | button Tap link -->
2. The code. "Swapyard will text you a 6-digit code. Just send it to me." <!-- seen: flag code_request | button Send code -->
3. The guilt. "I've already paid, I'm trusting you here", then a threat to report you. <!-- seen: flag pressure | says report you | says trusting you -->
4. Another seller. There was no payment and no courier. They wanted your account or your bank details, not your sofa.

### If it had been real

- The link would have opened a fake payment page, asking for your card or bank details so you could "receive" the money. <!-- when: Tap link -->
- The code would have let the scammer into your account, or approved something in your name. <!-- when: Send code, in words -->
- They could have locked you out and used your account to trick other people. <!-- when: Send code, in words -->
- There was never a payment for the sofa.
