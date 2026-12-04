export type LeagueId = "pl" | "ll" | "sa" | "bl" | "np";
export type Confidence = "High" | "Medium" | "Low";
export type Probs = [home: number, draw: number, away: number];

export interface League {
  id: LeagueId;
  name: string;
  country: string;
}

export interface Team {
  id: string;
  name: string;
  code: string;
  /** badge background colour */
  bg: string;
  /** badge text colour */
  fg: string;
}

export interface Fixture {
  id: string;
  league: LeagueId;
  home: Team;
  away: Team;
  /** ISO timestamp, UTC */
  kickoff: string;
  xgHome: number;
  xgAway: number;
  /** bookmaker prices; missing when no bookmaker has priced the game yet */
  odds?: Partial<{ home: number; draw: number; away: number; over25: number; btts: number }>;
  /** Dixon-Coles low-score correction (0 = plain Poisson) */
  rho?: number;
  /** which bookmaker the odds come from, e.g. "Pinnacle" */
  oddsSource?: string;
  /** which model produced xgHome/xgAway */
  modelName?: string;
  confidence: Confidence;
  /** last five results, oldest first, e.g. "WWDLW" */
  formHome: string;
  formAway: string;
  reasoning: string;
}

export interface Market {
  key: "home" | "draw" | "away" | "over25" | "btts";
  label: string;
  p: number;
  odds: number | null;
  implied: number | null;
  edge: number | null;
  isValue: boolean;
}

export interface Prediction {
  fixture: Fixture;
  matrix: number[][];
  probs: Probs;
  over25: number;
  btts: number;
  markets: Market[];
  pick: Market;
  value: Market[];
  topScores: { home: number; away: number; p: number }[];
}

export type MatchStatus = "NS" | "LIVE" | "HT" | "FT" | "PST";

export interface LiveMatch {
  id: string;
  league: LeagueId;
  home: Team;
  away: Team;
  kickoff: string;
  status: MatchStatus;
  minute?: number;
  goalsHome: number;
  goalsAway: number;
  xgHome: number;
  xgAway: number;
  events: { minute: number; side: "home" | "away" }[];
  /** links to a full prediction page when we have one */
  fixtureId?: string;
}

export type ArticleCategory = "Preview" | "Analysis" | "Results" | "Guide";

export interface Article {
  slug: string;
  category: ArticleCategory;
  league?: LeagueId;
  home?: Team;
  away?: Team;
  publishedAt: string;
  title: string;
  summary: string;
  body: string[];
  /** big number shown on the article artwork */
  figure: string;
  fixtureId?: string;
}

export interface WeekRecord {
  week: string;
  picks: number;
  won: number;
  profit: number;
}

export type DataSource = "live" | "sample";
