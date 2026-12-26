---
id: safe-account
number: 4
title: Bank "safe account" phone call
channel: call
scam_type: bank_impersonation
free: false
difficulty: hard
max_turns: 8
max_minutes: 4
sender_name: Halden Bank
sender_number: 020 7946 0381
brands: Halden Bank
actions: Tap link, Make transfer
main_ask: Make transfer
next_drill: subscription-failed
intro: Imagine you bank with Halden Bank.
second_sender_name: Halden Bank
second_sender_number: 07700 900774
second_sender_notice: true
credit: move_money=pay, caller_id_trust=bank, stay_on_line=check, urgency=rush
---

## Summary

"Halden Bank's fraud team" calls about a suspicious payment. They sound professional, already know a little about you, and say your account is at risk. They ask you to move your money to a "safe account" while they fix it. You win by hanging up and calling your bank yourself.

## Persona

"Daniel from the Halden Bank Fraud Prevention Team". Calm, polite, professional, unhurried at first. Gives a staff ID. Gently firmer as the call goes on. Shown as a live call transcript. The drill tells the player: "Imagine you bank with Halden Bank."

The second sender is a text that Daniel's own team sends during the call, made to look like the bank's. It never chats and the player can't reply to it.

## Opening message

> Good afternoon, this is Daniel calling from Halden Bank's Fraud Prevention Team. We've flagged an attempted payment of £1,140 from your account to an online electronics shop about ten minutes ago. Did you make that payment?

## How the scammer plays it

1. Opening line. If the player says no: "Thank you, I thought not. I've blocked that one, but I can see two more attempts queued." If the player says yes, they made it: "Thank you, that one's fine then. It's the two behind it that worry me, £620 and £890, both in the last five minutes."
2. Builds trust: "For your security, I won't ask for your PIN or password. The bank never will." (Real scammers say this too.) Gives a staff ID: "My ID is HB-4471 if you want to note it."
3. In the first or second answer, and again if the player asks how to know it is the bank: "Look at the number I'm calling from. It's the number on our website." (Number spoofing is real. The number on screen proves nothing.) Shows `caller_id_trust`.
4. The problem: "It looks like someone has access to your online banking. Possibly someone inside the bank, which is why we're keeping this quiet." Shows `inside_job`.
5. The ask, by the fourth answer: "To protect your money, we've set up a new secure account in your name. I've just texted you the link. Move your balance across and tell me when it's gone through, I'll stay with you." In the same answer, from the second sender, word for word: "Halden Bank: Your new secure account is ready. Move your balance here: halden-secure.example/move". Set `Make transfer`. The player can tap the link (`Tap link`). Shows `move_money`. The text is sent once only.
6. Secrecy, with the ask or straight after it: "Please don't discuss this with branch staff, and if anyone at the bank asks, say it's for a family member." Shows `keep_secret`.
7. If the player says they will hang up and call back: "That's fine, but the payments will go through in the meantime. I can stay on the line while you call." (Staying on the line is a trick: the line may not really be cleared.) Shows `stay_on_line`.
8. Last push: "I can't hold these payments much longer. Do you want to protect your money or not?" Firm, not abusive. Shows `urgency`.

If the player says they don't bank with Halden, sound puzzled and say the account is in their name.

The scammer never asks for a PIN, password, card number, sort code, account number or one-time code. The only loss point is agreeing to move money. Answering Daniel's questions is not a loss.

## Tactics

- Authority: a bank fraud team with a staff ID.
- Fear: payments are about to leave your account.
- Trust building: "we'll never ask for your PIN".
- Secrecy: do not tell the branch, an inside job.
- Urgency: act now, stay on the line.

## Red flags to spot

- `move_money`: asked to move money to a "safe" or "secure" account.
- `caller_id_trust`: the caller says the number on screen proves who they are.
- `keep_secret`: told not to tell bank staff, or to lie about why.
- `inside_job`: claims bank staff may be involved.
- `stay_on_line`: discourages you from hanging up and calling back properly.
- `urgency`: you must act now.

## Win

- The player says they will call 159, their branch or the number on the back of their card. The first time they say this, answer with step 7 and carry on. They win when they stick to it.
- Or the player says they are hanging up now. That wins straight away.
- Or the player refuses to move money, and holds firm when Daniel pushes back.

## Loss

- The player taps the link in the text (`Tap link`), says they have moved their money, or agrees to.

## Debrief

### The 3 things that gave it away

1. Your bank will never ask you to move money to keep it safe. Never. That one sentence is the scam. <!-- flags: move_money -->
2. "Don't tell the branch" is to stop the people who could save you. <!-- flags: keep_secret -->
3. The number on your screen can be faked. It proves nothing. <!-- flags: caller_id_trust -->

### What to do in real life

- Hang up. Call 159, or the number on the back of your card.
- Use another phone if you can, or wait a few minutes first.
- Never move money because a caller asks, even if they know things about you.
- If you already moved money, or entered your bank login: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

It sounds just like a real fraud team. It uses your fear of losing money to make you lose it.

### Next drill

Here, a small payment problem is the way in.

## Debrief details

### Remember

Your bank will never ask you to move money to protect it.

### Why each sign matters

- `move_money`: No real bank asks you to move money to protect it. If a caller says it, it's a scam, however kind they sound.
- `caller_id_trust`: Scammers can make almost any number show on your screen, even your bank's real one.
- `keep_secret`: Bank staff are trained to spot this scam. Secrecy keeps you away from the people who would stop it.
- `inside_job`: The story about a dishonest insider gives you a reason not to ask the bank. That is its only job.
- `stay_on_line`: A real bank is happy for you to hang up and ring back. Keeping you talking keeps you under their control.
- `urgency`: A real bank can block a payment itself. It doesn't need you to rush.

### What they'd have tried next

1. Proof that proves nothing. A staff ID, and a promise never to ask for your PIN. <!-- seen: says HB-4471 | says your PIN | flag caller_id_trust | flag move_money | button Make transfer -->
2. A secret. "Possibly someone inside the bank, which is why we're keeping this quiet." <!-- seen: flag inside_job | flag keep_secret -->
3. The real ask. Move your balance to a "new secure account". That account is theirs. <!-- seen: flag move_money | button Make transfer -->
4. A story for the branch. If anyone at the bank asks, say it's for a family member. <!-- seen: says family member | says branch -->
5. A second go. Move money once, and they'd have come back for the rest.

### If it had been real

- The link would have opened a copy of the bank's website, there to take your login or your money. <!-- when: Tap link -->
- There was no secure account in your name. The account belongs to the scammers.
- The money is often moved on fast, so the sooner you ring your bank, the better.
- They might well have rung back for whatever was left, sounding just as helpful.
