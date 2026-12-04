/**
 * Dixon-Coles football model (Dixon & Coles, 1997) with time decay.
 *
 *   home goals ~ Poisson(λ),  λ = exp(μ + home + attack[home] + defence[away])
 *   away goals ~ Poisson(ν),  ν = exp(μ +        attack[away] + defence[home])
 *
 * plus a correction (rho) for the low scores 0-0, 1-0, 0-1 and 1-1, which plain
 * Poisson gets wrong. Older matches count less: weight = exp(-xi × days ago).
 *
 * Fitted by weighted maximum likelihood using coordinate updates (each parameter
 * has a closed-form update given the others), then a 1-D search for rho.
 * A small prior (PRIOR matches at average strength) stops teams with few games
 * getting extreme ratings.
 */

export interface MatchResult {
  home: string;
  away: string;
  homeGoals: number;
  awayGoals: number;
  date: Date;
}

export interface TeamRating {
  /** log attack strength, 0 = league average, higher = scores more */
  attack: number;
  /** log defence weakness, 0 = league average, lower = concedes less */
  defence: number;
  /** effective (time-weighted) number of matches behind the rating */
  weight: number;
}

export interface DixonColesModel {
  teams: Record<string, TeamRating>;
  mu: number;
  home: number;
  rho: number;
  xi: number;
  fittedAt: string;
  matches: number;
}

export interface FitOptions {
  /** time decay per day. 0.0019 ≈ a match a year old counts half */
  xi?: number;
  /** pseudo-matches pulling each team towards average */
  prior?: number;
  iterations?: number;
  /** ignore matches older than this many days */
  maxAgeDays?: number;
}

const DAY = 86_400_000;

export function tau(hg: number, ag: number, lambda: number, nu: number, rho: number): number {
  if (hg === 0 && ag === 0) return 1 - lambda * nu * rho;
  if (hg === 0 && ag === 1) return 1 + lambda * rho;
  if (hg === 1 && ag === 0) return 1 + nu * rho;
  if (hg === 1 && ag === 1) return 1 - rho;
  return 1;
}

export function fitDixonColes(all: MatchResult[], asOf: Date, opts: FitOptions = {}): DixonColesModel {
  const xi = opts.xi ?? 0.0019;
  const prior = opts.prior ?? 2;
  const iterations = opts.iterations ?? 80;
  const maxAge = opts.maxAgeDays ?? 730;

  const ms = all
    .filter((m) => m.date < asOf && (asOf.getTime() - m.date.getTime()) / DAY <= maxAge)
    .map((m) => ({ ...m, w: Math.exp((-xi * (asOf.getTime() - m.date.getTime())) / DAY) }));

  const names = [...new Set(ms.flatMap((m) => [m.home, m.away]))];
  const att: Record<string, number> = {}, def: Record<string, number> = {}, wt: Record<string, number> = {};
  for (const n of names) { att[n] = 0; def[n] = 0; wt[n] = 0; }
  for (const m of ms) { wt[m.home] += m.w; wt[m.away] += m.w; }

  const W = ms.reduce((s, m) => s + m.w, 0);
  if (ms.length === 0 || W === 0) {
    return { teams: {}, mu: Math.log(1.35), home: 0.25, rho: -0.05, xi, fittedAt: asOf.toISOString(), matches: 0 };
  }
  const goals = ms.reduce((s, m) => s + m.w * (m.homeGoals + m.awayGoals), 0) / (2 * W);
  let mu = Math.log(Math.max(goals, 0.3));
  let home = 0.25;

  for (let it = 0; it < iterations; it++) {
    // attack: team's goals scored vs expected-without-attack
    const sy: Record<string, number> = {}, se: Record<string, number> = {};
    for (const n of names) { sy[n] = 0; se[n] = 0; }
    for (const m of ms) {
      sy[m.home] += m.w * m.homeGoals; se[m.home] += m.w * Math.exp(mu + home + def[m.away]);
      sy[m.away] += m.w * m.awayGoals; se[m.away] += m.w * Math.exp(mu + def[m.home]);
    }
    for (const n of names) {
      const rbar = se[n] / Math.max(wt[n], 1e-9);
      att[n] = Math.log((sy[n] + prior * rbar) / (se[n] + prior * rbar));
    }
    // defence: goals conceded vs expected-without-defence
    for (const n of names) { sy[n] = 0; se[n] = 0; }
    for (const m of ms) {
      sy[m.away] += m.w * m.homeGoals; se[m.away] += m.w * Math.exp(mu + home + att[m.home]);
      sy[m.home] += m.w * m.awayGoals; se[m.home] += m.w * Math.exp(mu + att[m.away]);
    }
    for (const n of names) {
      const rbar = se[n] / Math.max(wt[n], 1e-9);
      def[n] = Math.log((sy[n] + prior * rbar) / (se[n] + prior * rbar));
    }
    // home advantage
    let hy = 0, he = 0;
    for (const m of ms) { hy += m.w * m.homeGoals; he += m.w * Math.exp(mu + att[m.home] + def[m.away]); }
    home = Math.log(Math.max(hy, 1e-9) / he);
    // overall goal level
    let gy = 0, ge = 0;
    for (const m of ms) {
      gy += m.w * (m.homeGoals + m.awayGoals);
      ge += m.w * (Math.exp(home + att[m.home] + def[m.away]) + Math.exp(att[m.away] + def[m.home]));
    }
    mu = Math.log(Math.max(gy, 1e-9) / ge);
    // identifiability: centre attack and defence on 0
    const ma = names.reduce((s, n) => s + att[n], 0) / names.length;
    const md = names.reduce((s, n) => s + def[n], 0) / names.length;
    for (const n of names) { att[n] -= ma; def[n] -= md; }
    mu += ma + md;
  }

  // rho: maximise the low-score correction term
  let rho = 0, best = -Infinity;
  for (let r = -0.25; r <= 0.1001; r += 0.005) {
    let ll = 0, ok = true;
    for (const m of ms) {
      if (m.homeGoals > 1 || m.awayGoals > 1) continue;
      const t = tau(m.homeGoals, m.awayGoals, Math.exp(mu + home + att[m.home] + def[m.away]), Math.exp(mu + att[m.away] + def[m.home]), r);
      if (t <= 0) { ok = false; break; }
      ll += m.w * Math.log(t);
    }
    if (ok && ll > best) { best = ll; rho = r; }
  }

  const teams: Record<string, TeamRating> = {};
  for (const n of names) teams[n] = { attack: att[n], defence: def[n], weight: wt[n] };
  return { teams, mu, home, rho: Math.round(rho * 1000) / 1000, xi, fittedAt: asOf.toISOString(), matches: ms.length };
}

/** Rating used for a team the model hasn't seen (e.g. just promoted): a little below average. */
export const UNKNOWN_TEAM: TeamRating = { attack: -0.15, defence: 0.15, weight: 0 };

export function expectedGoalsDC(model: DixonColesModel, home: string, away: string) {
  const h = model.teams[home] ?? UNKNOWN_TEAM;
  const a = model.teams[away] ?? UNKNOWN_TEAM;
  return {
    xgHome: Math.exp(model.mu + model.home + h.attack + a.defence),
    xgAway: Math.exp(model.mu + a.attack + h.defence),
    known: Boolean(model.teams[home] && model.teams[away]),
    homeRating: h,
    awayRating: a,
  };
}
