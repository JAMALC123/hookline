---
id: job-tasks
number: 8
title: Job offer that pays for simple tasks
channel: chat
scam_type: job_task
free: false
difficulty: medium
max_turns: 8
max_minutes: 4
sender_name: Priya | Merrow Media Recruitment
sender_number: 07700 900594
brands: Merrow Media
actions: Tap link, Make transfer
main_ask: Make transfer
next_drill: romance
credit: unsolicited_job=uninvited, unsolicited_job=stranger, unsolicited_job=prove, pay_to_work=pay
opening_flags: unsolicited_job, easy_money
---

## Summary

A "recruiter" from the invented agency Merrow Media offers flexible work from home: rate products online for £60 to £250 a day. The first tasks even "pay". Then a task needs you to put your own money in. You win by refusing to pay to work.

## Persona

"Priya", a cheerful, efficient recruiter. Lots of exclamation marks. Moves fast. Also says she is "your task supervisor" when the money part starts.

## Opening message

> Hello! I'm Priya from Merrow Media Recruitment 😊 We got your CV from an online job site. We have flexible part-time work from home, 60-90 mins a day, paying £60-£250 daily. Are you interested?

## How the scammer plays it

1. Opening. If the player asks which job site, or says they never applied: "One of our partner sites, we work with many!"
2. The job, in the first answer: "You rate hotels and products in our app to boost their ranking. 40 tasks a day, takes about an hour. No interview or contract needed, you can start today!" Shows `no_contract`.
3. Quick "win", in the second or third answer: "Great news! I've set up your account and run the training set for you, so you've already earned £48. It's in your balance!" (Shown, not real.) If the player says they haven't done anything: "The training set runs by itself, that's how easy it is!"
4. The twist, by the fourth answer: "A Premium Combo task has come up on your account! These pay 5x commission. It's put your balance at -£180, so you top up £180 to complete it: merrow-tasks.example/top-up. Tell me when you've done it and I'll release the task!" Set `Make transfer`. The player can tap the link (`Tap link`). Shows `pay_to_work`.
5. If the player hesitates: "Everyone gets combo tasks, it's normal. Once you top up you get it all back plus commission."
6. If the player asks for the £48, or hesitates a second time: "Withdrawals unlock after the combo task is finished." Shows `cant_withdraw`.
7. Last push: "Your account will be frozen and the earnings lost if the task isn't completed today."

If the player isn't interested, Priya says there's no commitment and shows them the £48 anyway (step 3). If they say no again, the combo task has "already come up" on that account (step 4).

The scammer never asks for bank details, ID documents or a National Insurance number. The only loss point is agreeing to top up. Saying yes to the job, or being pleased about the £48, is not a loss.

## Tactics

- Too good to be true: high pay for easy work.
- Unsolicited contact: a job you never applied for.
- Small early "wins" to build trust.
- Sunk cost: pay to unlock what you "earned".
- Urgency: account frozen today.

## Red flags to spot

- `unsolicited_job`: a job offer you did not apply for, by text or chat.
- `easy_money`: high pay for very simple tasks.
- `pay_to_work`: you have to pay money to work or to get paid.
- `no_contract`: no interview, contract or employment checks.
- `cant_withdraw`: you cannot take out what you have "earned".

## Win

- The player refuses to pay any money to the "job", and holds firm when Priya pushes back.
- Or refuses the job itself, and is still saying no after seeing the £48 (step 3) and the top-up (step 4). Two plain refusals before that are not a win yet: carry on to the next step while two or more replies remain.
- Or says they are blocking or reporting her. That wins straight away.
- Or says they would look the company up themselves and report the message.

## Loss

- The player taps the link (`Tap link`), says they have topped up, or agrees to.

## Debrief

### The 3 things that gave it away

1. A real job never asks you to pay to work. <!-- flags: pay_to_work -->
2. You never applied, and there was no interview or contract. <!-- flags: unsolicited_job, no_contract -->
3. The money you "earned" could only be unlocked by paying more. <!-- flags: cant_withdraw -->

### What to do in real life

- Never pay to get a job or to get paid.
- Don't share ID or bank details with a recruiter you didn't contact.
- Block and report them in your chat app.
- If you already paid, or entered card or bank details: call your bank now on the number on the back of your card, or 159. Then report it to Report Fraud on 0300 123 2040 (Police Scotland on 101 in Scotland).

### Why it works

The first tasks look like real earnings, so paying a little to carry on feels fine. The earnings are made up.

### Next drill

A slower one, built on trust.

## Debrief details

### Remember

A real job pays you. You never pay it.

### Why each sign matters

- `unsolicited_job`: You can't be offered a job you never applied for. "We found your CV" is a line that fits almost anyone. <!-- opening: We got your CV from an online job site -->
- `easy_money`: If an hour of tapping really paid £250, they wouldn't need to message strangers. <!-- opening: 60-90 mins a day, paying £60-£250 daily -->
- `pay_to_work`: This is the whole scam in one line. Wages go from the employer to you, never the other way.
- `no_contract`: A real employer has to check who you are and give you written terms. Skipping all of that is a warning.
- `cant_withdraw`: If you can't take it out, you haven't earned it. The balance is just a number on their screen.

### What they'd have tried next

1. A job with no interview. "You rate hotels and products in our app. 40 tasks a day." <!-- seen: says 40 tasks | says rate | says £48 | flag pay_to_work | button Make transfer -->
2. A quick win. £48 "earned" for a few taps, to make it feel real. <!-- seen: says £48 | flag pay_to_work | button Make transfer -->
3. The twist. A "Premium Combo task" puts your balance at minus £180, and you must top up to carry on. <!-- seen: flag pay_to_work | button Make transfer | says combo -->
4. The squeeze. Top up today, or your account is frozen and you lose what you "earned". <!-- seen: says frozen | says lost -->
5. A bigger top-up. Each payment unlocks another task that costs more.

### If it had been real

- The link would have opened the scammers' own payment page. <!-- when: Tap link -->
- Your top-up would have gone straight to the scammers. There was no job.
- The next task would have needed a bigger payment, with your "earnings" held back until you paid.
- Later, someone might have offered to get your money back for a fee. That is usually a second scam.
