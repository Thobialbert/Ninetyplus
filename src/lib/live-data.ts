/**
 * Builds fixtures, predictions inputs and live scores from API-Football.
 *
 * Request budget (free plan = 100 requests a day):
 *   fixtures by date: 5 dates (yesterday → +3 days); today refreshes every LIVE_REFRESH_SECONDS
 *   league tables:    1 per league, every 12 hours
 *   odds:             1–3 pages per league, every 12 hours
 * With LIVE_REFRESH_SECONDS=1800 (30 min) this stays under ~90 requests a day.
 * On a paid plan set LIVE_REFRESH_SECONDS=60 for minute-by-minute scores.
 */
import { apiGetRaw, cached } from "@/lib/api-football";
import { leagueByApiId, leagues, seasonFor } from "@/config/leagues";
import { dayKey } from "@/lib/format";
import { confidenceFor, expectedGoals, leagueAverages, type TeamRecord } from "@/lib/model";
import type { Fixture, LeagueId, LiveMatch, MatchStatus, Team } from "@/lib/types";

const LIVE_REFRESH = Math.max(60, Number(process.env.LIVE_REFRESH_SECONDS) || 1800);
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
  const plan: [string, number][] = [
    [day(-1), SLOW_REFRESH], [day(0), LIVE_REFRESH], [day(1), FUTURE_REFRESH], [day(2), FUTURE_REFRESH], [day(3), FUTURE_REFRESH],
  ];
  const days = await Promise.all(plan.map(([d, s]) => loadDay(d, s)));
  const all = days.flat();

  const active = [...new Set(all.map((f) => leagueByApiId(f.league.id)!.id))];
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
    const { xgHome, xgAway } = expectedGoals(h, a, leagueAverages(table.map((r) => r.record)));
    const home = teamFrom(f.teams.home), away = teamFrom(f.teams.away);
    const status = statusFrom(f.fixture.status.short);
    const id = String(f.fixture.id);

    if (status === "NS" && new Date(f.fixture.date) > now) {
      fixtures.push({
        id, league: lg, home, away, kickoff: f.fixture.date, xgHome, xgAway,
        odds: odds[lg]?.[id], confidence: confidenceFor(h, a),
        formHome: rowH?.form || "", formAway: rowA?.form || "",
        reasoning: reasoning(home, away, h, a, xgHome, xgAway),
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
