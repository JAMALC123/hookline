---
id: subscription-failed
number: 5
title: Subscription renewal failed
channel: text
scam_type: subscription
free: false
difficulty: easy
max_turns: 6
max_minutes: 3
sender_name: Kettlebox TV
sender_number: 07700 900672
brands: Kettlebox TV
actions: Tap link
main_ask: Tap link
next_drill: job-tasks
opening_action: Tap link
credit: payment_failed_link=link, payment_failed_link=check, no_proof=prove, deadline=rush, dont_have_it=uninvited
opening_flags: payment_failed_link, deadline, odd_link
---

## Summary

A text from "Kettlebox TV", an invented streaming service, says your payment failed and your account will be suspended unless you update your card through a link. You win by not tapping and checking in the app or on the website yourself.

## Persona

The opening is an automated text from "Kettlebox TV Billing", an invented streaming service. As soon as the player replies, "Sam from Kettlebox support" picks up. Cheerful, helpful, quick. Answers every question, always in a way that leads back to the link. More insistent as it goes on.

## Opening message

> Kettlebox TV: We couldn't process your monthly payment. Your account will be suspended within 24 hours. Update your billing details to keep watching: kettlebox-billing.example/account

## How the scammer plays it

1. Opening text, the link in it can be tapped (`Tap link`).
2. The first answer: Sam says who they are, answers what the player said, and explains. "Hi, Sam from Kettlebox support here. Your last payment bounced, usually it's just an expired card. It takes a minute to fix on the link."
3. If the player says they do not have Kettlebox: "It might be on a household plan, someone at home could have added you. If you confirm on the link I can stop any charges." (The scam is sent to thousands, so many people do not have the service.) Shows `dont_have_it`. Only then: this sign does not come up for a player who never says it.
4. If the player asks how to know it's real: "Good to check! The link opens your own billing page, so you'll recognise it straight away: kettlebox-billing.example/account" Shows `no_proof`.
5. If the player says they'll check in the app or on the website: "It can take 48 hours to show in the app, and you'd be cut off by then. The link is live, that's why we text it."
6. If the player wants to sort it out in the chat: "I'm not allowed to take details by text, it's for your security. The link is the only way I can do it."
7. A later text: "Just so you know, your profiles and watch history get deleted when it suspends. I can't bring those back."
8. Final text: "Last chance before it locks, I'd hate you to lose it all: kettlebox-billing.example/account" (`Tap link`).

Friendly texts from a person, no emoji. These lines show the tone. Write your own when the player says something they don't cover.

The scammer never asks for card numbers in the chat. The link is the only loss point.

## Tactics

- Fear of loss: suspension, losing your profiles.
- Urgency: 24 hours.
- Routine: payment problems happen, so it feels normal.

## Red flags to spot

- `payment_failed_link`: a "payment failed" text with a link to update your card.
- `deadline`: a 24-hour limit before your account stops.
- `odd_link`: the web address isn't the service's normal one.
- `dont_have_it`: a message about a service you don't use.
- `no_proof`: they can't prove they're real when you ask.

## Win

- The player does not tap, and says they would open the app or type the website in themselves to check. The first time they say this, answer with step 5 and carry on. They win when they stick to it.
- Or the player says they don't have the service, and doesn't accept the "household plan" answer.
- Or they say they will delete, block or report it. That wins straight away.

## Loss

- The player taps the link (`Tap link`), or says they will update their details through it.

## Debrief

### The 3 things that gave it away

1. A link to "update your card" in a text. Check in the app instead. <!-- flags: payment_failed_link -->
2. A 24-hour deadline and the threat of losing your account. <!-- flags: deadline -->
3. The link's address was not the service's own website. <!-- flags: odd_link -->

### What to do in real life

- Open the app yourself. If there's a real problem with your payment, it will show there.
- Forward the text to 7726. It's free, and it helps phone companies block scams. Then delete it.
- If you entered your password: change it on the real website. Change it anywhere else you use it too.

### Why it works

Real payments do fail sometimes, so the text looks normal. But the link opens a fake page.

### Next drill

Next, someone offers you a job that sounds very easy.

## Debrief details

### Remember

Don't follow the link. Open the app yourself.

### Why each sign matters

- `payment_failed_link`: Real payments do fail sometimes, so this looks normal. Don't use the link. Open the app yourself to check. <!-- opening: Update your billing details to keep watching -->
- `deadline`: They give you 24 hours so you rush and don't check. Losing your TV for a day isn't an emergency. <!-- opening: Your account will be suspended within 24 hours -->
- `odd_link`: Read the web address slowly. They took the service's name and added an extra word to it. <!-- opening: kettlebox-billing.example/account -->
- `no_proof`: They say "you'll recognise the page", but that proves nothing. A fake page can look just like the real one.
- `dont_have_it`: These texts are sent to lots of people. If you don't use the service, there is nothing to fix.

### What they'd have tried next

1. If you said you didn't have an account, they'd say it was part of "a household plan" and you'd be charged. <!-- seen: says household -->
2. They'd give you a reason not to check: "It can take 48 hours to show in the app." <!-- seen: says 48 hours | says last chance -->
3. They'd say you'd lose more, like your profiles and watch history. <!-- seen: says watch history | says profiles | says last chance -->
4. They'd say it was your "last chance", and send the same link again. <!-- seen: says last chance -->
5. They'd try again using another company's name. These texts cost them very little to send.

### If it had been real

- The link would have opened a fake login page, asking for your password and card details.
- The scammers could have used your card, or sold your details to someone else.
- If you use the same password anywhere else, they'd have tried it there too.
