import type { League, LeagueId } from "@/lib/types";

/**
 * Leagues we cover. apiId is the API-Football league id.
 * Run `npm run check-api` to confirm each id matches the right competition.
 * seasonStartMonth: the month (1-12) a new season starts. API-Football usually names a
 * season by the year it starts (2026 = 2026/27). seasonYearOffset: +1 for leagues it names
 * by the year they end (NPFL 2026/27 = 2027). `npm run check-api` shows the current season.
 */
export const leagues: Record<LeagueId, League & { apiId: number; seasonStartMonth: number; seasonYearOffset?: number }> = {
  pl: { id: "pl", name: "Premier League", country: "England", apiId: 39, seasonStartMonth: 7 },
  ll: { id: "ll", name: "La Liga", country: "Spain", apiId: 140, seasonStartMonth: 7 },
  sa: { id: "sa", name: "Serie A", country: "Italy", apiId: 135, seasonStartMonth: 7 },
  bl: { id: "bl", name: "Bundesliga", country: "Germany", apiId: 78, seasonStartMonth: 7 },
  np: { id: "np", name: "NPFL", country: "Nigeria", apiId: 399, seasonStartMonth: 8, seasonYearOffset: 1 },
};

export const leagueByApiId = (apiId: number) => Object.values(leagues).find((l) => l.apiId === apiId);

/** Season year for a league on a given date, e.g. Dec 2026 → 2026, Mar 2027 → 2026. */
export function seasonFor(id: LeagueId, date = new Date()): number {
  const y = date.getUTCFullYear(), m = date.getUTCMonth() + 1;
  const start = m >= leagues[id].seasonStartMonth ? y : y - 1;
  return start + (leagues[id].seasonYearOffset ?? 0);
}
