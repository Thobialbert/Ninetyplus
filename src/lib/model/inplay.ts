import type { Probs } from "@/lib/types";
import { outcomeProbs } from "./poisson";

/**
 * Win/draw/loss chances during a match: the pre-match expected goals are scaled
 * to the minutes left, then added to the current score.
 */
export function inPlayProbs(
  xgHome: number,
  xgAway: number,
  minute: number,
  goalsHome: number,
  goalsAway: number,
): Probs {
  const remaining = Math.max(0, (90 - minute) / 90);
  return outcomeProbs(xgHome * remaining, xgAway * remaining, goalsHome, goalsAway);
}
