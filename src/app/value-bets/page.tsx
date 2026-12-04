import type { Metadata } from "next";
import Link from "next/link";
import { getValueBets, leagues } from "@/lib/data";
import { edgePts, odds2, pct, whenLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Value bets", description: "Selections where our model's probability beats the bookmaker's implied probability." };

export const revalidate = 600;

export default async function ValueBetsPage() {
  const values = await getValueBets();
  return (
    <div className="wrap">
      <div className="ph">
        <h1>Value bets</h1>
        <p>Selections where our model&apos;s probability is at least 5 points above the bookmaker&apos;s implied probability, and the outcome has at least a 25% chance. Sorted by edge.</p>
      </div>
      <div className="panel scroll" style={{ padding: "6px 16px" }}>
        <table className="vt">
          <thead><tr><th>Match</th><th>Selection</th><th className="r">Model</th><th className="r">Odds</th><th className="r">Implied</th><th className="r">Edge</th></tr></thead>
          <tbody>
            {values.map(({ prediction: p, market: v }) => (
              <tr key={p.fixture.id + v.key}>
                <td><Link href={`/match/${p.fixture.id}`}>{p.fixture.home.name} v {p.fixture.away.name}<small>{leagues[p.fixture.league].name}, {whenLabel(p.fixture.kickoff)}</small></Link></td>
                <td>{v.label}</td>
                <td className="r num">{pct(v.p)}</td>
                <td className="r num">{odds2(v.odds ?? 0)}</td>
                <td className="r num">{pct(v.implied ?? 0)}</td>
                <td className="r num pos">{edgePts(v.edge ?? 0)}</td>
              </tr>
            ))}
            {values.length === 0 && <tr><td colSpan={6} className="muted" style={{ textAlign: "center", padding: 28 }}>No value bets right now. We only flag a selection when the model clearly disagrees with the price.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="how">
        <div className="panel"><b>1</b>Convert the odds into a probability: 1 ÷ decimal odds.</div>
        <div className="panel"><b>2</b>Remove the bookmaker&apos;s margin so the three outcomes add up to 100%.</div>
        <div className="panel"><b>3</b>Compare with our model. A gap of 5 points or more gets flagged as value.</div>
      </div>
    </div>
  );
}
