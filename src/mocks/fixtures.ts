import type { Fixture } from "@/lib/types";
import { teams as T } from "./teams";

/** SAMPLE DATA for the design phase. Replaced by API-Football + Supabase in Phase 2. */
export const MOCK_NOW = "2026-12-03T19:30:00Z";

export const fixtures: Fixture[] = [
  { id: "ars-liv", league: "pl", home: T.ars, away: T.liv, kickoff: "2026-12-05T17:30:00Z", xgHome: 1.62, xgAway: 1.38,
    odds: { home: 2.62, draw: 3.6, away: 2.8, over25: 1.62, btts: 1.66 }, confidence: "High", formHome: "WWDWW", formAway: "WDWLW",
    reasoning: "Arsenal have the league's best home defence this season, conceding 0.7 expected goals per game at the Emirates. Liverpool create plenty away from home, so goals at both ends are likely. The bookmakers price Arsenal slightly too long." },
  { id: "mci-che", league: "pl", home: T.mci, away: T.che, kickoff: "2026-12-05T15:00:00Z", xgHome: 1.95, xgAway: 1.05,
    odds: { home: 1.9, draw: 4.0, away: 4.6, over25: 1.6, btts: 1.8 }, confidence: "High", formHome: "WWLWW", formAway: "DWWLD",
    reasoning: "City dominate possession at home and generate close to two expected goals per match. Chelsea have drawn three of their last five away games and rarely lose heavily, which keeps the draw alive." },
  { id: "tot-new", league: "pl", home: T.tot, away: T.new, kickoff: "2026-12-06T14:00:00Z", xgHome: 1.45, xgAway: 1.4,
    odds: { home: 2.55, draw: 3.6, away: 2.75, over25: 1.66, btts: 1.62 }, confidence: "Medium", formHome: "LWDWL", formAway: "WWDLW",
    reasoning: "Two attacking sides with leaky defences. The model sees this as close to a coin flip between the teams, with both scoring in most simulations." },
  { id: "avl-mun", league: "pl", home: T.avl, away: T.mun, kickoff: "2026-12-06T16:30:00Z", xgHome: 1.55, xgAway: 1.2,
    odds: { home: 2.1, draw: 3.5, away: 3.5, over25: 1.8, btts: 1.72 }, confidence: "Medium", formHome: "WDWWL", formAway: "LDWLW",
    reasoning: "Villa's home form is strong and United have been inconsistent on the road. The model makes Villa favourites but the market already agrees." },
  { id: "rma-sev", league: "ll", home: T.rma, away: T.sev, kickoff: "2026-12-05T20:00:00Z", xgHome: 2.3, xgAway: 0.85,
    odds: { home: 1.36, draw: 5.25, away: 8.5, over25: 1.55, btts: 2.15 }, confidence: "High", formHome: "WWWDW", formAway: "LLDWL",
    reasoning: "Madrid's attack ranks first in La Liga for expected goals. Sevilla have struggled to keep clean sheets away from home all season." },
  { id: "bar-vil", league: "ll", home: T.bar, away: T.vil, kickoff: "2026-12-06T20:00:00Z", xgHome: 2.2, xgAway: 1.2,
    odds: { home: 1.55, draw: 4.5, away: 5.5, over25: 1.4, btts: 1.62 }, confidence: "High", formHome: "WWWWD", formAway: "WDLWW",
    reasoning: "Barcelona play a high line and score freely. Villarreal counter well, so the model expects goals at both ends." },
  { id: "int-nap", league: "sa", home: T.int, away: T.nap, kickoff: "2026-12-06T19:45:00Z", xgHome: 1.4, xgAway: 1.1,
    odds: { home: 2.15, draw: 3.3, away: 4.1, over25: 2.0, btts: 1.9 }, confidence: "Medium", formHome: "WDWWW", formAway: "WWDDW",
    reasoning: "A tight top-of-the-table game between two of Serie A's best defences. Low scorelines dominate the model's top results." },
  { id: "bay-b04", league: "bl", home: T.bay, away: T.b04, kickoff: "2026-12-05T17:30:00Z", xgHome: 2.1, xgAway: 1.35,
    odds: { home: 1.6, draw: 4.2, away: 5.6, over25: 1.4, btts: 1.55 }, confidence: "High", formHome: "WWWWW", formAway: "WDWWL",
    reasoning: "Bayern average over 2.5 goals per home game. Leverkusen are one of the few sides that regularly score in Munich." },
  { id: "eny-ran", league: "np", home: T.eny, away: T.ran, kickoff: "2026-12-06T16:00:00Z", xgHome: 1.35, xgAway: 0.65,
    odds: { home: 1.75, draw: 3.3, away: 5.0, over25: 2.6, btts: 2.4 }, confidence: "Low", formHome: "WDWWD", formAway: "LDLDW",
    reasoning: "Home advantage is very strong in the NPFL and away sides score rarely. Less match data is available here, so confidence is lower." },
  { id: "riv-kan", league: "np", home: T.riv, away: T.kan, kickoff: "2026-12-06T16:00:00Z", xgHome: 1.25, xgAway: 0.8,
    odds: { home: 1.95, draw: 3.1, away: 4.2, over25: 2.5, btts: 2.2 }, confidence: "Low", formHome: "DWWLW", formAway: "LDDLW",
    reasoning: "Rivers United are solid at home. Kano Pillars have drawn three of their last five, and the model gives the draw a real chance." },
];
