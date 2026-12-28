// The paid plans, as shown to people. Payments don't exist until Phase 8, so every place that shows these says when they launch.
export const PLANS_LAUNCH = "1 March";
export const PLANS = [
  {
    name: "Personal",
    price: "£3.99 a month",
    what: "Unlimited checks and every Spot the Scam drill, for you.",
    big: "£3.99",
    small: "Just for you",
    points: ["Check as many messages as you like", "Play all 10 Spot the Scam drills, as often as you like"],
  },
  {
    name: "Family",
    price: "£6.99 a month, or £69 a year",
    what: "The same, for up to 6 people.",
    big: "£6.99",
    // 12 x £6.99 = £83.88, so a year saves £14.88.
    small: "Or £69 a year, which saves £14.88",
    points: ["Everything in Personal, for up to 6 people", "Help your parents practise too", "Your family never sees the messages you check"],
  },
];
