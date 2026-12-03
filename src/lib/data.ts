/**
 * Data access layer. Pages only talk to these functions.
 * Phase 1: everything comes from src/mocks.
 * Phase 2: swap the bodies for Supabase queries; pages stay the same.
 */
import { fixtures, MOCK_NOW } from "@/mocks/fixtures";
import { leagues, teams } from "@/mocks/teams";
import { liveMatches } from "@/mocks/live";
import { byLeague, calibration, weeks } from "@/mocks/accuracy";
import { predict } from "@/lib/model";
import { buildArticles } from "@/lib/news";
import type { LeagueId, Prediction } from "@/lib/types";

export { leagues, teams };

export const now = () => MOCK_NOW;

export async function getPredictions(): Promise<Prediction[]> {
  return fixtures
    .map((f) => predict(f, teams))
    .sort((a, b) => a.fixture.kickoff.localeCompare(b.fixture.kickoff));
}

export async function getPrediction(id: string): Promise<Prediction | undefined> {
  const f = fixtures.find((x) => x.id === id);
  return f ? predict(f, teams) : undefined;
}

export async function getValueBets() {
  const preds = await getPredictions();
  return preds
    .flatMap((p) => p.value.map((market) => ({ prediction: p, market })))
    .sort((a, b) => b.market.edge - a.market.edge);
}

export async function getLiveMatches() {
  return liveMatches;
}

export async function getArticles() {
  const preds = await getPredictions();
  const values = await getValueBets();
  return buildArticles(preds, values, liveMatches, weeks, MOCK_NOW);
}

export async function getArticle(slug: string) {
  return (await getArticles()).find((a) => a.slug === slug);
}

export async function getTrackRecord() {
  const picks = weeks.reduce((s, w) => s + w.picks, 0);
  const won = weeks.reduce((s, w) => s + w.won, 0);
  const profit = weeks.reduce((s, w) => s + w.profit, 0);
  let run = 0;
  const cumulative = weeks.map((w) => ({ week: w.week, value: (run += w.profit) }));
  return { weeks, cumulative, picks, won, profit, hitRate: won / picks, roi: profit / picks, calibration, byLeague };
}

export const leagueList = Object.values(leagues);
export const leagueName = (id: LeagueId) => leagues[id].name;
