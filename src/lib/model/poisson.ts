import type { Probs } from "@/lib/types";
import { tau } from "./dixon-coles";

/** Probability of exactly k goals when the expected number is lambda. */
export function poissonPmf(k: number, lambda: number): number {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

/**
 * matrix[i][j] = P(home scores i, away scores j).
 * Independent Poisson, with the optional Dixon-Coles low-score correction (rho ≠ 0).
 * Always normalised to sum to 1.
 */
export function scoreMatrix(lambdaHome: number, lambdaAway: number, maxGoals = 8, rho = 0): number[][] {
  const m: number[][] = [];
  let total = 0;
  for (let i = 0; i <= maxGoals; i++) {
    m[i] = [];
    for (let j = 0; j <= maxGoals; j++) {
      let p = poissonPmf(i, lambdaHome) * poissonPmf(j, lambdaAway);
      if (rho !== 0) p *= Math.max(0, tau(i, j, lambdaHome, lambdaAway, rho));
      m[i][j] = p;
      total += p;
    }
  }
  for (const row of m) for (let j = 0; j < row.length; j++) row[j] /= total;
  return m;
}

/**
 * Home / draw / away probabilities for the final result.
 * baseHome/baseAway let us start from a current score (used for in-play).
 * Normalised so the three values always sum to 1.
 */
export function outcomeProbs(
  lambdaHome: number,
  lambdaAway: number,
  baseHome = 0,
  baseAway = 0,
  maxGoals = 8,
  rho = 0,
): Probs {
  const m = scoreMatrix(lambdaHome, lambdaAway, maxGoals, baseHome === 0 && baseAway === 0 ? rho : 0);
  let h = 0, d = 0, a = 0;
  for (let i = 0; i <= maxGoals; i++)
    for (let j = 0; j <= maxGoals; j++) {
      const x = baseHome + i, y = baseAway + j;
      if (x > y) h += m[i][j];
      else if (x === y) d += m[i][j];
      else a += m[i][j];
    }
  const s = h + d + a;
  return [h / s, d / s, a / s];
}

/** P(total goals > 2.5) */
export function overProb(matrix: number[][], line = 2.5): number {
  let under = 0;
  matrix.forEach((row, i) => row.forEach((p, j) => { if (i + j < line) under += p; }));
  return 1 - under;
}

/** P(both teams score) from a score matrix */
export function bttsFromMatrix(matrix: number[][]): number {
  let none = 0;
  matrix.forEach((row, i) => row.forEach((p, j) => { if (i === 0 || j === 0) none += p; }));
  return 1 - none;
}

/** P(both teams score), assuming independence */
export function bttsProb(lambdaHome: number, lambdaAway: number): number {
  return (1 - poissonPmf(0, lambdaHome)) * (1 - poissonPmf(0, lambdaAway));
}
