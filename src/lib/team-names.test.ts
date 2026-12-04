import { describe, expect, it } from "vitest";
import { matchTeam } from "./team-names";

const PL = ["Arsenal", "Man City", "Man United", "Nott'm Forest", "Wolves", "Tottenham", "Brighton", "West Ham", "Newcastle", "Liverpool", "Chelsea", "Leeds", "Sunderland"];
const ES = ["Ath Madrid", "Ath Bilbao", "Sociedad", "Betis", "Real Madrid", "Barcelona", "Celta", "Vallecano", "Alaves", "Espanol", "Oviedo", "Sevilla"];
const IT = ["Milan", "Inter", "Roma", "Lazio", "Verona", "Napoli", "Juventus", "Bologna", "Como"];
const DE = ["Bayern Munich", "Dortmund", "Leverkusen", "Ein Frankfurt", "M'gladbach", "Hoffenheim", "Mainz", "FC Koln", "Hamburg", "St Pauli", "Union Berlin", "Stuttgart", "RB Leipzig"];

describe("matchTeam", () => {
  it.each([
    ["Manchester City", PL, "Man City"],
    ["Manchester United", PL, "Man United"],
    ["Nottingham Forest", PL, "Nott'm Forest"],
    ["Wolverhampton Wanderers", PL, "Wolves"],
    ["Tottenham Hotspur", PL, "Tottenham"],
    ["Brighton & Hove Albion", PL, "Brighton"],
    ["Arsenal", PL, "Arsenal"],
    ["Atletico Madrid", ES, "Ath Madrid"],
    ["Athletic Club", ES, "Ath Bilbao"],
    ["Real Sociedad", ES, "Sociedad"],
    ["Real Betis", ES, "Betis"],
    ["Real Madrid", ES, "Real Madrid"],
    ["Rayo Vallecano", ES, "Vallecano"],
    ["Deportivo Alavés", ES, "Alaves"],
    ["Espanyol", ES, "Espanol"],
    ["AC Milan", IT, "Milan"],
    ["Inter", IT, "Inter"],
    ["AS Roma", IT, "Roma"],
    ["Hellas Verona", IT, "Verona"],
    ["Bayern München", DE, "Bayern Munich"],
    ["Borussia Dortmund", DE, "Dortmund"],
    ["Bayer Leverkusen", DE, "Leverkusen"],
    ["Eintracht Frankfurt", DE, "Ein Frankfurt"],
    ["Borussia Mönchengladbach", DE, "M'gladbach"],
    ["1899 Hoffenheim", DE, "Hoffenheim"],
    ["FSV Mainz 05", DE, "Mainz"],
    ["1. FC Köln", DE, "FC Koln"],
    ["Hamburger SV", DE, "Hamburg"],
    ["FC St. Pauli", DE, "St Pauli"],
    ["1. FC Union Berlin", DE, "Union Berlin"],
    ["VfB Stuttgart", DE, "Stuttgart"],
  ])("%s → %s", (api, list, fd) => {
    expect(matchTeam(api, list as string[])).toBe(fd);
  });

  it("returns undefined for a team that isn't there", () => {
    expect(matchTeam("Enyimba", PL)).toBeUndefined();
  });
});
