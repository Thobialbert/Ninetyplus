import type { Metadata } from "next";
import { CalibrationChart, ProfitChart } from "@/components/charts";
import { getTrackRecord } from "@/lib/data";
import { pct, units } from "@/lib/format";

export const metadata: Metadata = { title: "Track record", description: "Every NinetyPlus prediction, settled and published: hit rate, profit and calibration." };

export default async function AccuracyPage() {
  const r = await getTrackRecord();
  const kpis: [string, string][] = [
    ["Hit rate", pct(r.hitRate)], ["Profit", units(r.profit)], ["ROI", `${(r.roi * 100).toFixed(1)}%`], ["Settled picks", String(r.picks)],
  ];
  return (
    <div className="wrap">
      <div className="ph">
        <h1>Our track record</h1>
        <p>Every main pick is logged before kick-off and settled after the final whistle. Nothing is deleted. Sample record shown until live tracking starts.</p>
      </div>
      <div className="kpis">{kpis.map(([l, v]) => <div key={l} className="panel"><span>{l}</span><b className="num">{v}</b></div>)}</div>
      <div className="acc-grid">
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Profit by week</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>Cumulative units at £1 level stakes on every main pick</p>
          <ProfitChart points={r.cumulative} label="Cumulative profit chart" />
        </div>
        <div className="panel">
          <h3 style={{ fontSize: 19 }}>Is the model honest?</h3>
          <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>When we say 55%, it should happen about 55% of the time. Dots near the line mean well calibrated.</p>
          <CalibrationChart data={r.calibration} />
        </div>
      </div>
      <div className="panel scroll" style={{ padding: "6px 16px", marginBottom: 56 }}>
        <table>
          <thead><tr><th>League</th><th className="r">Picks</th><th className="r">Won</th><th className="r">Hit rate</th><th className="r">Profit</th><th className="r">ROI</th></tr></thead>
          <tbody>
            {r.byLeague.map((l) => (
              <tr key={l.league}>
                <td>{l.league}</td><td className="r num">{l.picks}</td><td className="r num">{l.won}</td>
                <td className="r num">{pct(l.won / l.picks)}</td>
                <td className={`r num ${l.profit >= 0 ? "pos" : ""}`}>{units(l.profit)}</td>
                <td className="r num">{((l.profit / l.picks) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
