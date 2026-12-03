import type { LiveMatch } from "@/lib/types";
import { outcomeProbs } from "@/lib/model";
import { teams } from "@/mocks/teams";

/** The model's pre-match call for a game. */
export function prePick(m: LiveMatch) {
  const probs = outcomeProbs(m.xgHome, m.xgAway);
  const idx = probs.indexOf(Math.max(...probs));
  const label = idx === 1 ? "Draw" : `${teams[idx === 0 ? m.home : m.away].name} win`;
  return { probs, idx, label };
}

export const resultIdx = (m: LiveMatch) => (m.goalsHome > m.goalsAway ? 0 : m.goalsHome === m.goalsAway ? 1 : 2);
export const isLive = (m: LiveMatch) => m.status === "LIVE" || m.status === "HT";
