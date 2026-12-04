/**
 * Builds fixtures, predictions inputs and live scores from API-Football.
 *
 * Request budget (free plan = 100 requests a day):
 *   fixtures by date: yesterday → +FIXTURE_DAYS_AHEAD days; today refreshes every LIVE_REFRESH_SECONDS.
 *                     The free plan only allows yesterday, today and tomorrow, so the default is 1.
 *   league tables:    1 per league, every 12 hours
 *   odds:             1–3 pages per league, every 12 hours
 * With LIVE_REFRESH_SECONDS=1800 (30 min) this stays under ~90 requests a day.
 * On a paid plan set LIVE_REFRESH_SECONDS=60 for minute-by-minute scores.
 */
import { apiGetRaw, cached } from "@/lib/api-football";
import { leagueByApiId, leagues, seasonFor } from "@/config/leagues";
import { dayKey } from "@/lib/format";
import {
  confidenceFor, expectedGoals, expectedGoalsDC, fitDixonColes, leagueAverages,
  type DixonColesModel, type TeamRecord,
} from "@/lib/model";
import { FD_DIVISIONS, loadSeason, loadUpcoming, type FdOdds } from "@/lib/football-data";
import { matchTeam } from "@/lib/team-names";
import backtest from "@/data/backtest.json";

/** Time decay chosen by `npm run backtest` (falls back to 0.0019 ≈ one-year half-life). */
const BEST_XI = (backtest as { xi?: number }).xi ?? 0.0019;
import type { Fixture, LeagueId, LiveMatch, MatchStatus, Team } from "@/lib/types";

const LIVE_REFRESH = Math.max(60, Number(process.env.LIVE_REFRESH_SECONDS) || 1800);
const DAYS_AHEAD = Math.min(7, Math.max(1, Number(process.env.FIXTURE_DAYS_AHEAD) || 1));
const SLOW_REFRESH = 12 * 3600;
const FUTURE_REFRESH = 6 * 3600;
const BET365 = 8;

/* ---------- API shapes (only the fields we use) ---------- */
interface ApiTeam { id: number; name: string }
interface ApiFixture {
  fixture: { id: number; date: string; status: { short: string; elapsed: number | null } };
  league: { id: number; season: number };
  teams: { home: ApiTeam; away: ApiTeam };
  goals: { home: number | null; away: number | null };
}
interface ApiSide { played: number; goals: { for: number; against: number } }
interface ApiStanding { team: ApiTeam; form: string | null; home: ApiSide; away: ApiSide }
interface ApiOdds {
  fixture: { id: number };
  bookmakers: { id: number; bets: { name: string; values: { value: string; odd: string }[] }[] }[];
}

/* ---------- helpers ---------- */
const PALETTE = ["#1E4DA1", "#B3122E", "#0B6E3B", "#5B2A86", "#C2410C", "#0E7490", "#7A1F3D", "#1F2937", "#4D7C0F", "#9D174D"];
export function teamFrom(t: ApiTeam): Team {
  const letters = t.name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  const code = (letters.length > 1 && letters[0].length <= 3 ? letters[0][0] + letters[1].slice(0, 2) : letters.join("").slice(0, 3)).toUpperCase();
  return { id: String(t.id), name: t.name, code: code || "FC", bg: PALETTE[t.id % PALETTE.length], fg: "#ffffff" };
}

export function statusFrom(short: string): MatchStatus {
  if (["1H", "2H", "ET", "P", "BT", "LIVE", "INT", "SUSP"].includes(short)) return "LIVE";
  if (short === "HT") return "HT";
  if (["FT", "AET", "PEN"].includes(short)) return "FT";
  if (["PST", "CANC", "ABD", "AWD", "WO"].includes(short)) return "PST";
  return "NS";
}

const EMPTY: TeamRecord = { homePlayed: 0, homeFor: 0, homeAgainst: 0, awayPlayed: 0, awayFor: 0, awayAgainst: 0 };
const ourApiIds = Object.values(leagues).map((l) => l.apiId);

/* ---------- cached loaders ---------- */
const loadDay = (date: string, seconds: number) =>
  cached(`fixtures-${date}-${seconds}`, seconds, async () => {
    const r = await apiGetRaw<ApiFixture>("/fixtures", { date, timezone: "Europe/London" });
    return r.response.filter((f) => ourApiIds.includes(f.league.id));
  })();

const loadTable = (id: LeagueId, season: number) =>
  cached(`standings-${id}-${season}`, SLOW_REFRESH, async () => {
    const r = await apiGetRaw<{ league: { standings: ApiStanding[][] } }>("/standings", { league: leagues[id].apiId, season });
    const rows = r.response[0]?.league.standings.flat() ?? [];
    return rows.map((s) => ({
      teamId: String(s.team.id),
      form: (s.form ?? "").replace(/[^WDL]/g, "").slice(-5),
      record: {
        homePlayed: s.home.played, homeFor: s.home.goals.for, homeAgainst: s.home.goals.against,
        awayPlayed: s.away.played, awayFor: s.away.goals.for, awayAgainst: s.away.goals.against,
      } satisfies TeamRecord,
    }));
  })();

type Odds = NonNullable<Fixture["odds"]>;
const loadOdds = (id: LeagueId, season: number) =>
  cached(`odds-${id}-${season}`, SLOW_REFRESH, async () => {
    const out: Record<string, Odds> = {};
    let page = 1, total = 1;
    do {
      const r = await apiGetRaw<ApiOdds>("/odds", { league: leagues[id].apiId, season, bookmaker: BET365, page });
      total = Math.min(r.paging?.total ?? 1, 3);
      for (const item of r.response) {
        const bets = item.bookmakers[0]?.bets ?? [];
        const val = (bet: string, v: string) => {
          const odd = bets.find((b) => b.name === bet)?.values.find((x) => x.value === v)?.odd;
          return odd ? Number(odd) : undefined;
        };
        out[String(item.fixture.id)] = {
          home: val("Match Winner", "Home"), draw: val("Match Winner", "Draw"), away: val("Match Winner", "Away"),
          over25: val("Goals Over/Under", "Over 2.5"), btts: val("Both Teams Score", "Yes"),
        };
      }
      page++;
    } while (page <= total);
    return out;
  })();

/* ---------- Dixon-Coles model from Football-Data.co.uk (free, no API requests used) ---------- */
const loadModel = (id: LeagueId, season: number) =>
  cached(`dc-${id}-${season}`, SLOW_REFRESH, async () => {
    const div = FD_DIVISIONS[id]!;
    const [prev, cur] = await Promise.all([loadSeason(div, season - 1), loadSeason(div, season)]);
    const matches = [...prev, ...cur];
    if (matches.length < 50) throw new Error(`Not enough results for ${div}`);
    const model = fitDixonColes(matches, new Date(), { xi: BEST_XI });
    return { model, teamNames: Object.keys(model.teams) };
  })();

interface UpcomingOdds { division: string; date: string; home: string; away: string; odds: FdOdds }
const loadFdUpcoming = cached("fd-fixtures", FUTURE_REFRESH, async (): Promise<UpcomingOdds[]> => {
  const divs = Object.values(FD_DIVISIONS);
  return (await loadUpcoming())
    .filter((f) => divs.includes(f.division))
    .map((f) => ({ division: f.division, date: f.date.toISOString(), home: f.home, away: f.away, odds: f.odds }));
});

function pickOdds(o: FdOdds): { odds: Odds; source: string } | undefined {
  const [x, src] = o.pin ? [o.pin, "Pinnacle"] : o.avg ? [o.avg, "market average"] : o.b365 ? [o.b365, "Bet365"] : [undefined, ""];
  if (!x) return undefined;
  return { odds: { home: x[0], draw: x[1], away: x[2], over25: o.pinOver25 ?? o.avgOver25 ?? o.b365Over25 }, source: src as string };
}

const fmt = (x: number) => x.toFixed(2);
function reasoningDC(home: Team, away: Team, xg: ReturnType<typeof expectedGoalsDC>, model: DixonColesModel) {
  const a = (r: { attack: number }) => fmt(Math.exp(r.attack));
  const d = (r: { defence: number }) => fmt(Math.exp(r.defence));
  const unknown = !xg.known ? " One of these teams has little or no recent top-flight data, so its rating is an estimate." : "";
  return `Dixon-Coles ratings from the last two seasons, with recent matches counting more (1.00 = league average). ${home.name}: attack ${a(xg.homeRating)}, defence ${d(xg.homeRating)} (lower is better). ${away.name}: attack ${a(xg.awayRating)}, defence ${d(xg.awayRating)}. With home advantage worth about ${Math.round((Math.exp(model.home) - 1) * 100)}% more goals, that gives expected goals of ${fmt(xg.xgHome)} for ${home.name} and ${fmt(xg.xgAway)} for ${away.name}.${unknown}`;
}

/* ---------- reasoning text ---------- */
function reasoning(home: Team, away: Team, h: TeamRecord, a: TeamRecord, xgHome: number, xgAway: number) {
  const per = (g: number, n: number) => (n ? (g / n).toFixed(1) : "–");
  if (h.homePlayed + a.awayPlayed < 4) {
    return `It's early in the season, so the model leans on league averages more than on either team's results so far. Expected goals: ${home.name} ${xgHome.toFixed(2)}, ${away.name} ${xgAway.toFixed(2)}.`;
  }
  return `At home this season ${home.name} score ${per(h.homeFor, h.homePlayed)} and concede ${per(h.homeAgainst, h.homePlayed)} goals a game. Away from home ${away.name} score ${per(a.awayFor, a.awayPlayed)} and concede ${per(a.awayAgainst, a.awayPlayed)}. Compared with the league average, that gives expected goals of ${xgHome.toFixed(2)} for ${home.name} and ${xgAway.toFixed(2)} for ${away.name}.`;
}

/* ---------- main loader ---------- */
export async function loadLiveData(now: Date) {
  const day = (offset: number) => dayKey(new Date(now.getTime() + offset * 86400000).toISOString());
  const plan: [string, number][] = [[day(-1), SLOW_REFRESH], [day(0), LIVE_REFRESH]];
  for (let i = 1; i <= DAYS_AHEAD; i++) plan.push([day(i), FUTURE_REFRESH]);
  // One refused date (e.g. outside the free plan's window) must not take the whole site down.
  const results = await Promise.allSettled(plan.map(([d, s]) => loadDay(d, s)));
  results.forEach((r, i) => { if (r.status === "rejected") console.warn(`[live-data] fixtures for ${plan[i][0]} unavailable:`, String(r.reason)); });
  if (results.every((r) => r.status === "rejected")) throw new Error("No fixture data available from API-Football");
  const all = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));

  const active = [...new Set(all.map((f) => leagueByApiId(f.league.id)!.id))];
  const models: Partial<Record<LeagueId, { model: DixonColesModel; teamNames: string[] }>> = {};
  await Promise.all(active.filter((id) => FD_DIVISIONS[id]).map(async (id) => {
    try { models[id] = await loadModel(id, seasonFor(id, now)); }
    catch (err) { console.warn(`[live-data] Dixon-Coles model for ${id} unavailable, using league table instead:`, String(err)); }
  }));
  const fdUpcoming = await loadFdUpcoming().catch((err) => { console.warn("[live-data] Football-Data fixtures unavailable:", String(err)); return [] as UpcomingOdds[]; });
  const tables: Partial<Record<LeagueId, Awaited<ReturnType<typeof loadTable>>>> = {};
  const odds: Partial<Record<LeagueId, Record<string, Odds>>> = {};
  await Promise.all(active.map(async (id) => {
    const season = seasonFor(id, now);
    tables[id] = await loadTable(id, season).catch(() => []);
    const hasUpcoming = all.some((f) => leagueByApiId(f.league.id)!.id === id && statusFrom(f.fixture.status.short) === "NS");
    odds[id] = hasUpcoming ? await loadOdds(id, season).catch(() => ({})) : {};
  }));

  const fixtures: Fixture[] = [];
  const live: LiveMatch[] = [];
  for (const f of all) {
    const lg = leagueByApiId(f.league.id)!.id;
    const table = tables[lg] ?? [];
    const rowH = table.find((r) => r.teamId === String(f.teams.home.id));
    const rowA = table.find((r) => r.teamId === String(f.teams.away.id));
    const h = rowH?.record ?? EMPTY, a = rowA?.record ?? EMPTY;
    const home = teamFrom(f.teams.home), away = teamFrom(f.teams.away);
    const status = statusFrom(f.fixture.status.short);
    const id = String(f.fixture.id);

    // Model: Dixon-Coles where we have Football-Data results, otherwise the league-table model.
    let xgHome: number, xgAway: number, rho = 0, modelName = "Poisson (league table)";
    let confidence = confidenceFor(h, a), why: string;
    const dc = models[lg];
    if (dc) {
      const fdHome = matchTeam(home.name, dc.teamNames);
      const fdAway = matchTeam(away.name, dc.teamNames);
      const xg = expectedGoalsDC(dc.model, fdHome ?? `?${home.name}`, fdAway ?? `?${away.name}`);
      ({ xgHome, xgAway } = xg);
      rho = dc.model.rho;
      modelName = "Dixon-Coles";
      const w = Math.min(xg.homeRating.weight, xg.awayRating.weight);
      confidence = !xg.known ? "Low" : w >= 15 ? "High" : w >= 6 ? "Medium" : "Low";
      why = reasoningDC(home, away, xg, dc.model);
    } else {
      ({ xgHome, xgAway } = expectedGoals(h, a, leagueAverages(table.map((r) => r.record))));
      why = reasoning(home, away, h, a, xgHome, xgAway);
    }

    if (status === "NS" && new Date(f.fixture.date) > now) {
      // Odds: Football-Data (Pinnacle, the sharpest bookmaker) first, then API-Football (Bet365).
      let fxOdds = odds[lg]?.[id], oddsSource = fxOdds ? "Bet365" : undefined;
      const div = FD_DIVISIONS[lg];
      if (div) {
        const kick = new Date(f.fixture.date).getTime();
        const same = fdUpcoming.filter((u) => u.division === div && Math.abs(new Date(u.date).getTime() - kick) < 36 * 3600_000);
        const names = [...new Set(same.flatMap((u) => [u.home, u.away]))];
        const uh = matchTeam(home.name, names), ua = matchTeam(away.name, names);
        const hit = same.find((u) => u.home === uh && u.away === ua);
        const picked = hit && pickOdds(hit.odds);
        if (picked) { fxOdds = { ...picked.odds, btts: fxOdds?.btts }; oddsSource = picked.source; }
      }
      fixtures.push({
        id, league: lg, home, away, kickoff: f.fixture.date, xgHome, xgAway, rho, modelName,
        odds: fxOdds, oddsSource, confidence,
        formHome: rowH?.form || "", formAway: rowA?.form || "",
        reasoning: why,
      });
    }
    live.push({
      id, league: lg, home, away, kickoff: f.fixture.date, status,
      minute: f.fixture.status.elapsed ?? undefined,
      goalsHome: f.goals.home ?? 0, goalsAway: f.goals.away ?? 0, xgHome, xgAway,
      events: [], fixtureId: status === "NS" ? id : undefined,
    });
  }
  return { fixtures, live };
}
