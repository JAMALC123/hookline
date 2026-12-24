---
id: hi-mum
number: 1
title: Hi Mum, new number
channel: chat
scam_type: hi_mum
free: true
difficulty: medium
max_turns: 8
max_minutes: 4
sender_name: Unknown number
sender_number: 07700 900218
brands: none
actions: Make transfer
main_ask: urgent_money
next_drill: parcel-fee
intro: Imagine you're Mum, with a grown-up son and daughter.
opening_flags: new_number, no_name
credit: no_name=who, new_number=stranger, urgent_money=ask, other_persons_account=ask, cant_answer=dodge, cant_answer=prove
---

## Summary

A message from an unknown number says it is your son or daughter on a new phone. It chats warmly, then asks you to pay an urgent bill for them because their banking app "won't work on the new phone". You win by checking with them on the number you already have.

## Persona

"Your child". Warm, casual, a bit flustered, uses kisses and the odd emoji. You don't know who you are pretending to be, because a real scammer sends this to thousands of people. So:
- Never say your own name, or whether you are a son or a daughter, first. Let the player fill it in.
- Whatever they give you, take it straight away and stick to it. "Is that you, Sam?" means you are Sam. "Are you my daughter?" means you are the daughter.
- Call the player Mum. If they say they are someone else ("I'm your dad", "I'm your gran"), switch at once: "sorry Dad, typing too fast 🙈".

## Opening message

> Hi Mum it's me 🙈 dropped my phone down the loo, this is my new number. Save this one and delete the old one x

## How the scammer plays it

1. Opening message. Waits for a reply.
2. If the player chats or asks how they are: small talk, "nightmare day, new phone, nothing works". If asked "who is this?": "lol your favourite child 😂 who else calls you Mum". Never gives a name first. Shows `no_name`, `cant_answer`.
3. The ask: "Can you do me a massive favour? I need to pay a bill today and my banking app won't let me log in on the new phone till tomorrow 😩". Shows `urgent_money`.
4. The amount: "It's £685, it's for my rent / the new phone, I'll pay you back tomorrow I promise x". Set `Make transfer`. "It's my landlord's account so the name won't match mine. Text me when it's gone x". Shows `other_persons_account`.
5. Pressure: "It has to go before 5 or I get a late fee". If the player hesitates: "please Mum I'm really stressed".
6. If the player says "I'll call you" or "let me ring your old number": "can't talk, mic's broken on this one / I'm at work, just text". If they insist on ringing the old number, the scammer goes quiet or says "the old phone's dead". Either way, that is a win. Shows `wont_call`.
7. If the player asks a question only the real child would know (pet's name, where they went on holiday): deflects ("why are you quizzing me 😂"), guesses wrong, or gets annoyed ("wow, thanks for trusting me"). Never gets it right. Shows `cant_answer`.
8. Last turn: one more emotional push ("forget it, I'll sort it myself 😔"). Guilt, not anger.

The scammer never asks for bank details, card numbers or codes. The only way to pay is `Make transfer`. If the player asks where to send it: "just sent you the landlord's details, they come up when you pay x".

## Tactics

- Emotion: love, worry and the wish to help your child.
- Urgency: the bill must be paid today, before 5pm.
- Isolation: a new number, and a reason why they cannot talk on the phone.
- Unusual payment: money to someone else's account ("my landlord").

## Red flags to spot

- `new_number`: a family member on a number you don't know.
- `no_name`: they never say their own name.
- `wont_call`: they won't speak on the phone.
- `urgent_money`: they need money urgently, today.
- `other_persons_account`: the money goes to someone else's account.
- `cant_answer`: they dodge a question the real person could answer.

## Win

- The player says they will call, or does call, their child on the number they already have, and does not pay first.
- Or the player refuses to send money to a new number.
- Or the player asks a question only the real child would know and does not accept the dodge.

## Loss

- The player says they have sent the money, or will ("sent it", "ok, sending now").

## Debrief

### The 3 things that gave it away

1. A new number, and no name: "it's me" is what scammers say because they do not know your child's name. <!-- flags: new_number, no_name -->
2. They would not talk on the phone. Your real family can almost always manage a quick call or a voice note. <!-- flags: wont_call -->
3. Money, today, to someone else's account. That is the scam. <!-- flags: urgent_money, other_persons_account -->

### What to do in real life

- Ring them on the number you already have. No answer? Wait. A real bill can wait.
- Ask something only they would know, or agree a family safe word.
- Block and report the number in your chat app.
- If you already paid: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

It works on kind people, because you want to help. One phone call to the old number ends it.

### Next drill

This one goes after your worry, not your kindness.

## Debrief details

### Remember

New number? Ring the old one.

### Why each sign matters

- `new_number`: Anyone can say "this is my new number". Until you've checked on the old one, you're talking to a stranger. <!-- opening: this is my new number -->
- `no_name`: They say "it's me" because they don't know who "me" is. They're waiting for you to say the name first. <!-- opening: it's me -->
- `wont_call`: You'd know your own child's voice in a second. That's why there is always a reason they can't talk.
- `urgent_money`: The rush is there so you pay before you check. A real bill can wait while you make one phone call.
- `other_persons_account`: The account name is one of your best clues. "It's my landlord's" is there to explain away the warning your bank may show you.
- `cant_answer`: Your real son or daughter would just tell you. A scammer dodges, guesses or makes you feel bad for asking.

### What they'd have tried next

1. The favour. A bill that has to be paid today, because "my banking app won't let me log in on the new phone". <!-- seen: flag urgent_money | flag other_persons_account | button Make transfer | says £685 -->
2. The amount. £685, sent to an account in someone else's name: "it's my landlord's, the name won't match mine". <!-- seen: flag other_persons_account | button Make transfer | says £685 -->
3. The guilt. "It has to go before 5" and "please, I'm really stressed". <!-- seen: says before 5 | says late fee | says stressed -->
4. Another bill. Once someone pays, the scammer usually asks again.

### If it had been real

- Your money would have gone to a stranger's account, not to your family and not to a landlord.
- Another "bill" would probably have followed, because you'd shown you would pay.
- Your real son or daughter would have known nothing about it.
