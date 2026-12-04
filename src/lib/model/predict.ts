import type { Fixture, Market, Prediction } from "@/lib/types";
import { bttsFromMatrix, outcomeProbs, overProb, scoreMatrix } from "./poisson";
import { impliedSingle, isValue, removeMargin } from "./value";

export const MODEL_VERSION = "v2 Dixon-Coles";

export function predict(f: Fixture): Prediction {
  const rho = f.rho ?? 0;
  const matrix = scoreMatrix(f.xgHome, f.xgAway, 8, rho);
  const probs = outcomeProbs(f.xgHome, f.xgAway, 0, 0, 8, rho);
  const over25 = overProb(matrix);
  const btts = bttsFromMatrix(matrix);
  const o = f.odds ?? {};
  const has1x2 = !!(o.home && o.draw && o.away);
  const [ih, id, ia] = has1x2 ? removeMargin([o.home!, o.draw!, o.away!]) : [null, null, null];

  const raw: Omit<Market, "edge" | "isValue">[] = [
    { key: "home", label: `${f.home.name} win`, p: probs[0], odds: o.home ?? null, implied: ih },
    { key: "draw", label: "Draw", p: probs[1], odds: o.draw ?? null, implied: id },
    { key: "away", label: `${f.away.name} win`, p: probs[2], odds: o.away ?? null, implied: ia },
    { key: "over25", label: "Over 2.5 goals", p: over25, odds: o.over25 ?? null, implied: o.over25 ? impliedSingle(o.over25) : null },
    { key: "btts", label: "Both teams score", p: btts, odds: o.btts ?? null, implied: o.btts ? impliedSingle(o.btts) : null },
  ];
  const markets: Market[] = raw.map((m) => ({
    ...m,
    edge: m.implied === null ? null : m.p - m.implied,
    isValue: m.implied === null ? false : isValue(m.p, m.implied),
  }));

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
    value: markets.filter((m) => m.isValue).sort((a, b) => (b.edge ?? 0) - (a.edge ?? 0)),
    topScores,
  };
}
