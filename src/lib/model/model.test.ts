import { describe, expect, it } from "vitest";
import { bttsProb, outcomeProbs, overProb, poissonPmf, scoreMatrix } from "./poisson";
import { expectedValue, impliedSingle, isValue, removeMargin } from "./value";
import { inPlayProbs } from "./inplay";
import { predict } from "./predict";
import { confidenceFor, expectedGoals, leagueAverages, type TeamRecord } from "./ratings";
import { fixtures } from "@/mocks/fixtures";

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

describe("poisson", () => {
  it("pmf sums to ~1", () => {
    let s = 0;
    for (let k = 0; k < 30; k++) s += poissonPmf(k, 1.6);
    expect(s).toBeCloseTo(1, 10);
  });
  it("pmf(0) = e^-lambda", () => {
    expect(poissonPmf(0, 1.3)).toBeCloseTo(Math.exp(-1.3), 12);
  });
  it("outcome probabilities sum to 1", () => {
    expect(sum(outcomeProbs(1.7, 1.1))).toBeCloseTo(1, 10);
  });
  it("equal teams give equal home and away chances", () => {
    const [h, , a] = outcomeProbs(1.4, 1.4);
    expect(h).toBeCloseTo(a, 10);
  });
  it("stronger home attack raises home win chance", () => {
    expect(outcomeProbs(2.2, 1)[0]).toBeGreaterThan(outcomeProbs(1.2, 1)[0]);
  });
  it("over 2.5 and BTTS are between 0 and 1 and behave sensibly", () => {
    const m = scoreMatrix(1.5, 1.2);
    const o = overProb(m);
    expect(o).toBeGreaterThan(0);
    expect(o).toBeLessThan(1);
    expect(overProb(scoreMatrix(2.5, 2))).toBeGreaterThan(o);
    expect(bttsProb(1.5, 1.2)).toBeCloseTo((1 - Math.exp(-1.5)) * (1 - Math.exp(-1.2)), 12);
  });
});

describe("value", () => {
  it("removes the margin so probabilities sum to 1", () => {
    expect(sum(removeMargin([2.5, 3.4, 2.9]))).toBeCloseTo(1, 12);
  });
  it("single-price implied probability includes the overround", () => {
    expect(impliedSingle(2)).toBeCloseTo(0.5 / 1.05, 12);
  });
  it("flags value only above the edge and minimum probability", () => {
    expect(isValue(0.44, 0.38)).toBe(true);
    expect(isValue(0.44, 0.41)).toBe(false);
    expect(isValue(0.24, 0.15)).toBe(false);
  });
  it("expected value", () => {
    expect(expectedValue(0.5, 2.2)).toBeCloseTo(0.1, 12);
  });
});

describe("in-play", () => {
  it("at full time a 1-0 lead is a certain home win", () => {
    const [h] = inPlayProbs(1.5, 1.2, 90, 1, 0);
    expect(h).toBeCloseTo(1, 10);
  });
  it("leading late is more certain than leading early", () => {
    expect(inPlayProbs(1.5, 1.2, 80, 1, 0)[0]).toBeGreaterThan(inPlayProbs(1.5, 1.2, 20, 1, 0)[0]);
  });
});

describe("predict", () => {
  it("produces consistent markets for every sample fixture", () => {
    for (const f of fixtures) {
      const p = predict(f);
      expect(sum(p.probs)).toBeCloseTo(1, 10);
      expect(p.markets).toHaveLength(5);
      expect(p.pick.p).toBe(Math.max(...p.probs));
      p.value.forEach((v) => expect(v.isValue).toBe(true));
    }
  });
});

describe("predict without odds", () => {
  it("still gives probabilities but no value", () => {
    const p = predict({ ...fixtures[0], odds: undefined });
    expect(sum(p.probs)).toBeCloseTo(1, 10);
    expect(p.value).toHaveLength(0);
    p.markets.forEach((m) => expect(m.implied).toBeNull());
  });
});

describe("ratings", () => {
  const rec = (hf: number, ha: number, af: number, aa: number, n = 6): TeamRecord =>
    ({ homePlayed: n, homeFor: hf, homeAgainst: ha, awayPlayed: n, awayFor: af, awayAgainst: aa });
  it("average teams get league-average expected goals", () => {
    const avg = { home: 1.5, away: 1.2 };
    const t = rec(9, 7.2, 7.2, 9);
    const xg = expectedGoals(t, t, avg);
    expect(xg.xgHome).toBeCloseTo(1.5, 6);
    expect(xg.xgAway).toBeCloseTo(1.2, 6);
  });
  it("a stronger attack raises expected goals", () => {
    const avg = { home: 1.5, away: 1.2 };
    const base = rec(9, 7.2, 7.2, 9);
    expect(expectedGoals(rec(15, 7.2, 7.2, 9), base, avg).xgHome).toBeGreaterThan(expectedGoals(base, base, avg).xgHome);
  });
  it("falls back to typical averages early in a season", () => {
    expect(leagueAverages([rec(1, 0, 0, 1, 1)])).toEqual({ home: 1.5, away: 1.2 });
  });
  it("confidence grows with games played", () => {
    expect(confidenceFor(rec(0, 0, 0, 0, 1), rec(0, 0, 0, 0, 1))).toBe("Low");
    expect(confidenceFor(rec(0, 0, 0, 0, 6), rec(0, 0, 0, 0, 6))).toBe("High");
  });
});

import { seasonFor } from "@/config/leagues";
describe("seasons", () => {
  it("matches API-Football season labels", () => {
    expect(seasonFor("pl", new Date("2026-12-04"))).toBe(2026);
    expect(seasonFor("pl", new Date("2027-03-01"))).toBe(2026);
    expect(seasonFor("np", new Date("2026-12-04"))).toBe(2027);
  });
});
