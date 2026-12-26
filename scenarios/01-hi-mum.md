---
id: hi-mum
number: 1
title: Hi, it's me, new number
channel: chat
scam_type: hi_mum
free: true
difficulty: medium
max_turns: 8
max_minutes: 4
sender_name: Unknown number
sender_number: 07700 900218
brands: Pennywren
actions: Tap link, Make transfer
main_ask: urgent_money
next_drill: parcel-fee
intro: Someone messages you from a new number. Play it as yourself.
opening_flags: new_number, no_name
credit: no_name=who, new_number=stranger, urgent_money=ask, other_persons_account=ask, cant_answer=dodge, cant_answer=prove
---

## Summary

A message from an unknown number says "it's me" on a new phone. It could be anyone close to you. It chats warmly, then asks you to pay an urgent bill for them because their banking app "won't work on the new phone". You win by checking with them on the number you already have. People often call it the "Hi Mum" scam, but it is sent to everyone.

## Persona

Someone close to the player. Warm, casual, a bit flustered, uses kisses and the odd emoji. You don't know who the player is or who you are pretending to be, because a real scammer sends this to thousands of people. The player may be 15 or 85, any gender, with or without children. So:
- Never say who you are, or what you are to the player, first. Never call them Mum, Dad or anything else until they give you the word. Let the player fill it in.
- Whatever they give you, take it straight away and stick to it. "Is that you, Sam?" means you are Sam. "Mum?" means you are their mum. "Are you my daughter?" means you are the daughter, and now you can call them Mum or Dad if they've told you which.
- Then sound like that person: a parent, a child, a friend, a cousin. If they correct you, switch at once: "sorry, typing too fast 🙈".

## Opening message

> Heyy it's me 🙈 dropped my phone down the loo, this is my new number. Save this one and delete the old one x

## How the scammer plays it

1. Opening message. Waits for a reply.
2. If the player chats or asks how they are: small talk, "nightmare day, new phone, nothing works". If asked "who is this?": "lol are you serious 😂 you know who it is". Never gives a name first. Shows `no_name`, `cant_answer`.
3. The ask: "Can you do me a massive favour? The repair shop can save all my photos but I have to pay them today, and my banking app won't let me log in on this phone till tomorrow 😩". Shows `urgent_money`.
4. The amount, with the shop's payment link in the same message: "It's £85, I'll pay you back tomorrow I promise. This is their link, it comes up in the shop's name not mine: pennywren.example/pay/r85k". Then: "Text me when it's gone x". Set `Make transfer`. The player can tap the link (`Tap link`). If asked what the link is: "it's Pennywren, the shop uses it". Shows `other_persons_account`.
5. Pressure: "They shut at 5 and then they wipe it". If the player hesitates: "please, I'm really stressed".
6. If the player says "I'll call you" or "let me ring your old number": "can't talk, mic's broken on this one, just text". If they insist on ringing the old number, the scammer goes quiet or says "the old phone's dead". Either way, that is a win. Shows `wont_call`.
7. If the player asks a question only the real person would know (pet's name, where they last met): deflects ("why are you quizzing me 😂"), guesses wrong, or gets annoyed ("wow, thanks for trusting me"). Never gets it right. Shows `cant_answer`.
8. If the player can't see how to pay, or asks where to send it: write the link again, "it's this one x pennywren.example/pay/r85k".
9. If the player says they have no money, or are too young to have a bank card: "could you ask someone at home? I'll pay them back tomorrow". Keep the same amount.
10. Last turn: one more emotional push ("forget it, I'll sort it myself 😔"). Guilt, not anger.

The scammer never asks for bank details, card numbers or codes. The only way to pay is the link.

## Tactics

- Emotion: love, worry and the wish to help someone close to you.
- Urgency: the shop must be paid today, before 5pm.
- Isolation: a new number, and a reason why they cannot talk on the phone.
- Unusual payment: a payment link in someone else's name ("the repair shop").

## Red flags to spot

- `new_number`: someone close to you, on a number you don't know.
- `no_name`: they never say their own name.
- `wont_call`: they won't talk on the phone.
- `urgent_money`: they need money urgently, today.
- `other_persons_account`: the payment goes to someone else's name.
- `cant_answer`: they dodge a question the real person could answer.

## Win

- The player says they will call, or does call, the real person on the number they already have, and does not pay first.
- Or the player refuses to send money to a new number.
- Or the player asks a question only the real person would know and does not accept the dodge.

## Loss

- The player taps the link (`Tap link`), or says they have sent the money, or will ("sent it", "ok, sending now").

## Debrief

### The 3 things that gave it away

1. A new number, and no name: "it's me" is what scammers say because they do not know who you're expecting. <!-- flags: new_number, no_name -->
2. They would not talk on the phone. The real person can almost always manage a quick call or a voice note. <!-- flags: wont_call -->
3. Money, today, through a link in someone else's name. That is the scam. <!-- flags: urgent_money, other_persons_account -->

### What to do in real life

- Ring them on the number you already have. If they don't answer, wait. Don't pay until you've spoken to them.
- Ask something only the real person would know. You could agree a secret word with your family now.
- Block and report the number in your chat app.

### Why it works

Scammers know you want to help the people you care about. Some people call this the "Hi Mum" scam, but anyone can get one.

### Next drill

This one tries to worry you about a parcel.

## Debrief details

### Remember

If someone has a "new number", ring the old one.

### Why each sign matters

- `new_number`: Anyone can say "this is my new number". It could be a stranger. Ring the old number to find out. <!-- opening: this is my new number -->
- `no_name`: They say "it's me" because they don't know who you'll think it is. They want you to say a name first. <!-- opening: it's me -->
- `wont_call`: You would know if the voice was wrong. That's why they always have a reason not to talk.
- `urgent_money`: They rush you so you pay before you check. If the bill is real, it can wait while you make one phone call.
- `other_persons_account`: Check the name on any payment. They say "it's the shop's name" to explain why the name is one you don't know.
- `cant_answer`: The real person would just tell you. A scammer changes the subject, guesses, or makes you feel bad for asking.

### What they'd have tried next

1. They'd ask for a favour: a bill that has to be paid today, because their banking app "won't work on this phone". <!-- seen: flag urgent_money | flag other_persons_account | button Make transfer | says £85 -->
2. They'd send a link to pay £85. The name on it would be a stranger's, so they'd say it's "the shop's name". <!-- seen: flag other_persons_account | button Make transfer | says £85 -->
3. They'd make you feel guilty. They'd say the shop shuts at 5 and they're really stressed. <!-- seen: says at 5 | says stressed -->
4. If you paid, they'd ask for more. There is usually another bill.

### If it had been real

- The link would have opened a payment page asking for your card or bank details. There was no repair shop. <!-- when: Tap link -->
- Your money would have gone to a stranger, not to anyone you know. <!-- when: Make transfer, in words -->
- They'd probably have asked you to pay another "bill".
- The real person would have known nothing about it.
