import type { Probs } from "@/lib/types";

/** Probability of exactly k goals when the expected number is lambda. */
export function poissonPmf(k: number, lambda: number): number {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

/** matrix[i][j] = P(home scores i, away scores j), independent Poisson. */
export function scoreMatrix(lambdaHome: number, lambdaAway: number, maxGoals = 8): number[][] {
  const m: number[][] = [];
  for (let i = 0; i <= maxGoals; i++) {
    m[i] = [];
    for (let j = 0; j <= maxGoals; j++) m[i][j] = poissonPmf(i, lambdaHome) * poissonPmf(j, lambdaAway);
  }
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
): Probs {
  const m = scoreMatrix(lambdaHome, lambdaAway, maxGoals);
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

/** P(both teams score), assuming independence */
export function bttsProb(lambdaHome: number, lambdaAway: number): number {
  return (1 - poissonPmf(0, lambdaHome)) * (1 - poissonPmf(0, lambdaAway));
}
