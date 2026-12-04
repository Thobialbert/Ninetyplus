/**
 * Data access layer. Pages only talk to these functions.
 * With API_FOOTBALL_KEY set, data comes from API-Football (src/lib/live-data.ts).
 * Without a key, or if the API fails, the site falls back to the sample data in src/mocks
 * so it never shows a broken page.
 */
import { cache } from "react";
import { fixtures as sampleFixtures, MOCK_NOW } from "@/mocks/fixtures";
import { liveMatches as sampleLive } from "@/mocks/live";
import { byLeague, calibration, weeks } from "@/mocks/accuracy";
import { leagues } from "@/config/leagues";
import { hasApiKey } from "@/lib/api-football";
import { loadLiveData } from "@/lib/live-data";
import { predict } from "@/lib/model";
import { buildArticles } from "@/lib/news";
import type { DataSource, Fixture, LiveMatch, Prediction } from "@/lib/types";
import type { BacktestResult } from "@/lib/backtest";
import backtestJson from "@/data/backtest.json";

export { leagues };

interface Snapshot { source: DataSource; now: string; fixtures: Fixture[]; live: LiveMatch[] }

const getSnapshot = cache(async (): Promise<Snapshot> => {
  if (hasApiKey()) {
    try {
      const now = new Date();
      const { fixtures, live } = await loadLiveData(now);
      return { source: "live", now: now.toISOString(), fixtures, live };
    } catch (err) {
      console.error("[data] API-Football failed, showing sample data instead:", err);
    }
  }
  return { source: "sample", now: MOCK_NOW, fixtures: sampleFixtures, live: sampleLive };
});

export async function getSource() {
  return (await getSnapshot()).source;
}

export async function now() {
  return (await getSnapshot()).now;
}

export async function getPredictions(): Promise<Prediction[]> {
  const { fixtures } = await getSnapshot();
  return fixtures.map((f) => predict(f)).sort((a, b) => a.fixture.kickoff.localeCompare(b.fixture.kickoff));
}

export async function getPrediction(id: string): Promise<Prediction | undefined> {
  return (await getPredictions()).find((p) => p.fixture.id === id);
}

export async function getValueBets() {
  const preds = await getPredictions();
  return preds
    .flatMap((p) => p.value.map((market) => ({ prediction: p, market })))
    .sort((a, b) => (b.market.edge ?? 0) - (a.market.edge ?? 0));
}

export async function getLiveMatches() {
  return (await getSnapshot()).live;
}

export async function getArticles() {
  const snap = await getSnapshot();
  return buildArticles(await getPredictions(), await getValueBets(), snap.live, weeks, snap.now);
}

export async function getArticle(slug: string) {
  return (await getArticles()).find((a) => a.slug === slug);
}

/** Real backtest results, written by `npm run backtest`. Null until it has been run. */
export async function getBacktest(): Promise<BacktestResult | null> {
  const b = backtestJson as unknown as Partial<BacktestResult>;
  return b.generatedAt && b.matches ? (b as BacktestResult) : null;
}

/** Sample track record, shown only until `npm run backtest` has been run. */
export async function getTrackRecord() {
  const picks = weeks.reduce((s, w) => s + w.picks, 0);
  const won = weeks.reduce((s, w) => s + w.won, 0);
  const profit = weeks.reduce((s, w) => s + w.profit, 0);
  let run = 0;
  const cumulative = weeks.map((w) => ({ week: w.week, value: (run += w.profit) }));
  return { weeks, cumulative, picks, won, profit, hitRate: won / picks, roi: profit / picks, calibration, byLeague };
}
