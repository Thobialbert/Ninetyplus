import { site } from "@/config/site";

/** Convert a set of decimal odds into probabilities with the bookmaker margin removed. */
export function removeMargin(odds: number[]): number[] {
  const inv = odds.map((o) => 1 / o);
  const total = inv.reduce((a, b) => a + b, 0);
  return inv.map((x) => x / total);
}

/**
 * Implied probability for a single two-way price when we only have one side.
 * Assumes a typical 5% overround.
 */
export function impliedSingle(odds: number, overround = 1.05): number {
  return 1 / odds / overround;
}

export function isValue(p: number, implied: number): boolean {
  return p - implied >= site.valueEdge && p >= site.valueMinProbability;
}

/** Expected profit per 1 unit staked. */
export function expectedValue(p: number, odds: number): number {
  return p * odds - 1;
}
