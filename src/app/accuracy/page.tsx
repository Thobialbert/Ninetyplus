import type { Metadata } from "next";
import { CalibrationChart, ProfitChart } from "@/components/charts";
import { getBacktest, getTrackRecord } from "@/lib/data";
import { pct, units } from "@/lib/format";
import type { BacktestResult } from "@/lib/backtest";

export const metadata: Metadata = { title: "Track record", description: "How the NinetyPlus model performs: hit rate, value bet profit, closing line value and calibration." };

const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
const signedPct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function Real({ b }: { b: BacktestResult }) {
  const v = b.valueBets;
  const kpis: [string, string, string][] = [
    ["Matches tested", b.matches.toLocaleString("en-GB"), `${day(b.from)} to ${day(b.to)}`],
    ["Main-pick hit rate", pct(b.hitRate), "Most likely result came true"],
    ["Value bet ROI", signedPct(v.roi), `${v.bets} bets at Bet365 prices, ${units(v.profit)}`],
    ["Closing line value", signedPct(v.clv), "Our price vs Pinnacle's closing price"],
  ];
  const diff = b.logLoss.model - b.logLoss.market;
  return (
    <>
      <div className="ph">
        <h1>Model track record</h1>
        <p>
          A backtest of our {b.model} model on {b.matches.toLocaleString("en-GB")} Premier League, La Liga, Serie A and Bundesliga matches.
          Every prediction used only results from before that match. Odds and results from Football-Data.co.uk.
        </p>
      </div>
      <div className="kpis">
        {kpis.map(([l, val, sub]) => (
          <div key={l} className="panel"><span>{l}</span><b className="num">{val}</b><span style={{ fontSize: 13 }}>{sub}</span></div>
        ))}
      </div>
      <div className="acc-grid">
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Value bets: cumulative profit</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>£1 level stakes on every value bet, by month</p>
          <ProfitChart points={b.monthly.map((m) => ({ week: monthLabel(m.month), value: m.cumulative }))} label="Cumulative value bet profit by month" />
        </div>
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Is the model honest?</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>When we say 55%, it should happen about 55% of the time. Dots near the line mean well calibrated.</p>
          <CalibrationChart data={b.calibration} />
        </div>
      </div>
      <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
        <h3 style={{ fontSize: 19, marginBottom: 6 }}>Model vs the sharpest bookmaker</h3>
        <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>
          Log loss measures how good the probabilities are (lower is better). Pinnacle&apos;s closing odds are the toughest benchmark in football betting.
        </p>
        <div className="cmp" style={{ fontSize: 15 }}>
          <span>Our model</span><i style={{ background: "var(--acc)", height: 12, width: `${(b.logLoss.model / 1.2) * 100}%` }} /><b className="num">{b.logLoss.model.toFixed(3)}</b>
          <span>Pinnacle close</span><i style={{ background: "var(--dr)", height: 12, width: `${(b.logLoss.market / 1.2) * 100}%` }} /><b className="num">{b.logLoss.market.toFixed(3)}</b>
        </div>
        <p style={{ margin: "14px 0 0" }}>
          {diff <= 0
            ? "The model's probabilities were at least as accurate as Pinnacle's closing prices over this period."
            : diff < 0.02
              ? "The model is close to the closing line but not quite as accurate. That's normal: the closing price already includes team news and late market moves."
              : "The closing line is clearly more accurate than the model. Treat value tags with extra caution."}
        </p>
      </div>
      <div className="panel scroll" style={{ padding: "6px 16px", marginBottom: 16 }}>
        <table>
          <thead><tr><th>League</th><th className="r">Matches</th><th className="r">Hit rate</th><th className="r">Value bets</th><th className="r">Won</th><th className="r">Profit</th><th className="r">ROI</th><th className="r">CLV</th></tr></thead>
          <tbody>
            {b.byLeague.map((l) => (
              <tr key={l.league}>
                <td>{l.league}</td><td className="r num">{l.matches}</td><td className="r num">{pct(l.hitRate)}</td>
                <td className="r num">{l.valueBets}</td><td className="r num">{l.won}</td>
                <td className={`r num ${l.profit >= 0 ? "pos" : ""}`}>{units(l.profit)}</td>
                <td className="r num">{signedPct(l.roi)}</td><td className="r num">{signedPct(l.clv)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="sample" style={{ marginBottom: 56 }}>
        Backtested results, not live bets. Past performance doesn&apos;t guarantee future results, and any single bet can lose. Updated {day(b.generatedAt)}.
      </p>
    </>
  );
}

async function Sample() {
  const r = await getTrackRecord();
  const kpis: [string, string][] = [
    ["Hit rate", pct(r.hitRate)], ["Profit", units(r.profit)], ["ROI", `${(r.roi * 100).toFixed(1)}%`], ["Settled picks", String(r.picks)],
  ];
  return (
    <>
      <div className="ph">
        <h1>Our track record</h1>
        <p>Sample record shown. Run <code>npm run backtest</code> to replace it with the model&apos;s real results on past seasons.</p>
      </div>
      <div className="kpis">{kpis.map(([l, v]) => <div key={l} className="panel"><span>{l}</span><b className="num">{v}</b></div>)}</div>
      <div className="acc-grid">
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Profit by week</h3>
          <ProfitChart points={r.cumulative} label="Cumulative profit chart" />
        </div>
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Is the model honest?</h3>
          <CalibrationChart data={r.calibration} />
        </div>
      </div>
      <div style={{ height: 40 }} />
    </>
  );
}

export default async function AccuracyPage() {
  const b = await getBacktest();
  return <div className="wrap">{b ? <Real b={b} /> : <Sample />}</div>;
}
