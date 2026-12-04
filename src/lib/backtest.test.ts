import { describe, expect, it } from "vitest";
import { runBacktest } from "./backtest";
import { outcomeProbs } from "./model/poisson";
import type { FdMatch } from "./football-data";

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function poisson(lambda: number, r: () => number) {
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L);
  return k - 1;
}

/**
 * Three simulated seasons. The "bookmaker" prices every game from the true model
 * with a 5% margin, but `marketIgnoresHome` makes it forget home advantage, a
 * deliberate mistake the model should find.
 */
function league(seed: number, marketIgnoresHome: boolean): FdMatch[] {
  const r = rng(seed);
  const names = Array.from({ length: 14 }, (_, i) => `Team ${i}`);
  const str = Object.fromEntries(names.map((n, i) => [n, { a: 0.45 - i * 0.07, d: -0.35 + i * 0.05 }]));
  const out: FdMatch[] = [];
  let t = Date.UTC(2022, 7, 6);
  for (let season = 0; season < 3; season++) {
    for (let round = 0; round < 2; round++) for (const h of names) for (const a of names) {
      if (h === a) continue;
      t += 7 * 3600_000;
      const lh = Math.exp(0.1 + 0.3 + str[h].a + str[a].d), la = Math.exp(0.1 + str[a].a + str[h].d);
      const truth = outcomeProbs(lh, la);
      const priced = marketIgnoresHome ? outcomeProbs(Math.exp(0.25 + str[h].a + str[a].d), Math.exp(0.25 + str[a].a + str[h].d)) : truth;
      const odds = priced.map((p) => Math.round((1 / (p * 1.05)) * 100) / 100) as [number, number, number];
      out.push({ division: "SIM", date: new Date(t), home: h, away: a, homeGoals: poisson(lh, r), awayGoals: poisson(la, r), odds: { pin: odds, pinClose: odds, b365: odds } });
    }
    t += 60 * 86_400_000;
  }
  return out;
}

describe("backtest", () => {
  const testFrom = new Date(Date.UTC(2023, 6, 1));

  it("produces a complete report with no look-ahead", () => {
    const res = runBacktest({ SIM: league(7, false) }, testFrom);
    expect(res.matches).toBeGreaterThan(200);
    expect(new Date(res.from).getTime()).toBeGreaterThanOrEqual(testFrom.getTime());
    expect(res.hitRate).toBeGreaterThan(0.35);
    expect(res.calibration.length).toBeGreaterThan(3);
    expect(res.byLeague[0].league).toBe("SIM");
    expect(res.monthly.at(-1)?.cumulative ?? 0).toBeCloseTo(res.valueBets.profit, 1);
  });

  it("against a perfect market, the model can't beat the closing line", () => {
    const res = runBacktest({ SIM: league(11, false) }, testFrom);
    expect(res.logLoss.model).toBeGreaterThanOrEqual(res.logLoss.market - 0.01);
  });

  it("finds value when the market makes a systematic mistake", () => {
    const res = runBacktest({ SIM: league(13, true) }, testFrom);
    expect(res.valueBets.bets).toBeGreaterThan(30);
    expect(res.logLoss.model).toBeLessThan(res.logLoss.market);
    // blending should lean on the model when the market is wrong
    expect(res.blend.weight).toBeGreaterThan(0.3);
  });

  it("reports the alternative strategies", () => {
    const res = runBacktest({ SIM: league(7, false) }, testFrom);
    expect(res.strategies.map((s) => s.id)).toEqual(["model-5", "blend-3", "blend-5", "price-2", "price-4"]);
    expect(res.strategies[0].bets).toBe(res.valueBets.bets);
    // against a perfect market priced with a margin, the blend should mostly trust the market
    expect(res.blend.weight).toBeLessThanOrEqual(0.5);
  });
});
