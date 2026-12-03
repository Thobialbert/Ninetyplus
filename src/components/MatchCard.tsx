import Link from "next/link";
import type { Prediction } from "@/lib/types";
import { Badge } from "./Badge";
import { ProbabilityBar } from "./ProbabilityBar";
import { edgePts, pct, whenLabel } from "@/lib/format";
import { leagues, teams } from "@/mocks/teams";

export type CardMode = "1x2" | "goals" | "btts";

function Split({ a, b, labels }: { a: number; b: number; labels: [string, string] }) {
  return (
    <div className="cmp">
      <span>{labels[0]}</span><i style={{ background: "var(--acc)", width: `${a * 100}%` }} /><b className="num">{pct(a)}</b>
      <span>{labels[1]}</span><i style={{ background: "var(--dr)", width: `${b * 100}%` }} /><b className="num">{pct(b)}</b>
    </div>
  );
}

export function MatchCard({ p, mode = "1x2" }: { p: Prediction; mode?: CardMode }) {
  const f = p.fixture;
  const home = teams[f.home].name, away = teams[f.away].name;
  return (
    <Link className="mc panel" href={`/match/${f.id}`}>
      <div className="mc-top"><span>{leagues[f.league].name}</span><span className="num">{whenLabel(f.kickoff)}</span></div>
      <div className="tr"><Badge team={f.home} />{home}<span className="num">{f.xgHome.toFixed(2)} xG</span></div>
      <div className="tr"><Badge team={f.away} />{away}<span className="num">{f.xgAway.toFixed(2)} xG</span></div>
      {mode === "goals" ? <Split a={p.over25} b={1 - p.over25} labels={["Over 2.5", "Under 2.5"]} />
        : mode === "btts" ? <Split a={p.btts} b={1 - p.btts} labels={["Yes", "No"]} />
        : <ProbabilityBar probs={p.probs} home={home} away={away} />}
      <div className="mc-foot">
        <span>Pick: <b>{p.pick.label}</b> <span className="muted num">{pct(p.pick.p)}</span></span>
        <span style={{ display: "flex", gap: 6 }}>
          {p.value[0] && <span className="tag v">Value {edgePts(p.value[0].edge)}</span>}
          <span className="tag c">{f.confidence}</span>
        </span>
      </div>
    </Link>
  );
}
