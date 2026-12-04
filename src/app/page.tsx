import Link from "next/link";
import { StadiumScene } from "@/components/StadiumScene";
import { Badge } from "@/components/Badge";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { MatchCard } from "@/components/MatchCard";
import { NewsCard } from "@/components/NewsCard";
import { LiveRail } from "@/components/live/LiveRail";
import { ProfitChart } from "@/components/charts";
import { getArticles, getBacktest, getLiveMatches, getPredictions, getSource, getTrackRecord, getValueBets, leagues, now } from "@/lib/data";
import { edgePts, pct, units, whenLabel } from "@/lib/format";

export const revalidate = 600;

export default async function Home() {
  const [preds, values, live, articles, record, source, nowIso, bt] = await Promise.all([
    getPredictions(), getValueBets(), getLiveMatches(), getArticles(), getTrackRecord(), getSource(), now(), getBacktest(),
  ]);
  const order = ["pl", "ll", "sa", "bl", "np"];
  const feat = [...preds].sort((a, b) => order.indexOf(a.fixture.league) - order.indexOf(b.fixture.league) || b.value.length - a.value.length)[0];
  const strongest = [...preds].sort((a, b) => b.pick.p - a.pick.p).slice(0, 5);
  const liveItems = live.filter((m) => m.status === "LIVE" || m.status === "HT" || m.status === "FT");

  return (
    <>
      <StadiumScene />
      <div className="wrap">
        {!feat ? (
          <div className="hero"><div className="panel feat" style={{ gridColumn: "1 / -1" }}>
            <h2>No fixtures in the next few days</h2>
            <p className="muted">There are no matches in our leagues right now, often because of an international break. New predictions appear as soon as fixtures are scheduled.</p>
            <p><Link className="btn" href="/live">See recent results</Link></p>
          </div></div>
        ) : (
        <div className="hero">
          <div className="panel feat">
            {(() => { const f = feat.fixture; return (<>
            <div className="feat-top"><span>Featured match, {leagues[f.league].name}</span><span className="live num">{whenLabel(f.kickoff)} UK time</span></div>
            <div className="bug">
              <div className="tm"><Badge team={f.home} size="lg" /><h3>{f.home.name}</h3></div>
              <div className="xg"><b className="num">{feat.topScores[0].home}–{feat.topScores[0].away}</b><span>Most likely score</span></div>
              <div className="tm r"><Badge team={f.away} size="lg" /><h3>{f.away.name}</h3></div>
            </div>
            <ProbabilityBar probs={feat.probs} home={f.home.name} away={f.away.name} size="big" />
            <div className="stats">
              <div><span>Expected goals</span><b className="num">{f.xgHome.toFixed(1)} – {f.xgAway.toFixed(1)}</b></div>
              <div><span>Over 2.5 goals</span><b className="num">{pct(feat.over25)}</b></div>
              <div><span>Both teams score</span><b className="num">{pct(feat.btts)}</b></div>
              <div><span>Confidence</span><b>{f.confidence}</b></div>
            </div>
            <div className="feat-foot">
              <span>Our pick: <b>{feat.pick.label}</b> {feat.value[0] && <span className="tag v">Value {edgePts(feat.value[0].edge ?? 0)}</span>}</span>
              <Link className="btn" href={`/match/${f.id}`}>Full analysis</Link>
            </div>
            </>); })()}
          </div>
          <div className="panel picks">
            <h2>Strongest picks</h2>
            {strongest.map((p) => (
              <Link key={p.fixture.id} className="pk" href={`/match/${p.fixture.id}`}>
                <Badge team={p.pick.key === "away" ? p.fixture.away : p.fixture.home} />
                <span><b>{p.pick.label}</b><small>{p.fixture.home.name} v {p.fixture.away.name}</small></span>
                <span className="pct num">{pct(p.pick.p)}</span>
              </Link>
            ))}
          </div>
        </div>
        )}
        {source === "sample" && <p className="sample">Sample fixtures, odds, scores and news shown. Add your API-Football key to switch to real data.</p>}
      </div>

      {liveItems.length > 0 && (
      <section className="band wrap" style={{ paddingBottom: 0 }}>
        <div className="band-head">
          <div><h2><span className="ldot" />Live now and latest results</h2><p>In-play win chances update with every goal.</p></div>
          <Link className="btn ghost" href="/live">All scores</Link>
        </div>
        <LiveRail initial={live} />
      </section>
      )}

      {values.length > 0 && (
      <section className="band wrap">
        <div className="band-head">
          <div><h2>Where the model beats the bookmaker</h2><p>Our probability is at least 5 points higher than the price implies, after the bookmaker&apos;s margin is removed.</p></div>
          <Link className="btn ghost" href="/value-bets">All value bets</Link>
        </div>
        <div className="rail">
          {values.map(({ prediction: p, market: v }) => (
            <Link key={p.fixture.id + v.key} className="vc panel" href={`/match/${p.fixture.id}`}>
              <div className="mc-top"><span>{p.fixture.home.name} v {p.fixture.away.name}</span><span className="tag v">{edgePts(v.edge ?? 0)}</span></div>
              <div className="mk">{v.label}</div>
              <div className="cmp">
                <span>Model</span><i style={{ background: "var(--acc)", width: `${v.p * 100}%` }} /><b className="num">{pct(v.p)}</b>
                <span>Bookie</span><i style={{ background: "var(--dr)", width: `${(v.implied ?? 0) * 100}%` }} /><b className="num">{pct(v.implied ?? 0)}</b>
              </div>
              <span className="muted num" style={{ fontSize: 14 }}>Best odds {(v.odds ?? 0).toFixed(2)}</span>
            </Link>
          ))}
        </div>
      </section>
      )}

      {preds.length > 0 && (
      <section className="band wrap" style={{ paddingTop: 0 }}>
        <div className="band-head">
          <div><h2>Upcoming predictions</h2><p>Every match, every probability. Tap a match for the full model breakdown.</p></div>
          <div className="legend"><span style={{ ["--c" as string]: "var(--hm)" }}>Home</span><span style={{ ["--c" as string]: "var(--dr)" }}>Draw</span><span style={{ ["--c" as string]: "var(--aw)" }}>Away</span></div>
        </div>
        <div className="grid-cards">{preds.slice(0, 6).map((p) => <MatchCard key={p.fixture.id} p={p} />)}</div>
        <p style={{ marginTop: 20 }}><Link className="btn ghost" href="/predictions">Filter by league and market</Link></p>
      </section>
      )}

      <section className="band wrap" style={{ paddingTop: 0 }}>
        <div className="band-head">
          <div><h2>Latest football news</h2><p>Previews, analysis and results, written from the numbers.</p></div>
          <Link className="btn ghost" href="/news">All news</Link>
        </div>
        <div className="news-grid">{articles.slice(0, 5).map((a, i) => <NewsCard key={a.slug} a={a} now={nowIso} lead={i === 0} summary={i === 0} />)}</div>
      </section>

      <section className="trust band">
        <div className="wrap">
          <div>
            <h2>We publish every result. Even the bad weeks.</h2>
            <div className="big-fig num">{pct(bt ? bt.hitRate : record.hitRate)}</div>
            {bt
              ? <p>Hit rate on the model&apos;s main pick across <span className="num">{bt.matches.toLocaleString("en-GB")}</span> backtested matches. Value bets: <span className="num">{bt.valueBets.bets}</span> bets, ROI <span className="num">{(bt.valueBets.roi * 100).toFixed(1)}%</span> at level £1 stakes.</p>
              : <p>Hit rate on our main pick over the last 12 weeks, from <span className="num">{record.picks}</span> settled predictions (sample). Profit is measured at level £1 stakes.</p>}
            <Link className="btn" href="/accuracy">See the full record</Link>
          </div>
          <div className="panel" style={{ padding: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <b>{bt ? "Value bets, cumulative profit" : "Profit, level stakes"}</b>
              <span className="muted num">{bt ? `${units(bt.valueBets.profit)}, ROI ${(bt.valueBets.roi * 100).toFixed(1)}%` : `${units(record.profit)}, ROI ${(record.roi * 100).toFixed(1)}%`}</span>
            </div>
            <ProfitChart
              points={bt ? bt.monthly.map((m) => ({ week: new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }), value: m.cumulative })) : record.cumulative}
              label="Cumulative profit" />
          </div>
        </div>
      </section>
    </>
  );
}
