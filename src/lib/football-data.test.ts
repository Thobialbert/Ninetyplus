import { describe, expect, it } from "vitest";
import { fixturesFromCsv, matchesFromCsv, parseFdDate, seasonCode } from "./football-data";

const CSV = `﻿Div,Date,Time,HomeTeam,AwayTeam,FTHG,FTAG,FTR,B365H,B365D,B365A,PSH,PSD,PSA,AvgH,AvgD,AvgA,B365>2.5,B365<2.5,P>2.5,P<2.5,Avg>2.5,PSCH,PSCD,PSCA\r
E0,16/08/2026,12:30,Arsenal,Wolves,2,0,H,1.30,5.50,10.00,1.32,5.60,10.50,1.31,5.40,9.80,1.55,2.40,1.57,2.45,1.54,1.29,5.90,11.00\r
E0,17/08/2026,16:30,Man City,Chelsea,1,1,D,1.80,3.80,4.20,1.83,3.90,4.40,1.81,3.80,4.20,1.60,2.30,1.62,2.35,1.60,,,\r
E0,23/08/26,,Liverpool,Brighton,,,,1.5,4.5,6,,,,,,,,,,,,,,\r
`;

describe("football-data CSV", () => {
  it("season codes", () => {
    expect(seasonCode(2026)).toBe("2627");
    expect(seasonCode(2099)).toBe("9900");
  });
  it("parses dates in both formats", () => {
    expect(parseFdDate("16/08/2026", "12:30")?.toISOString()).toBe("2026-08-16T12:30:00.000Z");
    expect(parseFdDate("23/08/26")?.toISOString()).toBe("2026-08-23T15:00:00.000Z");
    expect(parseFdDate("nonsense")).toBeUndefined();
  });
  it("reads finished matches with odds and skips unplayed ones", () => {
    const ms = matchesFromCsv(CSV);
    expect(ms).toHaveLength(2);
    expect(ms[0]).toMatchObject({ home: "Arsenal", away: "Wolves", homeGoals: 2, awayGoals: 0 });
    expect(ms[0].odds.pin).toEqual([1.32, 5.6, 10.5]);
    expect(ms[0].odds.pinClose).toEqual([1.29, 5.9, 11]);
    expect(ms[0].odds.pinOver25).toBe(1.57);
    expect(ms[1].odds.pinClose).toBeUndefined();
  });
  it("reads upcoming fixtures", () => {
    const fx = fixturesFromCsv(CSV);
    expect(fx).toHaveLength(3);
    expect(fx[2].odds.b365).toEqual([1.5, 4.5, 6]);
    expect(fx[2].odds.pin).toBeUndefined();
  });
});
