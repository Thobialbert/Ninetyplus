import { describe, expect, it, vi } from "vitest";

const now = new Date("2026-12-03T19:30:00Z");
const fx = (id: number, league: number, date: string, short: string, h: [number, string], a: [number, string], gh: number | null, ga: number | null, elapsed: number | null = null) => ({
  fixture: { id, date, status: { short, elapsed } }, league: { id: league, season: 2026 },
  teams: { home: { id: h[0], name: h[1] }, away: { id: a[0], name: a[1] } }, goals: { home: gh, away: ga },
});
const side = (p: number, f: number, a: number) => ({ played: p, goals: { for: f, against: a } });

vi.mock("@/lib/api-football", () => ({
  cached: (_k: string, _s: number, fn: () => unknown) => fn,
  apiGetRaw: vi.fn(async (path: string, params: Record<string, string | number>) => {
    if (path === "/fixtures") {
      const d = params.date;
      if (d === "2026-12-02") return { response: [fx(1, 39, "2026-12-02T20:00:00+00:00", "FT", [42, "Arsenal"], [40, "Liverpool"], 2, 1)] };
      if (d === "2026-12-03") return { response: [
        fx(2, 140, "2026-12-03T19:00:00+00:00", "2H", [529, "Barcelona"], [533, "Villarreal"], 1, 0, 67),
        fx(3, 999, "2026-12-03T19:00:00+00:00", "NS", [1, "Other"], [2, "League"], null, null),
      ] };
      if (d === "2026-12-05") throw new Error("Free plans do not have access to this date");
      if (d === "2026-12-04") return { response: [fx(4, 39, "2026-12-04T17:30:00+00:00", "NS", [42, "Arsenal"], [50, "Manchester City"], null, null)] };
      return { response: [] };
    }
    if (path === "/standings") return { response: [{ league: { standings: [[
      { team: { id: 42, name: "Arsenal" }, form: "WWDLW", home: side(7, 16, 4), away: side(7, 10, 6) },
      { team: { id: 50, name: "Manchester City" }, form: "WDWWW", home: side(7, 15, 6), away: side(7, 11, 8) },
      { team: { id: 40, name: "Liverpool" }, form: "LWWDW", home: side(7, 12, 7), away: side(7, 9, 9) },
    ]] } }] };
    if (path === "/odds") return { paging: { current: 1, total: 1 }, response: [{ fixture: { id: 4 }, bookmakers: [{ id: 8, bets: [
      { name: "Match Winner", values: [{ value: "Home", odd: "2.40" }, { value: "Draw", odd: "3.50" }, { value: "Away", odd: "2.90" }] },
      { name: "Goals Over/Under", values: [{ value: "Over 2.5", odd: "1.70" }, { value: "Under 2.5", odd: "2.10" }] },
      { name: "Both Teams Score", values: [{ value: "Yes", odd: "1.65" }, { value: "No", odd: "2.20" }] },
    ] }] }] };
    return { response: [] };
  }),
}));

vi.mock("@/lib/football-data", async (orig) => {
  const real = await orig<typeof import("@/lib/football-data")>();
  const teams = ["Arsenal", "Man City", "Liverpool", "Chelsea", "Wolves", "Everton"];
  const strength: Record<string, number> = { Arsenal: 0.4, "Man City": 0.35, Liverpool: 0.3, Chelsea: 0.1, Wolves: -0.3, Everton: -0.35 };
  const matches = [] as import("@/lib/football-data").FdMatch[];
  let t = Date.UTC(2025, 7, 10);
  for (let round = 0; round < 6; round++) for (const h of teams) for (const a of teams) {
    if (h === a) continue;
    t += 3600_000 * 20;
    const diff = strength[h] - strength[a];
    matches.push({ division: "E0", date: new Date(t), home: h, away: a, homeGoals: diff > 0.2 ? 2 : 1, awayGoals: diff < -0.2 ? 2 : (round % 2), odds: {} });
  }
  return {
    ...real,
    loadSeason: vi.fn(async (div: string, year: number) => (div === "E0" && year === 2026 ? matches : [])),
    loadUpcoming: vi.fn(async () => [
      { division: "E0", date: new Date("2026-12-04T17:30:00Z"), home: "Arsenal", away: "Man City", odds: { pin: [2.3, 3.5, 3.2], pinOver25: 1.8 } },
    ]),
  };
});

describe("loadLiveData", () => {
  it("maps API-Football responses into fixtures and live matches", async () => {
    const { loadLiveData } = await import("./live-data");
    const { fixtures, live } = await loadLiveData(now);

    expect(live.map((m) => m.id).sort()).toEqual(["1", "2", "4"]); // league 999 filtered out
    const ft = live.find((m) => m.id === "1")!;
    expect(ft.status).toBe("FT");
    expect(ft.goalsHome).toBe(2);
    const inPlay = live.find((m) => m.id === "2")!;
    expect(inPlay.status).toBe("LIVE");
    expect(inPlay.minute).toBe(67);
    expect(inPlay.league).toBe("ll");

    expect(fixtures).toHaveLength(1);
    const f = fixtures[0];
    expect(f.home.name).toBe("Arsenal");
    // Premier League → Dixon-Coles ratings from Football-Data, Pinnacle odds preferred over API-Football Bet365
    expect(f.modelName).toBe("Dixon-Coles");
    expect(f.oddsSource).toBe("Pinnacle");
    expect(f.odds).toEqual({ home: 2.3, draw: 3.5, away: 3.2, over25: 1.8, btts: 1.65 });
    expect(f.rho).toBeLessThanOrEqual(0.1);
    expect(f.formHome).toBe("WWDLW");
    expect(f.xgHome).toBeGreaterThan(0.2);
    expect(f.confidence).not.toBe("Low");
  });
});
