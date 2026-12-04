/**
 * Walk-forward backtest: for every match in the test period, fit the model using
 * ONLY matches played before that week, predict, then compare with what happened
 * and with the bookmakers' prices. No look-ahead.
 *
 * Measures:
 *  - log loss of the model vs the Pinnacle closing line (the market's best estimate)
 *  - hit rate of the main pick, and calibration
 *  - value bets: model probability ≥ 5 points above Pinnacle's pre-match price,
 *    bet at Bet365 (what a UK punter can actually get), level £1 stakes
 *  - closing line value (CLV): did we get a better price than the sharp closing line?
 */
import { expectedGoalsDC, fitDixonColes } from "@/lib/model/dixon-coles";
import { outcomeProbs } from "@/lib/model/poisson";
import { removeMargin } from "@/lib/model/value";
import type { FdMatch } from "@/lib/football-data";

export interface BacktestOptions {
  xi?: number;
  edge?: number;
  minProbability?: number;
  /** skip predictions where either team has less than this much weighted history */
  minHistory?: number;
}

export interface LeagueSummary {
  league: string;
  matches: number;
  hitRate: number;
  modelLogLoss: number;
  marketLogLoss: number;
  valueBets: number;
  won: number;
  profit: number;
  roi: number;
  clv: number;
}

export interface StrategyResult {
  id: string;
  name: string;
  description: string;
  bets: number;
  won: number;
  profit: number;
  roi: number;
  avgOdds: number;
  clv: number;
}

export interface BacktestResult {
  generatedAt: string;
  model: string;
  xi: number;
  from: string;
  to: string;
  matches: number;
  hitRate: number;
  logLoss: { model: number; market: number };
  calibration: { predicted: number; actual: number; n: number }[];
  mainPick: { bets: number; won: number; profit: number; roi: number };
  valueBets: { bets: number; won: number; profit: number; roi: number; avgOdds: number; clv: number };
  monthly: { month: string; profit: number; cumulative: number }[];
  byLeague: LeagueSummary[];
  /** best mix of model and Pinnacle's pre-match price: p = w × model + (1 − w) × Pinnacle */
  blend: { weight: number; logLoss: number; curve: { weight: number; logLoss: number }[] };
  strategies: StrategyResult[];
}

const resultIdx = (m: FdMatch) => (m.homeGoals > m.awayGoals ? 0 : m.homeGoals === m.awayGoals ? 1 : 2);
const weekStart = (d: Date) => {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x;
};
const round = (x: number, dp = 4) => Math.round(x * 10 ** dp) / 10 ** dp;

interface Row {
  league: string;
  date: Date;
  p: number[];
  result: number;
  market?: number[];
  /** Pinnacle pre-match, margin removed */
  pre?: number[];
  /** Bet365 (or market average) pre-match prices */
  price?: number[];
  hitPick: boolean;
  pickOdds?: number;
  bet?: { outcome: number; odds: number; won: boolean; clv?: number };
}

export function runBacktest(leagues: Record<string, FdMatch[]>, testFrom: Date, opts: BacktestOptions = {}): BacktestResult {
  const xi = opts.xi ?? 0.0019;
  const edge = opts.edge ?? 0.05;
  const minP = opts.minProbability ?? 0.25;
  const minHistory = opts.minHistory ?? 6;
  const rows: Row[] = [];

  for (const [league, raw] of Object.entries(leagues)) {
    const all = [...raw].sort((a, b) => a.date.getTime() - b.date.getTime());
    const test = all.filter((m) => m.date >= testFrom);
    const groups = new Map<number, FdMatch[]>();
    for (const m of test) {
      const k = weekStart(m.date).getTime();
      groups.set(k, [...(groups.get(k) ?? []), m]);
    }
    for (const [k, ms] of groups) {
      const model = fitDixonColes(all, new Date(k), { xi });
      for (const m of ms) {
        const xg = expectedGoalsDC(model, m.home, m.away);
        if (!xg.known || Math.min(xg.homeRating.weight, xg.awayRating.weight) < minHistory) continue;
        const p = outcomeProbs(xg.xgHome, xg.xgAway, 0, 0, 8, model.rho);
        const result = resultIdx(m);
        const close = m.odds.pinClose ?? m.odds.pin ?? m.odds.avg;
        const market = close ? removeMargin(close) : undefined;
        const pick = p.indexOf(Math.max(...p));
        const priceSet = m.odds.b365 ?? m.odds.avg;
        const pin = m.odds.pin ?? m.odds.avg;
        const row: Row = {
          league, date: m.date, p, result, market, hitPick: pick === result, pickOdds: priceSet?.[pick],
          pre: pin ? removeMargin(pin) : undefined, price: priceSet,
        };

        const pre = pin;
        if (pre && priceSet) {
          const fair = removeMargin(pre);
          let best = -1, bestEdge = 0;
          for (let o = 0; o < 3; o++) {
            const e = p[o] - fair[o];
            if (p[o] >= minP && e >= edge && e > bestEdge) { best = o; bestEdge = e; }
          }
          if (best >= 0) {
            const odds = priceSet[best];
            row.bet = { outcome: best, odds, won: best === result, clv: market ? odds * market[best] - 1 : undefined };
          }
        }
        rows.push(row);
      }
    }
  }

  rows.sort((a, b) => a.date.getTime() - b.date.getTime());
  const ll = (rs: Row[], f: (r: Row) => number[] | undefined) => {
    const ok = rs.filter((r) => f(r));
    return ok.length ? ok.reduce((s, r) => s - Math.log(Math.max(1e-12, f(r)![r.result])), 0) / ok.length : 0;
  };
  const withMarket = rows.filter((r) => r.market);

  // calibration over all three outcomes
  const bins = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((c) => ({ c, n: 0, hits: 0, sum: 0 }));
  for (const r of rows) r.p.forEach((pp, o) => {
    const b = bins.find((x) => Math.abs(pp - x.c) < 0.05);
    if (b) { b.n++; b.sum += pp; if (o === r.result) b.hits++; }
  });

  const picks = rows.filter((r) => r.pickOdds);
  const pickProfit = picks.reduce((s, r) => s + (r.hitPick ? r.pickOdds! - 1 : -1), 0);
  const bets = rows.filter((r) => r.bet);
  const betProfit = (rs: Row[]) => rs.reduce((s, r) => s + (r.bet!.won ? r.bet!.odds - 1 : -1), 0);
  const clvOf = (rs: Row[]) => {
    const c = rs.filter((r) => r.bet!.clv !== undefined);
    return c.length ? c.reduce((s, r) => s + r.bet!.clv!, 0) / c.length : 0;
  };

  const monthly: BacktestResult["monthly"] = [];
  let cum = 0;
  for (const r of bets) {
    const month = r.date.toISOString().slice(0, 7);
    const pr = r.bet!.won ? r.bet!.odds - 1 : -1;
    cum += pr;
    const last = monthly[monthly.length - 1];
    if (last?.month === month) { last.profit = round(last.profit + pr, 2); last.cumulative = round(cum, 2); }
    else monthly.push({ month, profit: round(pr, 2), cumulative: round(cum, 2) });
  }

  const byLeague: LeagueSummary[] = Object.keys(leagues).map((league) => {
    const rs = rows.filter((r) => r.league === league);
    const bs = rs.filter((r) => r.bet);
    const pf = betProfit(bs);
    return {
      league,
      matches: rs.length,
      hitRate: round(rs.length ? rs.filter((r) => r.hitPick).length / rs.length : 0),
      modelLogLoss: round(ll(rs.filter((r) => r.market), (r) => r.p)),
      marketLogLoss: round(ll(rs, (r) => r.market)),
      valueBets: bs.length,
      won: bs.filter((r) => r.bet!.won).length,
      profit: round(pf, 2),
      roi: round(bs.length ? pf / bs.length : 0),
      clv: round(clvOf(bs)),
    };
  });

  // ---- blend of model and market ----
  const blendable = rows.filter((r) => r.pre && r.market);
  const mix = (r: Row, w: number) => r.p.map((x, o) => w * x + (1 - w) * r.pre![o]);
  const curve = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1].map((w) => ({ weight: w, logLoss: round(ll(blendable, (r) => mix(r, w))) }));
  const bestBlend = curve.reduce((a, b) => (b.logLoss < a.logLoss ? b : a), curve[0]);

  // ---- alternative betting strategies, all at Bet365 prices ----
  const evaluate = (id: string, name: string, description: string, choose: (r: Row) => number) => {
    const picks = rows
      .filter((r) => r.price)
      .map((r) => ({ r, o: choose(r) }))
      .filter((x) => x.o >= 0);
    const profit = picks.reduce((s, { r, o }) => s + (o === r.result ? r.price![o] - 1 : -1), 0);
    const withClose = picks.filter(({ r }) => r.market);
    return {
      id, name, description,
      bets: picks.length,
      won: picks.filter(({ r, o }) => o === r.result).length,
      profit: round(profit, 2),
      roi: round(picks.length ? profit / picks.length : 0),
      avgOdds: round(picks.length ? picks.reduce((s, { r, o }) => s + r.price![o], 0) / picks.length : 0, 2),
      clv: round(withClose.length ? withClose.reduce((s, { r, o }) => s + r.price![o] * r.market![o] - 1, 0) / withClose.length : 0),
    } satisfies StrategyResult;
  };
  const bestOutcome = (score: (r: Row, o: number) => number, min: number, r: Row) => {
    let best = -1, top = min;
    for (let o = 0; o < 3; o++) { const v = score(r, o); if (v >= top) { top = v; best = o; } }
    return best;
  };
  const strategies: StrategyResult[] = [
    evaluate("model-5", "Model value (current)", `Model probability ≥ ${edge * 100} points above Pinnacle`, (r) => (r.bet ? r.bet.outcome : -1)),
    ...[0.03, 0.05].map((e) => evaluate(`blend-${e * 100}`, `Blend value ${e * 100}%`, `Blend (${Math.round(bestBlend.weight * 100)}% model) with expected value ≥ ${e * 100}% at Bet365`,
      (r) => (r.pre ? bestOutcome((x, o) => mix(x, bestBlend.weight)[o] * x.price![o] - 1, e, r) : -1))),
    ...[0.02, 0.04].map((e) => evaluate(`price-${e * 100}`, `Price check ${e * 100}%`, `Bet365 price at least ${e * 100}% above Pinnacle's fair price`,
      (r) => (r.pre ? bestOutcome((x, o) => x.pre![o] * x.price![o] - 1, e, r) : -1))),
  ];

  return {
    generatedAt: new Date().toISOString(),
    model: "Dixon-Coles v2",
    xi,
    from: rows[0]?.date.toISOString() ?? "",
    to: rows[rows.length - 1]?.date.toISOString() ?? "",
    matches: rows.length,
    hitRate: round(rows.length ? rows.filter((r) => r.hitPick).length / rows.length : 0),
    logLoss: { model: round(ll(withMarket, (r) => r.p)), market: round(ll(withMarket, (r) => r.market)) },
    calibration: bins.filter((b) => b.n >= 20).map((b) => ({ predicted: round(b.sum / b.n, 3), actual: round(b.hits / b.n, 3), n: b.n })),
    mainPick: { bets: picks.length, won: picks.filter((r) => r.hitPick).length, profit: round(pickProfit, 2), roi: round(picks.length ? pickProfit / picks.length : 0) },
    valueBets: {
      bets: bets.length,
      won: bets.filter((r) => r.bet!.won).length,
      profit: round(betProfit(bets), 2),
      roi: round(bets.length ? betProfit(bets) / bets.length : 0),
      avgOdds: round(bets.length ? bets.reduce((s, r) => s + r.bet!.odds, 0) / bets.length : 0, 2),
      clv: round(clvOf(bets)),
    },
    monthly,
    byLeague,
    blend: { weight: bestBlend.weight, logLoss: bestBlend.logLoss, curve },
    strategies,
  };
}
