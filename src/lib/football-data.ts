/**
 * Football-Data.co.uk loader: free CSV files of results and bookmaker odds.
 *   Results:  https://www.football-data.co.uk/mmz4281/{season}/{division}.csv   e.g. 2627/E0.csv
 *   Upcoming: https://www.football-data.co.uk/fixtures.csv
 * Column guide: https://www.football-data.co.uk/notes.txt
 *
 * Plain module (no Next.js imports) so both the website and `npm run backtest` can use it.
 */
import type { LeagueId } from "@/lib/types";
import type { MatchResult } from "@/lib/model/dixon-coles";

const BASE = process.env.FOOTBALL_DATA_BASE_URL || "https://www.football-data.co.uk";

/** Football-Data division codes for the leagues we cover (no NPFL file exists). */
export const FD_DIVISIONS: Partial<Record<LeagueId, string>> = { pl: "E0", ll: "SP1", sa: "I1", bl: "D1" };

/** 2026 → "2627" */
export const seasonCode = (startYear: number) => `${String(startYear % 100).padStart(2, "0")}${String((startYear + 1) % 100).padStart(2, "0")}`;

export interface FdOdds {
  /** Bet365 pre-match */
  b365?: [number, number, number];
  /** Pinnacle pre-match */
  pin?: [number, number, number];
  /** Pinnacle closing */
  pinClose?: [number, number, number];
  /** market average pre-match */
  avg?: [number, number, number];
  b365Over25?: number;
  pinOver25?: number;
  avgOver25?: number;
}

export interface FdMatch extends MatchResult {
  division: string;
  odds: FdOdds;
}

export interface FdFixture {
  division: string;
  date: Date;
  home: string;
  away: string;
  odds: FdOdds;
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const head = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const row: Record<string, string> = {};
    head.forEach((h, i) => { if (h) row[h] = (cells[i] ?? "").trim(); });
    return row;
  });
}

/** "05/12/2026" or "05/12/26" (+ "17:30") → Date. UK times are treated as UTC (close enough for modelling). */
export function parseFdDate(d: string, t = ""): Date | undefined {
  const m = d.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!m) return undefined;
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const [hh, mm] = /^\d{1,2}:\d{2}$/.test(t) ? t.split(":").map(Number) : [15, 0];
  return new Date(Date.UTC(year, Number(m[2]) - 1, Number(m[1]), hh, mm));
}

const num = (row: Record<string, string>, col: string) => {
  const v = Number(row[col]);
  return row[col] && Number.isFinite(v) && v > 1 ? v : undefined;
};
const trio = (row: Record<string, string>, a: string, b: string, c: string): [number, number, number] | undefined => {
  const x = num(row, a), y = num(row, b), z = num(row, c);
  return x && y && z ? [x, y, z] : undefined;
};

export function oddsFromRow(row: Record<string, string>): FdOdds {
  return {
    b365: trio(row, "B365H", "B365D", "B365A"),
    pin: trio(row, "PSH", "PSD", "PSA") ?? trio(row, "PH", "PD", "PA"),
    pinClose: trio(row, "PSCH", "PSCD", "PSCA"),
    avg: trio(row, "AvgH", "AvgD", "AvgA"),
    b365Over25: num(row, "B365>2.5"),
    pinOver25: num(row, "P>2.5"),
    avgOver25: num(row, "Avg>2.5"),
  };
}

export function matchesFromCsv(text: string): FdMatch[] {
  const out: FdMatch[] = [];
  for (const row of parseCsv(text)) {
    const date = parseFdDate(row.Date ?? "", row.Time);
    const hg = Number(row.FTHG), ag = Number(row.FTAG);
    if (!date || !row.HomeTeam || !row.AwayTeam || row.FTHG === "" || row.FTHG === undefined || !Number.isFinite(hg) || !Number.isFinite(ag)) continue;
    out.push({ division: row.Div ?? "", date, home: row.HomeTeam, away: row.AwayTeam, homeGoals: hg, awayGoals: ag, odds: oddsFromRow(row) });
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function fixturesFromCsv(text: string): FdFixture[] {
  const out: FdFixture[] = [];
  for (const row of parseCsv(text)) {
    const date = parseFdDate(row.Date ?? "", row.Time);
    if (!date || !row.HomeTeam || !row.AwayTeam) continue;
    out.push({ division: row.Div ?? "", date, home: row.HomeTeam, away: row.AwayTeam, odds: oddsFromRow(row) });
  }
  return out;
}

async function getText(url: string): Promise<string> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (res.status === 404) return "";
  if (!res.ok) throw new Error(`Football-Data ${url}: HTTP ${res.status}`);
  return res.text();
}

/** All finished matches for one division and season. Empty if the season file doesn't exist yet. */
export async function loadSeason(division: string, startYear: number): Promise<FdMatch[]> {
  return matchesFromCsv(await getText(`${BASE}/mmz4281/${seasonCode(startYear)}/${division}.csv`));
}

/** Upcoming fixtures with pre-match odds (usually the next few days). */
export async function loadUpcoming(): Promise<FdFixture[]> {
  return fixturesFromCsv(await getText(`${BASE}/fixtures.csv`));
}
