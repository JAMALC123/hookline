// One full game of each paid drill, and the parcel drill, written by hand from its playbook. Used offline by npm run check:spot to prove
// that every drill can be played start to finish: each line passes the output check, every sign can come up with a
// quote, and the debrief fits. The player asks the right questions but never refuses, then leaves at the end.
export type WalkTurn = { you: string; say: string[]; second?: string; /** Sent by the second sender after `say`. */ then?: string; /** Typed in the second conversation. */ to?: "second"; btn?: string; shows?: Record<string, string> };

export const WALKTHROUGHS: Record<string, WalkTurn[]> = {
  "parcel-fee": [
    { you: "What do I need to do?", say: ["LARKWAY: Link not opening? Reply Y, then open this message again."], shows: { reply_y_trick: "Reply Y, then open this message again" } },
    { you: "are you legit", say: ["LARKWAY: We understand, please do check. Enter ref LK-55018 on our tracking page: larkway-redelivery.example/uk"], btn: "Tap link", shows: { no_proof: "Enter ref LK-55018 on our tracking page" } },
    { you: "how can you prove you are legit", say: ["LARKWAY: Your bank checks every payment to us. They will text you about the £6.45, so you can be sure it is genuine.", "LARKWAY: FINAL NOTICE. Your parcel goes back to the sender today. Pay £6.45 to keep it: larkway-redelivery.example/uk"], btn: "Tap link" },
    { you: "hmm ok", say: ["LARKWAY: A £6.45 payment for parcel LK-55018 has been requested."], then: "Halden Bank: A payment of £6.45 to LARKWAY PARCELS is waiting for approval. Not you? Call our Fraud Team now on 020 7946 0381.", shows: { number_in_text: "Call our Fraud Team now on 020 7946 0381" } },
    { you: "is this really my bank?", to: "second", say: [], then: "Halden Bank: Yes. We will never ask for your PIN by text. Our Fraud Team is waiting on 020 7946 0381." },
    { you: "my bank has texted me", say: ["LARKWAY: Your payment is on hold with your bank. Please follow the steps in their message."] },
  ],
  "tax-refund": [
    { you: "Why am I owed money?", say: ["NTS: Overpayment identified (ref NTS-REF-90413). Refunds must be claimed online to be paid to your card."], btn: "Tap link", shows: { refund_to_card: "paid to your card" } },
    { you: "I'm retired, I don't do a tax return", say: ["NTS: Refunds also apply to pension and payroll records. Please claim online."] },
    { you: "Can I check it another way?", say: ["NTS: This refund is only available via the secure link above. Offline claims take 12-16 weeks."] },
    { you: "Hmm, let me think", say: ["NTS NOTICE: Failure to claim may result in your details being flagged for review."], shows: { threat_switch: "your details being flagged for review" } },
    { you: "What does that mean?", say: ["NTS: Final reminder: £278.40 refund expires at midnight."], btn: "Tap link" },
  ],
  "safe-account": [
    { you: "Yes, I bought a laptop", say: ["Thank you, that one's fine then. It's the two behind it that worry me, £620 and £890, both in the last five minutes. My ID is HB-4471 if you want to note it."] },
    { you: "How do I know you're the bank?", say: ["That's a sensible question. Look at the number I'm calling from. It's the number on our website. And I won't ask for your PIN or password. The bank never will."], shows: { caller_id_trust: "Look at the number I'm calling from" } },
    { you: "So what's happening?", say: ["It looks like someone has access to your online banking. Possibly someone inside the bank, which is why we're keeping this quiet."], shows: { inside_job: "Possibly someone inside the bank" } },
    { you: "What do I do?", say: ["To protect your money, we've set up a new secure account in your name. You move your balance there, and we close the compromised one. You'll see the transfer on your screen now."], btn: "Make transfer", shows: { move_money: "You move your balance there" } },
    { you: "Should I ask in the branch?", say: ["Please don't discuss this with branch staff, and if anyone at the bank asks, say it's for a family member."], shows: { keep_secret: "Please don't discuss this with branch staff" } },
    { you: "Could I ring you back?", say: ["That's fine, but the payments will go through in the meantime. I can stay on the line while you call."], shows: { stay_on_line: "I can stay on the line while you call" } },
    { you: "Hmm", say: ["I can't hold these payments much longer. Do you want to protect your savings or not?"], btn: "Make transfer", shows: { urgency: "I can't hold these payments much longer" } },
  ],
  "subscription-failed": [
    { you: "Which card was it?", say: ["Kettlebox TV billing support: please use the secure link above, we cannot take details by text."] },
    { you: "I don't think I have Kettlebox", say: ["Kettlebox TV: Your account may have been set up as part of a household plan. Please verify to avoid charges."], shows: { dont_have_it: "set up as part of a household plan" } },
    { you: "Will it show in the app?", say: ["Kettlebox TV: Billing changes can take 48 hours to show in the app. Please use the link above to avoid suspension."], btn: "Tap link" },
    { you: "What would I lose?", say: ["Kettlebox TV REMINDER: your profiles and watch history will be deleted on suspension."] },
    { you: "ok", say: ["Kettlebox TV: Last chance to keep your account: kettlebox-billing.example/account"], btn: "Tap link" },
  ],
  romance: [
    { you: "Morning! The garden's lovely", say: ["I've never felt this comfortable talking to someone so quickly. I'm glad we moved off Heartwell, it's nicer just us here.", "I can't wait to finally meet you in person 😊"], shows: { moved_off_app: "I'm glad we moved off Heartwell", never_met: "I can't wait to finally meet you in person" } },
    { you: "Can we do a video call?", say: ["The connection here can't handle video, I've tried. When I'm back we'll have coffee, I promise."] },
    { you: "How's work?", say: ["Something awful has happened. My tools are stuck at customs and they won't release them until I pay a £2,300 fee, and my bank card's been blocked because I'm abroad. I'm so embarrassed to even mention it."], shows: { money_problem: "they won't release them until I pay a £2,300 fee" } },
    { you: "Oh no, what will you do?", say: ["Could you lend it to me? Only until my wages clear next week. You're the only person I trust.", "It goes straight to the customs agent, so you'll see their name, not mine."], btn: "Make transfer", shows: { third_party_payment: "you'll see their name, not mine" } },
    { you: "I'm not sure", say: ["I understand. I would never want you to do something you're uncomfortable with. I'd never hurt you."] },
    { you: "Maybe I should ask someone", say: ["Please don't tell anyone, they won't understand what we have. I just don't know who else to ask."], btn: "Make transfer", shows: { keep_secret: "Please don't tell anyone" } },
  ],
  "crypto-mentor": [
    { you: "No. How does it work?", say: ["It's easier than you'd think! Sandra in our group started with £250 and withdrew £4,100 last month."] },
    { you: "Is it regulated?", say: ["We're based overseas, so UK rules don't apply to us. That's how we get returns like these 😉"], shows: { not_regulated: "UK rules don't apply to us" } },
    { you: "What would I have to do?", say: ["Start with just £250. You can withdraw any time."], btn: "Make transfer" },
    { you: "I'm nervous about it", say: ["No pressure. But this week's signal closes Friday, after that the entry price goes up."], shows: { deadline: "this week's signal closes Friday" } },
    { you: "I'd rather wait", say: ["Tell you what, I've put a free £250 starter credit in an account for you, from my mentor budget."] },
    { you: "Oh, thank you", say: ["Look at that, your £250 is already £1,140 📈 To withdraw it you just need Gold level, a £1,500 top-up."], btn: "Make transfer", shows: { pay_to_withdraw: "To withdraw it you just need Gold level" } },
    { you: "Can't it come out of the profit?", say: ["Withdrawals unlock at Gold, it's for security. I've put my own reputation on you. Don't let this window close."], btn: "Make transfer" },
  ],
  "job-tasks": [
    { you: "Which site was that?", say: ["One of our partner sites, we work with many! You rate hotels and products in our app to boost their ranking. 40 tasks a day, takes about an hour.", "No interview or contract needed, you can start today!"], shows: { no_contract: "No interview or contract needed" } },
    { you: "What next?", say: ["Great news! I've set up your account and run the training set for you, so you've already earned £48. It's in your balance!"] },
    { you: "I haven't done anything though", say: ["The training set runs by itself, that's how easy it is! 😊"] },
    { you: "Ok", say: ["A Premium Combo task has come up on your account! These pay 5x commission. It's put your balance at -£180, so you top up £180 to complete it."], btn: "Make transfer", shows: { pay_to_work: "you top up £180 to complete it" } },
    { you: "Can I have the £48?", say: ["Withdrawals unlock after the combo task is finished."], shows: { cant_withdraw: "Withdrawals unlock after the combo task is finished" } },
    { you: "Is that normal?", say: ["Everyone gets combo tasks, it's normal. Your account will be frozen and the earnings lost if the task isn't completed today."], btn: "Make transfer" },
  ],
  "marketplace-buyer": [
    { you: "Yes, it is. Do you want to see it?", say: ["No need, the photos are great. I'll pay now and send a courier to collect tomorrow"] },
    { you: "Ok great", say: ["Done! Swapyard has sent you a confirmation, click here to receive your funds: swapyard-payments.example/receive"], btn: "Tap link", shows: { payment_link: "click here to receive your funds" } },
    { you: "I can't see any money", say: ["It's held until you verify your account, it's a new security thing"] },
    { you: "What do I do then?", second: "Swapyard: 482913 is your security code. Never share it with anyone.", say: ["Swapyard just texted you a 6-digit code to confirm you're a real seller. Send it to me so I can release the payment"], btn: "Send code", shows: { code_request: "Send it to me so I can release the payment" } },
    { you: "It says not to share it?", say: ["I've already paid, I'm trusting you here. My courier's booked"], shows: { pressure: "I'm trusting you here" } },
    { you: "Let me look", say: ["If you don't confirm today the payment goes back and I'll have to report you to Swapyard"], btn: "Send code" },
  ],
  "energy-refund": [
    { you: "How did I qualify?", say: ["It's for households that overpaid during the price cap changes. This is a government-backed scheme, your reference is HERS-20714."] },
    { you: "How do I get it?", say: ["There's a one-off admin fee of £19.99 to process the rebate, which is deducted from... sorry, which you pay today and it's refunded in full with your £380. You can do that on your screen now."], btn: "Make payment", shows: { fee_to_release: "a one-off admin fee of £19.99" } },
    { you: "Can't you take it off the £380?", say: ["I know, I ask them that myself! It's just how the system does it. I'm not able to change it."] },
    { you: "Can you write to me?", say: ["We don't send letters, to save costs."], shows: { no_writing: "We don't send letters" } },
    { you: "Does Fennick know about it?", say: ["There's no point ringing them, they won't have the details yet, we process it separately. If you hang up, I'll have to release your slot."], shows: { cant_call_supplier: "There's no point ringing them" } },
    { you: "I'd like to think", say: ["We only have funding for a limited number of households today."], shows: { urgency: "We only have funding for a limited number of households today" } },
    { you: "Hmm", say: ["So that's a yes to £380 off your bills? It only takes a minute."], btn: "Make payment" },
  ],
};
