// The paid plans, as shown to people. Payments don't exist until Phase 8, so every place that shows these says when they launch.
export const PLANS_LAUNCH = "1 March";
export const PLANS = [
  {
    name: "Personal",
    price: "£3.99 a month",
    what: "Unlimited checks, every Spot the Scam drill and the weekly Scam Radar, for you.",
    big: "£3.99",
    small: "Just for you",
    points: ["Check as many messages as you like", "Play all 10 Spot the Scam drills, as often as you like", "Know the new scams, with the whole Scam Radar every Monday"],
  },
  {
    name: "Family",
    price: "£14.99 a month, or £129 a year",
    what: "The same for up to 6 people, with a family page and a safe word.",
    big: "£14.99",
    // 12 x £14.99 = £179.88, so a year saves £50.88.
    small: "Or £129 a year, which saves £50.88",
    points: ["Everything in Personal, for up to 6 people", "Help your parents practise too", "One family page: who's practising, and a safe word to agree", "Your family never sees the messages you check"],
  },
];
