import type { LiveMatch } from "@/lib/types";
import { fixtures } from "./fixtures";

/** SAMPLE DATA: yesterday's results and today's live games. */
const m = (x: Omit<LiveMatch, "id">): LiveMatch => ({ id: `${x.home}-${x.away}-${x.kickoff.slice(0, 10)}`, ...x });

export const liveMatches: LiveMatch[] = [
  m({ league: "pl", home: "new", away: "avl", kickoff: "2026-12-02T19:30:00Z", status: "FT", goalsHome: 2, goalsAway: 1, xgHome: 1.5, xgAway: 1.25, events: [{ minute: 18, side: "home" }, { minute: 52, side: "away" }, { minute: 77, side: "home" }] }),
  m({ league: "pl", home: "che", away: "tot", kickoff: "2026-12-02T20:15:00Z", status: "FT", goalsHome: 1, goalsAway: 1, xgHome: 1.6, xgAway: 1.2, events: [{ minute: 34, side: "away" }, { minute: 81, side: "home" }] }),
  m({ league: "ll", home: "vil", away: "sev", kickoff: "2026-12-02T20:00:00Z", status: "FT", goalsHome: 3, goalsAway: 0, xgHome: 1.8, xgAway: 0.9, events: [{ minute: 11, side: "home" }, { minute: 58, side: "home" }, { minute: 90, side: "home" }] }),
  m({ league: "sa", home: "juv", away: "mil", kickoff: "2026-12-02T19:45:00Z", status: "FT", goalsHome: 0, goalsAway: 0, xgHome: 1.3, xgAway: 1.1, events: [] }),
  m({ league: "bl", home: "bvb", away: "rbl", kickoff: "2026-12-02T19:30:00Z", status: "FT", goalsHome: 3, goalsAway: 1, xgHome: 1.9, xgAway: 1.3, events: [{ minute: 7, side: "home" }, { minute: 40, side: "away" }, { minute: 63, side: "home" }, { minute: 88, side: "home" }] }),
  m({ league: "np", home: "kan", away: "eny", kickoff: "2026-12-02T16:00:00Z", status: "FT", goalsHome: 1, goalsAway: 0, xgHome: 1.2, xgAway: 0.8, events: [{ minute: 71, side: "home" }] }),
  m({ league: "ll", home: "atm", away: "rso", kickoff: "2026-12-03T18:00:00Z", status: "LIVE", minute: 71, goalsHome: 1, goalsAway: 0, xgHome: 1.7, xgAway: 0.95, events: [{ minute: 29, side: "home" }] }),
  m({ league: "sa", home: "rom", away: "laz", kickoff: "2026-12-03T19:00:00Z", status: "LIVE", minute: 27, goalsHome: 2, goalsAway: 2, xgHome: 1.35, xgAway: 1.25, events: [{ minute: 6, side: "away" }, { minute: 14, side: "home" }, { minute: 21, side: "home" }, { minute: 25, side: "away" }] }),
  m({ league: "sa", home: "ata", away: "fio", kickoff: "2026-12-03T18:45:00Z", status: "HT", minute: 45, goalsHome: 0, goalsAway: 1, xgHome: 1.6, xgAway: 1.1, events: [{ minute: 22, side: "away" }] }),
  m({ league: "ll", home: "bet", away: "val", kickoff: "2026-12-03T20:00:00Z", status: "NS", goalsHome: 0, goalsAway: 0, xgHome: 1.5, xgAway: 1.05, events: [] }),
  ...fixtures.map((f) =>
    m({ league: f.league, home: f.home, away: f.away, kickoff: f.kickoff, status: "NS", goalsHome: 0, goalsAway: 0, xgHome: f.xgHome, xgAway: f.xgAway, events: [], fixtureId: f.id }),
  ),
];
