import type { Confidence } from "@/lib/types";

/** A team's home and away record this season (from the league table). */
export interface TeamRecord {
  homePlayed: number; homeFor: number; homeAgainst: number;
  awayPlayed: number; awayFor: number; awayAgainst: number;
}

export interface LeagueAverages { home: number; away: number }

const FALLBACK: LeagueAverages = { home: 1.5, away: 1.2 };
/** Pseudo-games that pull small samples towards the league average. */
const SHRINK = 4;

export function leagueAverages(records: TeamRecord[]): LeagueAverages {
  const games = records.reduce((s, r) => s + r.homePlayed, 0);
  if (games < 5) return FALLBACK;
  return {
    home: records.reduce((s, r) => s + r.homeFor, 0) / games,
    away: records.reduce((s, r) => s + r.awayFor, 0) / games,
  };
}

const rate = (goals: number, played: number, avg: number) => (goals + SHRINK * avg) / (played + SHRINK) / avg;
const clamp = (x: number) => Math.min(4, Math.max(0.2, x));

/**
 * Expected goals for each side:
 *   home xG = league home average × home attack (at home) × away defence (away)
 *   away xG = league away average × away attack (away) × home defence (at home)
 */
export function expectedGoals(home: TeamRecord, away: TeamRecord, avg: LeagueAverages) {
  const homeAttack = rate(home.homeFor, home.homePlayed, avg.home);
  const awayDefence = rate(away.awayAgainst, away.awayPlayed, avg.home);
  const awayAttack = rate(away.awayFor, away.awayPlayed, avg.away);
  const homeDefence = rate(home.homeAgainst, home.homePlayed, avg.away);
  return {
    xgHome: clamp(avg.home * homeAttack * awayDefence),
    xgAway: clamp(avg.away * awayAttack * homeDefence),
  };
}

export function confidenceFor(home: TeamRecord, away: TeamRecord): Confidence {
  const n = Math.min(home.homePlayed + home.awayPlayed, away.homePlayed + away.awayPlayed);
  return n >= 10 ? "High" : n >= 5 ? "Medium" : "Low";
}
