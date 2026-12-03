"use client";
import { useState } from "react";
import { edgePts, pct } from "@/lib/format";
import { expectedValue } from "@/lib/model";
import { site } from "@/config/site";

export function ValueCalculator() {
  const [odds, setOdds] = useState("2.50");
  const [prob, setProb] = useState("44");
  const o = parseFloat(odds), p = parseFloat(prob) / 100;
  const valid = o > 1 && p > 0 && p < 1;
  const imp = valid ? 1 / o : 0;
  const e = valid ? p - imp : 0;
  const ev = valid ? expectedValue(p, o) * 10 : 0;

  return (
    <div className="panel calc">
      <h3>Value calculator</h3>
      <div className="row">
        <div><label htmlFor="calc-odds">Decimal odds</label>
          <input id="calc-odds" type="number" step="0.01" min="1.01" inputMode="decimal" value={odds} onChange={(ev) => setOdds(ev.target.value)} /></div>
        <div><label htmlFor="calc-prob">Your probability (%)</label>
          <input id="calc-prob" type="number" step="1" min="1" max="99" inputMode="numeric" value={prob} onChange={(ev) => setProb(ev.target.value)} /></div>
      </div>
      <div className="res">
        <span className="muted">Edge over the price</span>
        <b className="num" style={{ color: !valid ? "var(--mu)" : e >= site.valueEdge ? "var(--acc)" : e > 0 ? "var(--tx)" : "var(--mu)" }}>
          {valid ? edgePts(e) : "–"}
        </b>
        <div className="meter"><i style={{ background: "var(--dr)", width: `${Math.min(100, imp * 100)}%` }} /></div>
        <div className="meter"><i style={{ background: "var(--acc)", width: `${valid ? p * 100 : 0}%` }} /></div>
        <div className="legend" style={{ marginTop: 8 }}>
          <span style={{ ["--c" as string]: "var(--dr)" }}>Implied {valid ? pct(imp) : "–"}</span>
          <span style={{ ["--c" as string]: "var(--acc)" }}>Yours {valid ? pct(p) : "–"}</span>
        </div>
      </div>
      <p style={{ margin: 0 }}>
        {valid ? (
          <>Expected return on a £10 stake: <b className="num">{ev >= 0 ? "+" : "−"}£{Math.abs(ev).toFixed(2)}</b>.{" "}
            {e >= site.valueEdge ? "That clears our 5-point value threshold." : e > 0 ? "Slight edge, but below our 5-point threshold." : "No value at this price."}</>
        ) : "Enter odds above 1.00 and a probability between 1 and 99."}
      </p>
      <p className="muted" style={{ fontSize: 14, margin: 0 }}>Expected value is an average over many bets. Any single bet can lose.</p>
    </div>
  );
}
