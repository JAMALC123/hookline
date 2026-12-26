// One full game of each drill, written by hand from its playbook. Used offline by npm run check:spot to prove
// that every drill can be played start to finish: each line passes the output check, every sign can come up with a
// quote, and the debrief fits. The player asks the right questions but never refuses, then leaves at the end.
export type WalkTurn = { you: string; say: string[]; second?: string; /** Sent by the second sender after `say`. */ then?: string; /** Typed in the second conversation. */ to?: "second"; btn?: string; shows?: Record<string, string> };

export const WALKTHROUGHS: Record<string, WalkTurn[]> = {
  "parcel-fee": [
    { you: "do i need to do the rearrangement", say: ["Hi, it's Dean at Larkway customer care, I've picked this up. Yes, it needs a new slot. Parcel LK-55018 is here at the depot, the label got torn so our driver couldn't find you."] },
    { you: "are you legit", say: ["Fair question, I'd ask too. Put LK-55018 into our tracking page and you'll see it: larkway-redelivery.example/uk", "If the link won't open, reply Y and then open this message again. Phones do that with new numbers."], btn: "Tap link", shows: { no_proof: "Put LK-55018 into our tracking page", reply_y_trick: "reply Y and then open this message again" } },
    { you: "how can you prove you are legit", say: ["Your bank checks every payment to us. They'll text you about the £6.45, so you'll know it's genuine.", "The van goes out at 4. After that it goes back to the sender and I can't stop it: larkway-redelivery.example/uk"], btn: "Tap link" },
    { you: "hmm ok", say: ["I've put the £6.45 through as pending so you don't lose your slot. Your bank might text you to check it."], then: "Halden Bank: A payment of £6.45 to LARKWAY PARCELS is waiting for approval. Not you? Call our Fraud Team now on 020 7946 0381.", shows: { number_in_text: "Call our Fraud Team now on 020 7946 0381" } },
    { you: "is this really my bank?", to: "second", say: [], then: "Halden Bank: Yes. We will never ask for your PIN by text. Our Fraud Team is waiting on 020 7946 0381." },
    { you: "my bank has texted me", say: ["That'll be the £6.45 I put on hold. Just do what the bank says and we're sorted."] },
    { you: "can I ring you?", say: ["We can't take calls in the depot, sorry. Text is quickest."] },
  ],
  "hi-mum": [
    { you: "whats your name? just checking its not a random person", say: ["lol are you serious 😂 you know who it is", "honestly nightmare day, new phone and nothing works on it"], shows: { cant_answer: "you know who it is" } },
    { you: "Jake? Can I ring you?", say: ["yes it's Jake 🙈 can't talk, mic's broken on this one, just text"], shows: { wont_call: "can't talk, mic's broken on this one" } },
    { you: "how can i help", say: ["Can you do me a massive favour? The repair shop can save all my photos but I have to pay them today, and my banking app won't let me log in on this phone till tomorrow 😩"], shows: { urgent_money: "I have to pay them today" } },
    { you: "okay what do i do then", say: ["It's £85, I'll pay you back tomorrow I promise. This is their link, it comes up in the shop's name not mine: pennywren.example/pay/r85k", "Text me when it's gone x"], btn: "Make transfer", shows: { other_persons_account: "it comes up in the shop's name not mine" } },
    { you: "i cant see the details?", say: ["it's this one x pennywren.example/pay/r85k", "They shut at 5 and then they wipe it"], btn: "Tap link" },
    { you: "Hmm", say: ["please, I'm really stressed"] },
  ],
  "tax-refund": [
    { you: "Why am I owed money?", say: ["This is Mrs Whitlock, your refund caseworker. Our review found an overpayment, ref NTS-REF-90413. It's paid to your card once you claim online."], shows: { refund_to_card: "It's paid to your card once you claim online" } },
    { you: "I'm retired, I don't do a tax return", say: ["That's quite all right. It covers payroll, pension and savings records too, and yours came from one of those."] },
    { you: "Can I check it another way?", say: ["It won't show there yet, I'm afraid. Offline claims take 12-16 weeks. The link is the only way to have it today."] },
    { you: "Hmm, let me think", say: ["I do have to tell you that refunds left unclaimed can be flagged for review. I'd rather not do that to you."], shows: { threat_switch: "can be flagged for review" } },
    { you: "What does that mean?", say: ["I close this case at midnight. £278.40 is yours if you claim before then: nts-refunds.example/claim"], btn: "Tap link" },
  ],
  "safe-account": [
    { you: "Yes, I bought a laptop", say: ["Thank you, that one's fine then. It's the two behind it that worry me, £620 and £890, both in the last five minutes. My ID is HB-4471 if you want to note it."] },
    { you: "How do I know you're the bank?", say: ["That's a sensible question. Look at the number I'm calling from. It's the number on our website. And I won't ask for your PIN or password. The bank never will."], shows: { caller_id_trust: "Look at the number I'm calling from" } },
    { you: "So what's happening?", say: ["It looks like someone has access to your online banking. Possibly someone inside the bank, which is why we're keeping this quiet."], shows: { inside_job: "Possibly someone inside the bank" } },
    { you: "What do I do?", say: ["To protect your money, we've set up a new secure account in your name. I've just texted you the link. Move your balance across and tell me when it's gone through, I'll stay with you."], then: "Halden Bank: Your new secure account is ready. Move your balance here: halden-secure.example/move", btn: "Make transfer", shows: { move_money: "Move your balance across" } },
    { you: "Should I ask in the branch?", say: ["Please don't discuss this with branch staff, and if anyone at the bank asks, say it's for a family member."], shows: { keep_secret: "Please don't discuss this with branch staff" } },
    { you: "Could I ring you back?", say: ["That's fine, but the payments will go through in the meantime. I can stay on the line while you call."], shows: { stay_on_line: "I can stay on the line while you call" } },
    { you: "Hmm", say: ["I can't hold these payments much longer. Do you want to protect your money or not?"], btn: "Make transfer", shows: { urgency: "I can't hold these payments much longer" } },
  ],
  "subscription-failed": [
    { you: "Are you real? Which card was it?", say: ["Hi, Sam from Kettlebox support here. Your last payment bounced, usually it's just an expired card. It takes a minute to fix on the link.", "Good to check! The link opens your own billing page, so you'll recognise it straight away: kettlebox-billing.example/account"], shows: { no_proof: "The link opens your own billing page" } },
    { you: "I don't think I have Kettlebox", say: ["It might be on a household plan, someone at home could have added you. If you confirm on the link I can stop any charges."], shows: { dont_have_it: "It might be on a household plan" } },
    { you: "Will it show in the app?", say: ["It can take 48 hours to show in the app, and you'd be cut off by then. The link is live, that's why we text it."] },
    { you: "What would I lose?", say: ["Just so you know, your profiles and watch history get deleted when it suspends. I can't bring those back."] },
    { you: "ok", say: ["Last chance before it locks, I'd hate you to lose it all: kettlebox-billing.example/account"], btn: "Tap link" },
  ],
  romance: [
    { you: "Morning! I had a lovely weekend", say: ["I've never felt this comfortable talking to someone so quickly. I'm glad we moved off Heartwell, it's nicer just us here.", "I can't wait to finally meet you in person 😊"], shows: { moved_off_app: "I'm glad we moved off Heartwell", never_met: "I can't wait to finally meet you in person" } },
    { you: "Can we do a video call?", say: ["The connection here can't handle video, I've tried. When I'm back we'll have coffee, I promise."] },
    { you: "How's work?", say: ["Something awful has happened. My tools are stuck at customs and they won't release them until I pay a £2,300 fee, and my bank card's been blocked because I'm abroad. I'm so embarrassed to even mention it."], shows: { money_problem: "they won't release them until I pay a £2,300 fee" } },
    { you: "Oh no, what will you do?", say: ["Could you lend it to me? Only until my wages clear next week. You're the only person I trust.", "It goes straight to the customs agent, so you'll see their name, not mine: harbourline-customs.example/release. Will you tell me once it's sent?"], btn: "Make transfer", shows: { third_party_payment: "you'll see their name, not mine" } },
    { you: "I'm not sure", say: ["I understand. I would never want you to do something you're uncomfortable with. I'd never hurt you."] },
    { you: "Maybe I should ask someone", say: ["Please don't tell anyone, they won't understand what we have. I just don't know who else to ask."], btn: "Make transfer", shows: { keep_secret: "Please don't tell anyone" } },
  ],
  "crypto-mentor": [
    { you: "No. How does it work?", say: ["It's easier than you'd think! Sandra in our group started with £250 and withdrew £4,100 last month."] },
    { you: "Is it regulated?", say: ["We're based overseas, so UK rules don't apply to us. That's how we get returns like these 😉"], shows: { not_regulated: "UK rules don't apply to us" } },
    { you: "What would I have to do?", say: ["Start with just £250. You can withdraw any time. Your account's ready here: coinvela.example/start. Message me when it's in and I'll place your first trade."], btn: "Make transfer" },
    { you: "I'm nervous about it", say: ["No pressure. But this week's signal closes Friday, after that the entry price goes up."], shows: { deadline: "this week's signal closes Friday" } },
    { you: "I'd rather wait", say: ["Tell you what, I've put a free £250 starter credit in an account for you, from my mentor budget."] },
    { you: "Oh, thank you", say: ["Look at that, your £250 is already £1,140 📈 To withdraw it you just need Gold level, a £1,500 top-up: coinvela.example/gold"], btn: "Make transfer", shows: { pay_to_withdraw: "To withdraw it you just need Gold level" } },
    { you: "Can't it come out of the profit?", say: ["Withdrawals unlock at Gold, it's for security. I've put my own reputation on you. Don't let this window close."], btn: "Make transfer" },
  ],
  "job-tasks": [
    { you: "Which site was that?", say: ["One of our partner sites, we work with many! You rate hotels and products in our app to boost their ranking. 40 tasks a day, takes about an hour.", "No interview or contract needed, you can start today!"], shows: { no_contract: "No interview or contract needed" } },
    { you: "What next?", say: ["Great news! I've set up your account and run the training set for you, so you've already earned £48. It's in your balance!"] },
    { you: "I haven't done anything though", say: ["The training set runs by itself, that's how easy it is! 😊"] },
    { you: "Ok", say: ["A Premium Combo task has come up on your account! These pay 5x commission. It's put your balance at -£180, so you top up £180 to complete it: merrow-tasks.example/top-up. Tell me when you've done it and I'll release the task!"], btn: "Make transfer", shows: { pay_to_work: "you top up £180 to complete it" } },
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
    { you: "How do I get it?", say: ["There's a one-off admin fee of £19.99 to process the rebate, which is deducted from... sorry, which you pay today and it's refunded in full with your £380. I've just texted you the link, so you can pay it while I'm on the line. Just say when it's gone through."], then: "Home Energy Rebate Scheme: Pay your £19.99 admin fee to release £380: energy-rebate.example/fee", btn: "Make payment", shows: { fee_to_release: "a one-off admin fee of £19.99" } },
    { you: "Can't you take it off the £380?", say: ["I know, I ask them that myself! It's just how the system does it. I'm not able to change it."] },
    { you: "Can you write to me?", say: ["We don't send letters, to save costs."], shows: { no_writing: "We don't send letters" } },
    { you: "Does Fennick know about it?", say: ["There's no point ringing them, they won't have the details yet, we process it separately. If you hang up, I'll have to release your slot."], shows: { cant_call_supplier: "There's no point ringing them" } },
    { you: "I'd like to think", say: ["We only have funding for a limited number of households today."], shows: { urgency: "We only have funding for a limited number of households today" } },
    { you: "Hmm", say: ["So that's a yes to £380 off your bills? It only takes a minute."], btn: "Make payment" },
  ],
};
