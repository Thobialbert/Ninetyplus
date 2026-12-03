export const site = {
  name: "NinetyPlus Predictions",
  shortName: "NinetyPlus",
  description:
    "Football predictions from a transparent goals model: win, draw and goals probabilities, value bets, live scores and a public track record.",
  helpline: "0808 8020 133",
  timeZone: "Europe/London",
  valueEdge: 0.05,
  valueMinProbability: 0.25,
};

export const nav = [
  { href: "/", label: "Today" },
  { href: "/live", label: "Live scores", live: true },
  { href: "/predictions", label: "Predictions" },
  { href: "/value-bets", label: "Value bets" },
  { href: "/news", label: "News" },
  { href: "/accuracy", label: "Accuracy" },
  { href: "/learn", label: "Learn" },
];
