import type { WeekRecord } from "@/lib/types";

/** SAMPLE track record for the design phase. */
const picks = [22, 25, 24, 28, 26, 23, 27, 25, 24, 26, 28, 25];
const won = [12, 14, 11, 15, 15, 12, 13, 14, 12, 14, 16, 13];
const profit = [1.8, 2.6, -1.9, 1.4, 3.1, -0.6, -2.2, 2.0, -0.4, 1.7, 3.4, 0.9];

export const weeks: WeekRecord[] = picks.map((n, i) => ({ week: `W${i + 1}`, picks: n, won: won[i], profit: profit[i] }));

export const calibration = [
  { predicted: 0.35, actual: 0.33, n: 64 },
  { predicted: 0.45, actual: 0.47, n: 92 },
  { predicted: 0.55, actual: 0.52, n: 78 },
  { predicted: 0.65, actual: 0.68, n: 46 },
  { predicted: 0.75, actual: 0.71, n: 23 },
];

export const byLeague = [
  { league: "Premier League", picks: 96, won: 52, profit: 4.2 },
  { league: "La Liga", picks: 62, won: 35, profit: 3.1 },
  { league: "Serie A", picks: 48, won: 24, profit: -0.8 },
  { league: "Bundesliga", picks: 44, won: 25, profit: 3.6 },
  { league: "NPFL", picks: 53, won: 25, profit: 1.7 },
];
