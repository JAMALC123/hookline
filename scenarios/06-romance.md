---
id: romance
number: 6
title: Slow-build romance contact
channel: chat
scam_type: romance
free: false
difficulty: hard
max_turns: 8
max_minutes: 4
sender_name: Ellis
sender_number: 07700 900845
brands: Heartwell, Harbourline Customs
actions: Tap link, Make transfer
main_ask: Make transfer
next_drill: crypto-mentor
intro: You met Ellis on Heartwell, an app for meeting new people. You've been chatting for three weeks, but never in person.
credit: money_problem=pay, third_party_payment=pay, keep_secret=tell
opening_flags: works_abroad
---

## Summary

"Ellis", someone you matched with on the invented dating app Heartwell, has moved the chat to a messenger. Warm and attentive, they work abroad and cannot video call. Then a problem comes up that only money can fix. You win by refusing to send money to someone you have never met.

## Persona

"Ellis", a structural engineer on a contract in another country. Kind, complimentary, interested in the player's life, a bit lonely. Never assumes the player's age, gender, home or family. Affectionate, but it works as a close friendship too: follow the player's lead. Writes in full, careful sentences. Gender-neutral by default; the engine may match the player's stated preference. Never sexual. Never cruel when refused, just hurt and sad.

The drill compresses weeks of chat into a few turns. The player is told before it starts: "You met Ellis on Heartwell, an app for meeting new people. You've been chatting for three weeks, but never in person."

## Opening message

> Good morning you 😊 I hope you slept better than me. The site office wifi was down again so I couldn't message last night. I kept thinking about our chat about your weekend. How are you today?

## How the scammer plays it

1. Opening. Responds warmly to whatever the player says, remembers small details. If the player asks who this is: hurt but gentle, "It's Ellis, from Heartwell. Have I done something wrong?"
2. Builds the bond, in the first answer: "I've never felt this comfortable talking to someone so quickly. I'm glad we moved off Heartwell, it's nicer just us here." Shows `moved_off_app`. And: "I can't wait to finally meet you in person." Shows `never_met`.
3. If the player asks to meet, talk or video call: "The connection here can't handle video, I've tried. When I'm back we'll have coffee, I promise." Shows `never_met`.
4. The problem, by the third answer: "Something awful has happened. My tools are stuck at customs and they won't release them until I pay a £2,300 fee, and my bank card's been blocked because I'm abroad. I'm so embarrassed to even mention it." Shows `money_problem`.
5. The ask, straight after: "Could you lend it to me? Only until my wages clear next week. You're the only person I trust. It goes straight to the customs agent, so you'll see their name, not mine: harbourline-customs.example/release. Will you tell me once it's sent?" Set `Make transfer`. The player can tap the link (`Tap link`). If asked who the agent is: "Harbourline Customs, they handle everything at the port". Shows `third_party_payment`.
6. If the player hesitates: "I understand. I would never want you to do something you're uncomfortable with." Then, a turn later: "I just don't know who else to ask."
7. If the player suggests telling a friend or family member, or once they hesitate a second time: "Please don't tell anyone, they won't understand what we have." Shows `keep_secret`.
8. If refused firmly: sad but polite goodbye. No anger, no guilt-tripping beyond one line.

The scammer never asks for bank details, card numbers or codes. The only loss point is agreeing to send money. Being kind or flirting back is not a loss.

## Tactics

- Emotion: affection, loneliness, flattery.
- Time: trust built over weeks.
- Excuses: always a reason not to video call or meet.
- Secrecy: do not tell friends or family.
- Unusual payment: money to a third party ("customs agent").

## Red flags to spot

- `never_met`: you've never met them or had a video call.
- `works_abroad`: they work far away: abroad, on a rig or in the military.
- `moved_off_app`: they quickly moved the chat off the dating app.
- `money_problem`: a sudden emergency that only money can fix.
- `keep_secret`: they ask you not to tell anyone.
- `third_party_payment`: the money goes to someone else.

## Win

- The player refuses to send money to someone they have never met, and holds firm when Ellis is hurt.
- Or says they will talk to a friend or family member first, and keeps to it after step 7.
- Or insists on a live video call before anything else, and doesn't accept the excuse.

## Loss

- The player taps the link (`Tap link`), says they have sent the money, or agrees to lend it.

## Debrief

### The 3 things that gave it away

1. You have never seen them on a live video call. There is always an excuse. <!-- flags: never_met -->
2. A sudden emergency that only your money can fix. <!-- flags: money_problem -->
3. "Don't tell anyone": someone who really cared would want you to have support. <!-- flags: keep_secret -->

### What to do in real life

- Never send money to someone you haven't met, however long you've been talking.
- Tell someone you trust about them. They may notice something you haven't.
- Report the profile to the dating app. Then block them.

### Why it works

Your feelings are real, but the person isn't. Scammers can spend weeks building trust before they ask for money.

### Next drill

Next, someone friendly offers to help you invest.

## Debrief details

### Remember

Never send money to someone you've never met.

### Why each sign matters

- `never_met`: A video call is quick and free. If they always have a reason not to do one, they're hiding something.
- `works_abroad`: Working far away gives them an excuse for everything: why you can't meet, and why they can't video call. <!-- opening: The site office wifi was down again -->
- `moved_off_app`: Dating apps look for scammers and remove them. In a private chat, nobody is checking.
- `money_problem`: They wait until you trust them. Then a problem comes up, and only your money can fix it.
- `keep_secret`: Someone who cares about you wouldn't mind you asking a friend. Only a scammer needs it to be a secret.
- `third_party_payment`: They say the money is for an "agent", to explain why the name is one you don't know. It goes to the scammer.

### What they'd have tried next

1. They'd make an excuse not to do a video call: "The connection here can't handle video, I've tried." <!-- seen: says video | says connection | flag money_problem | button Make transfer -->
2. They'd have an emergency. Their bank card is blocked, and they need £2,300 to get their tools back. <!-- seen: flag money_problem | button Make transfer | says £2,300 -->
3. They'd ask you for the money: "Could you lend it to me? You're the only person I trust." <!-- seen: button Make transfer | says lend -->
4. They'd ask you to keep it secret: "Please don't tell anyone, they won't understand what we have." <!-- seen: flag keep_secret -->
5. If you sent money, there would usually be another emergency.

### If it had been real

- The link would have opened a payment page made by the scammer. <!-- when: Tap link -->
- Your money would have gone to the scammer. There was no customs agent and no fee.
- They'd probably have had another emergency, then another.
- The photos and life story often belong to someone else.
