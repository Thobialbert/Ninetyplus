import Link from "next/link";
import { StadiumScene } from "@/components/StadiumScene";
import { Badge } from "@/components/Badge";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { MatchCard } from "@/components/MatchCard";
import { NewsCard } from "@/components/NewsCard";
import { LiveRail } from "@/components/live/LiveRail";
import { ProfitChart } from "@/components/charts";
import { getArticles, getLiveMatches, getPredictions, getTrackRecord, getValueBets, leagues, teams } from "@/lib/data";
import { edgePts, pct, units, whenLabel } from "@/lib/format";

export default async function Home() {
  const [preds, values, live, articles, record] = await Promise.all([
    getPredictions(), getValueBets(), getLiveMatches(), getArticles(), getTrackRecord(),
  ]);
  const feat = preds.find((p) => p.fixture.id === "ars-liv") ?? preds[0];
  const f = feat.fixture;
  const strongest = [...preds].sort((a, b) => b.pick.p - a.pick.p).slice(0, 5);
  const nm = (id: string) => teams[id].name;

  return (
    <>
      <StadiumScene />
      <div className="wrap">
        <div className="hero">
          <div className="panel feat">
            <div className="feat-top"><span>Featured match, {leagues[f.league].name}</span><span className="live num">{whenLabel(f.kickoff)} UK time</span></div>
            <div className="bug">
              <div className="tm"><Badge team={f.home} size="lg" /><h3>{nm(f.home)}</h3></div>
              <div className="xg"><b className="num">{feat.topScores[0].home}–{feat.topScores[0].away}</b><span>Most likely score</span></div>
              <div className="tm r"><Badge team={f.away} size="lg" /><h3>{nm(f.away)}</h3></div>
            </div>
            <ProbabilityBar probs={feat.probs} home={nm(f.home)} away={nm(f.away)} size="big" />
            <div className="stats">
              <div><span>Expected goals</span><b className="num">{f.xgHome.toFixed(1)} – {f.xgAway.toFixed(1)}</b></div>
              <div><span>Over 2.5 goals</span><b className="num">{pct(feat.over25)}</b></div>
              <div><span>Both teams score</span><b className="num">{pct(feat.btts)}</b></div>
              <div><span>Confidence</span><b>{f.confidence}</b></div>
            </div>
            <div className="feat-foot">
              <span>Our pick: <b>{feat.pick.label}</b> {feat.value[0] && <span className="tag v">Value {edgePts(feat.value[0].edge)}</span>}</span>
              <Link className="btn" href={`/match/${f.id}`}>Full analysis</Link>
            </div>
          </div>
          <div className="panel picks">
            <h2>Strongest picks</h2>
            {strongest.map((p) => (
              <Link key={p.fixture.id} className="pk" href={`/match/${p.fixture.id}`}>
                <Badge team={p.pick.key === "away" ? p.fixture.away : p.fixture.home} />
                <span><b>{p.pick.label}</b><small>{nm(p.fixture.home)} v {nm(p.fixture.away)}</small></span>
                <span className="pct num">{pct(p.pick.p)}</span>
              </Link>
            ))}
          </div>
        </div>
        <p className="sample">Sample fixtures, odds, scores, news and results shown for design preview. Live data connects in Phase 2.</p>
      </div>

      <section className="band wrap" style={{ paddingBottom: 0 }}>
        <div className="band-head">
          <div><h2><span className="ldot" />Live now and latest results</h2><p>In-play win chances update with every goal.</p></div>
          <Link className="btn ghost" href="/live">All scores</Link>
        </div>
        <LiveRail initial={live} />
      </section>

      <section className="band wrap">
        <div className="band-head">
          <div><h2>Where the model beats the bookmaker</h2><p>Our probability is at least 5 points higher than the price implies, after the bookmaker&apos;s margin is removed.</p></div>
          <Link className="btn ghost" href="/value-bets">All value bets</Link>
        </div>
        <div className="rail">
          {values.map(({ prediction: p, market: v }) => (
            <Link key={p.fixture.id + v.key} className="vc panel" href={`/match/${p.fixture.id}`}>
              <div className="mc-top"><span>{nm(p.fixture.home)} v {nm(p.fixture.away)}</span><span className="tag v">{edgePts(v.edge)}</span></div>
              <div className="mk">{v.label}</div>
              <div className="cmp">
                <span>Model</span><i style={{ background: "var(--acc)", width: `${v.p * 100}%` }} /><b className="num">{pct(v.p)}</b>
                <span>Bookie</span><i style={{ background: "var(--dr)", width: `${v.implied * 100}%` }} /><b className="num">{pct(v.implied)}</b>
              </div>
              <span className="muted num" style={{ fontSize: 14 }}>Best odds {v.odds.toFixed(2)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="band wrap" style={{ paddingTop: 0 }}>
        <div className="band-head">
          <div><h2>This weekend&apos;s predictions</h2><p>Every match, every probability. Tap a match for the full model breakdown.</p></div>
          <div className="legend"><span style={{ ["--c" as string]: "var(--hm)" }}>Home</span><span style={{ ["--c" as string]: "var(--dr)" }}>Draw</span><span style={{ ["--c" as string]: "var(--aw)" }}>Away</span></div>
        </div>
        <div className="grid-cards">{preds.slice(0, 6).map((p) => <MatchCard key={p.fixture.id} p={p} />)}</div>
        <p style={{ marginTop: 20 }}><Link className="btn ghost" href="/predictions">Filter by league and market</Link></p>
      </section>

      <section className="band wrap" style={{ paddingTop: 0 }}>
        <div className="band-head">
          <div><h2>Latest football news</h2><p>Previews, analysis and results, written from the numbers.</p></div>
          <Link className="btn ghost" href="/news">All news</Link>
        </div>
        <div className="news-grid">{articles.slice(0, 5).map((a, i) => <NewsCard key={a.slug} a={a} lead={i === 0} summary={i === 0} />)}</div>
      </section>

      <section className="trust band">
        <div className="wrap">
          <div>
            <h2>We publish every result. Even the bad weeks.</h2>
            <div className="big-fig num">{pct(record.hitRate)}</div>
            <p>Hit rate on our main pick over the last 12 weeks, from <span className="num">{record.picks}</span> settled predictions. Profit is measured at level £1 stakes.</p>
            <Link className="btn" href="/accuracy">See the full record</Link>
          </div>
          <div className="panel" style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <b>Profit, level stakes</b><span className="muted num">{units(record.profit)}, ROI {(record.roi * 100).toFixed(1)}%</span>
            </div>
            <ProfitChart points={record.cumulative} label="Cumulative profit over 12 weeks" />
          </div>
        </div>
      </section>
    </>
  );
}
