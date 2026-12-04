/**
 * Backtests the Dixon-Coles model on real results and odds from Football-Data.co.uk.
 *   npm run backtest
 * Downloads ~20 free CSV files (no API-Football requests), tests three time-decay
 * settings, keeps the best, and writes src/data/backtest.json for the Accuracy page.
 * Takes about a minute.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { FD_DIVISIONS, loadSeason, type FdMatch } from "../src/lib/football-data";
import { runBacktest, type BacktestResult } from "../src/lib/backtest";
import { seasonFor } from "../src/config/leagues";

const NAMES: Record<string, string> = { E0: "Premier League", SP1: "La Liga", I1: "Serie A", D1: "Bundesliga" };
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

async function main() {
  const current = seasonFor("pl", new Date());
  const seasons = [current - 4, current - 3, current - 2, current - 1, current];
  const testFrom = new Date(Date.UTC(current - 2, 6, 1)); // test on the last two full seasons + this one

  console.log(`\nDownloading results and odds for seasons ${seasons[0]}/${(seasons[0] + 1) % 100} to ${current}/${(current + 1) % 100}…`);
  const data: Record<string, FdMatch[]> = {};
  for (const div of Object.values(FD_DIVISIONS)) {
    const parts = await Promise.all(seasons.map((s) => loadSeason(div!, s).catch((e) => { console.warn(`  ${div} ${s}: ${e}`); return []; })));
    data[NAMES[div!]] = parts.flat();
    console.log(`  ${NAMES[div!]}: ${data[NAMES[div!]].length} matches`);
  }
  if (Object.values(data).every((d) => d.length === 0)) {
    console.error("\n✗ No data downloaded. Check your internet connection and try again.\n");
    process.exitCode = 1;
    return;
  }

  let best: BacktestResult | undefined;
  for (const xi of [0.001, 0.0019, 0.003]) {
    process.stdout.write(`\nTesting time decay ${xi}… `);
    const res = runBacktest(data, testFrom, { xi });
    console.log(`log loss ${res.logLoss.model.toFixed(4)} (market ${res.logLoss.market.toFixed(4)})`);
    if (!best || res.logLoss.model < best.logLoss.model) best = res;
  }
  const r = best!;
  writeFileSync(path.join(process.cwd(), "src/data/backtest.json"), JSON.stringify(r, null, 2) + "\n");

  const v = r.valueBets;
  console.log(`
✓ Backtest saved to src/data/backtest.json (time decay ${r.xi})

  Matches tested:     ${r.matches}  (${r.from.slice(0, 10)} to ${r.to.slice(0, 10)})
  Main-pick hit rate: ${pct(r.hitRate)}
  Log loss:           model ${r.logLoss.model.toFixed(4)} vs Pinnacle closing ${r.logLoss.market.toFixed(4)}  (lower is better)
  Value bets:         ${v.bets} bets, ${v.won} won, profit ${v.profit >= 0 ? "+" : ""}${v.profit.toFixed(1)} units, ROI ${pct(v.roi)}
  Closing line value: ${pct(v.clv)}  (positive = we beat the closing price on average)
`);
  const pinLL = r.blend.curve.find((c) => c.weight === 0)?.logLoss ?? 0;
  console.log(`  Blend:              best mix is ${Math.round(r.blend.weight * 100)}% model + ${Math.round((1 - r.blend.weight) * 100)}% Pinnacle (log loss ${r.blend.logLoss.toFixed(4)} vs ${pinLL.toFixed(4)} for Pinnacle alone)`);
  console.log("\n  Strategy                 Bets    Won     Profit      ROI     CLV");
  for (const st of r.strategies) {
    console.log(`  ${st.name.padEnd(22)} ${String(st.bets).padStart(6)} ${String(st.won).padStart(6)} ${((st.profit >= 0 ? "+" : "") + st.profit.toFixed(1)).padStart(10)} ${pct(st.roi).padStart(8)} ${pct(st.clv).padStart(7)}`);
  }
  console.log("");
  for (const l of r.byLeague) {
    console.log(`  ${l.league.padEnd(15)} ${String(l.matches).padStart(5)} matches   value bets ${String(l.valueBets).padStart(4)}   ROI ${pct(l.roi).padStart(7)}   CLV ${pct(l.clv)}`);
  }
  console.log("\nCommit src/data/backtest.json and push to show these results on your Accuracy page.\n");
}

main();
