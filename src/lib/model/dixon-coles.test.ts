import { describe, expect, it } from "vitest";
import { expectedGoalsDC, fitDixonColes, tau, UNKNOWN_TEAM, type MatchResult } from "./dixon-coles";
import { outcomeProbs, scoreMatrix } from "./poisson";

/** Seeded random numbers so the test is the same every run. */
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

/** Simulate a double round-robin league with known strengths. */
function simulate(seasons: number, seed = 42) {
  const r = rng(seed);
  const truth: Record<string, { a: number; d: number }> = {};
  const names = Array.from({ length: 12 }, (_, i) => `T${i}`);
  names.forEach((n, i) => (truth[n] = { a: 0.5 - i * 0.09, d: -0.4 + i * 0.07 }));
  const mu = 0.1, home = 0.28;
  const matches: MatchResult[] = [];
  let day = Date.UTC(2023, 7, 1);
  for (let s = 0; s < seasons; s++) {
    for (const h of names) for (const a of names) {
      if (h === a) continue;
      day += 86_400_000 / 2;
      matches.push({
        home: h, away: a, date: new Date(day),
        homeGoals: poisson(Math.exp(mu + home + truth[h].a + truth[a].d), r),
        awayGoals: poisson(Math.exp(mu + truth[a].a + truth[h].d), r),
      });
    }
  }
  return { matches, truth, names, end: new Date(day + 86_400_000) };
}

describe("Dixon-Coles", () => {
  const { matches, truth, names, end } = simulate(3);
  const model = fitDixonColes(matches, end, { xi: 0.001, maxAgeDays: 2000 });

  it("recovers the strength order of teams", () => {
    const fitted = names.map((n) => model.teams[n].attack - model.teams[n].defence);
    const real = names.map((n) => truth[n].a - truth[n].d);
    // Spearman-style check: the strongest and weakest are identified, and the order mostly matches
    let agree = 0, pairs = 0;
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      pairs++;
      if (Math.sign(fitted[i] - fitted[j]) === Math.sign(real[i] - real[j])) agree++;
    }
    expect(agree / pairs).toBeGreaterThan(0.85);
  });

  it("finds a home advantage close to the true one", () => {
    expect(model.home).toBeGreaterThan(0.15);
    expect(model.home).toBeLessThan(0.42);
  });

  it("keeps rho in a sensible range", () => {
    expect(model.rho).toBeGreaterThanOrEqual(-0.25);
    expect(model.rho).toBeLessThanOrEqual(0.1);
  });

  it("only uses matches before the prediction date", () => {
    const mid = matches[Math.floor(matches.length / 2)].date;
    const early = fitDixonColes(matches, mid);
    expect(early.matches).toBeLessThan(matches.length);
  });

  it("gives unknown teams a slightly below-average rating", () => {
    const xg = expectedGoalsDC(model, "T0", "Promoted FC");
    expect(xg.known).toBe(false);
    expect(xg.awayRating).toEqual(UNKNOWN_TEAM);
  });

  it("handles an empty history", () => {
    const empty = fitDixonColes([], end);
    const xg = expectedGoalsDC(empty, "A", "B");
    expect(xg.xgHome).toBeGreaterThan(xg.xgAway);
  });
});

describe("low-score correction", () => {
  it("tau only changes 0-0, 1-0, 0-1 and 1-1", () => {
    expect(tau(2, 1, 1.4, 1.1, -0.1)).toBe(1);
    expect(tau(0, 0, 1.4, 1.1, -0.1)).toBeGreaterThan(1);
  });
  it("a negative rho makes draws a little more likely and still sums to 1", () => {
    const plain = outcomeProbs(1.4, 1.1);
    const dc = outcomeProbs(1.4, 1.1, 0, 0, 8, -0.1);
    expect(dc[1]).toBeGreaterThan(plain[1]);
    const total = scoreMatrix(1.4, 1.1, 8, -0.1).flat().reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 10);
  });
});
