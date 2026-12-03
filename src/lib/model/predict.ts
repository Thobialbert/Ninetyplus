import type { Fixture, Market, Prediction, Team } from "@/lib/types";
import { bttsProb, outcomeProbs, overProb, scoreMatrix } from "./poisson";
import { impliedSingle, isValue, removeMargin } from "./value";

export const MODEL_VERSION = "v1-poisson";

export function predict(f: Fixture, teams: Record<string, Team>): Prediction {
  const matrix = scoreMatrix(f.xgHome, f.xgAway);
  const probs = outcomeProbs(f.xgHome, f.xgAway);
  const over25 = overProb(matrix);
  const btts = bttsProb(f.xgHome, f.xgAway);
  const [ih, id, ia] = removeMargin([f.odds.home, f.odds.draw, f.odds.away]);

  const raw: Omit<Market, "edge" | "isValue">[] = [
    { key: "home", label: `${teams[f.home].name} win`, p: probs[0], odds: f.odds.home, implied: ih },
    { key: "draw", label: "Draw", p: probs[1], odds: f.odds.draw, implied: id },
    { key: "away", label: `${teams[f.away].name} win`, p: probs[2], odds: f.odds.away, implied: ia },
    { key: "over25", label: "Over 2.5 goals", p: over25, odds: f.odds.over25, implied: impliedSingle(f.odds.over25) },
    { key: "btts", label: "Both teams score", p: btts, odds: f.odds.btts, implied: impliedSingle(f.odds.btts) },
  ];
  const markets: Market[] = raw.map((m) => ({ ...m, edge: m.p - m.implied, isValue: isValue(m.p, m.implied) }));

  const best = probs.indexOf(Math.max(...probs));
  const topScores: Prediction["topScores"] = [];
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5; j++) topScores.push({ home: i, away: j, p: matrix[i][j] });
  topScores.sort((a, b) => b.p - a.p);

  return {
    fixture: f,
    matrix,
    probs,
    over25,
    btts,
    markets,
    pick: markets[best],
    value: markets.filter((m) => m.isValue).sort((a, b) => b.edge - a.edge),
    topScores,
  };
}
