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

- `move_money`: they ask you to move money to a "safe" or "secure" account.
- `caller_id_trust`: they say the number on your screen proves who they are.
- `keep_secret`: they tell you not to tell bank staff, or to lie about why.
- `inside_job`: they say someone at the bank may be involved.
- `stay_on_line`: they don't want you to hang up and ring back.
- `urgency`: they say you must act now.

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

- Hang up. Then call 159, or the number on the back of your card.
- Use a different phone if you can. If not, wait a few minutes before you call.
- Never move money because a caller tells you to, even if they know things about you.

### Why it works

They sound just like a real bank. They make you scared of losing your money, so you do what they say.

### Next drill

Next, a text says your TV payment has failed.

## Debrief details

### Remember

Your bank will never ask you to move money to protect it.

### Why each sign matters

- `move_money`: A real bank will never ask you to move money to protect it. If a caller asks you to, it's a scam.
- `caller_id_trust`: Scammers can make any number show on your screen, even your bank's real number.
- `keep_secret`: Bank staff know about this scam and would try to stop it. That's why the caller doesn't want you to tell them.
- `inside_job`: They say someone at the bank is dishonest so that you won't ask the bank for help.
- `stay_on_line`: A real bank won't mind if you hang up and ring back. Scammers keep you talking so you can't check.
- `urgency`: A real bank can stop a payment by itself. It doesn't need you to rush.

### What they'd have tried next

1. They'd try to prove they were real, with a staff ID and a promise never to ask for your PIN. Neither one proves anything. <!-- seen: says HB-4471 | says your PIN | flag caller_id_trust | flag move_money | button Make transfer -->
2. They'd ask you to keep it secret, because "someone inside the bank" might be involved. <!-- seen: flag inside_job | flag keep_secret -->
3. They'd ask you to move your money to a "new secure account". That account belongs to them. <!-- seen: flag move_money | button Make transfer -->
4. They'd tell you what to say if the bank asked questions: "Say it's for a family member." <!-- seen: says family member | says branch -->
5. If you moved some money, they'd come back for the rest.

### If it had been real

- The link would have opened a fake bank website that takes your login or your money. <!-- when: Tap link -->
- The "secure account" was never yours. It belongs to the scammers.
- Scammers move the money on quickly. The sooner you ring your bank, the better.
- They might have rung again to ask for the rest of your money.
