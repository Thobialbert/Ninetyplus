import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/Badge";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { ScoreHeatmap } from "@/components/ScoreHeatmap";
import { FormStrip } from "@/components/FormStrip";
import { getPrediction, getPredictions, leagues } from "@/lib/data";
import { MODEL_VERSION } from "@/lib/model";
import { edgePts, odds2, pct, whenLabel } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getPredictions()).map((p) => ({ id: p.fixture.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPrediction((await params).id);
  if (!p) return {};
  const h = p.fixture.home.name, a = p.fixture.away.name;
  return {
    title: `${h} v ${a} prediction`,
    description: `${h} ${pct(p.probs[0])}, draw ${pct(p.probs[1])}, ${a} ${pct(p.probs[2])}. Model odds, value and most likely scores.`,
  };
}

export default async function MatchPage({ params }: Props) {
  const p = await getPrediction((await params).id);
  if (!p) notFound();
  const f = p.fixture;
  const h = f.home.name, a = f.away.name;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${h} v ${a}`,
    startDate: f.kickoff,
    homeTeam: { "@type": "SportsTeam", name: h },
    awayTeam: { "@type": "SportsTeam", name: a },
    sport: "Football",
  };

  return (
    <div className="wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mh">
        <Link className="back" href="/predictions">← All predictions</Link>
        <div className="feat-top" style={{ marginTop: 6 }}><span>{leagues[f.league].name}</span><span className="num">{whenLabel(f.kickoff)} UK time</span></div>
        <div className="bug">
          <div className="tm"><Badge team={f.home} size="lg" /><h1>{h}</h1></div>
          <div className="xg"><b className="num">{f.xgHome.toFixed(1)}–{f.xgAway.toFixed(1)}</b><span>Expected goals</span></div>
          <div className="tm r"><Badge team={f.away} size="lg" /><h1>{a}</h1></div>
        </div>
        <ProbabilityBar probs={p.probs} home={h} away={a} size="big" />
      </div>

      <div className="mgrid">
        <div className="stack-col">
          <div className="panel scroll">
            <h3>Model vs bookmaker</h3>
            {f.oddsSource && <p className="muted" style={{ margin: "-8px 0 10px", fontSize: 14 }}>Odds: {f.oddsSource}. Implied chances have the bookmaker&apos;s margin removed.</p>}
            <table>
              <thead><tr><th>Selection</th><th className="r">Model</th><th className="r">Odds</th><th className="r">Implied</th><th className="r">Edge</th></tr></thead>
              <tbody>
                {p.markets.map((m) => (
                  <tr key={m.key} className={m.isValue ? "val" : ""}>
                    <td>{m.label}{m.isValue && <> <span className="tag v">Value</span></>}</td>
                    <td className="r num">{pct(m.p)}</td>
                    <td className="r num">{m.odds === null ? "–" : odds2(m.odds)}</td>
                    <td className="r num">{m.implied === null ? "–" : pct(m.implied)}</td>
                    <td className={`r num ${m.isValue ? "pos" : "neg"}`}>{m.edge === null ? "–" : edgePts(m.edge)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {p.markets.every((m) => m.odds === null) && <p className="muted" style={{ fontSize: 14, margin: "12px 0 0" }}>Bookmaker prices aren&apos;t available for this game yet.</p>}
          </div>
          <div className="panel">
            <h3>Why the model sees it this way</h3>
            <p className="why">{f.reasoning}</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <span className="tag c">Confidence: {f.confidence}</span><span className="tag c">Model: {f.modelName ?? MODEL_VERSION}</span>
            </div>
          </div>
        </div>
        <div className="stack-col">
          <div className="panel">
            <h3>Scoreline chances</h3>
            <p className="muted" style={{ margin: "-8px 0 12px", fontSize: 14 }}>{h} goals down, {a} goals across</p>
            <ScoreHeatmap p={p} />
            <p style={{ margin: "14px 0 0", fontSize: 14 }}>
              Top scores:{" "}
              {p.topScores.slice(0, 3).map((s, i) => (
                <span key={i}>{i > 0 && ", "}<b className="num">{s.home}–{s.away}</b> <span className="muted num">{(s.p * 100).toFixed(1)}%</span></span>
              ))}
            </p>
          </div>
          <div className="panel">
            <h3>Recent form</h3>
            <p className="muted" style={{ margin: "-8px 0 6px", fontSize: 14 }}>Last five, most recent on the right</p>
            <div className="frow"><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Badge team={f.home} />{h}</span>{f.formHome ? <FormStrip form={f.formHome} /> : <span className="muted">No games yet</span>}</div>
            <div className="frow"><span style={{ display: "flex", gap: 10, alignItems: "center" }}><Badge team={f.away} />{a}</span>{f.formAway ? <FormStrip form={f.formAway} /> : <span className="muted">No games yet</span>}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
