import Link from "next/link";
import type { LiveMatch } from "@/lib/types";
import { Badge } from "@/components/Badge";
import { ProbabilityBar } from "@/components/ProbabilityBar";
import { inPlayProbs } from "@/lib/model";
import { prePick, resultIdx } from "@/lib/live";
import { pct, timeLabel } from "@/lib/format";
import { leagues } from "@/config/leagues";

export function Status({ m }: { m: LiveMatch }) {
  if (m.status === "LIVE") return <span className="st live"><span className="ldot" />{m.minute}&apos;</span>;
  if (m.status === "HT") return <span className="st ht">HT</span>;
  if (m.status === "FT") return <span className="st ft">FT</span>;
  if (m.status === "PST") return <span className="st ft">Off</span>;
  return <span className="st ns num">{timeLabel(m.kickoff)}</span>;
}

export function ModelColumn({ m }: { m: LiveMatch }) {
  const pk = prePick(m);
  if (m.status === "PST") return <div className="md"><span>Postponed or cancelled</span></div>;
  if (m.status === "FT") {
    const ok = resultIdx(m) === pk.idx;
    return (
      <div className="md">
        <span>Model said <b style={{ color: "var(--tx)" }}>{pk.label}</b> <span className="num">{pct(pk.probs[pk.idx])}</span></span>
        <span className={ok ? "ok" : "no"}>{ok ? "✓ Called it" : "✗ Missed"}</span>
      </div>
    );
  }
  if (m.status === "NS") {
    return (
      <div className="md">
        <span>Model: <b style={{ color: "var(--tx)" }}>{pk.label}</b> <span className="num">{pct(pk.probs[pk.idx])}</span></span>
        <ProbabilityBar probs={pk.probs} home={m.home.name} away={m.away.name} size="mini" minLabel={0.18} />
      </div>
    );
  }
  const minute = m.status === "HT" ? 45 : m.minute ?? 0;
  const now = inPlayProbs(m.xgHome, m.xgAway, minute, m.goalsHome, m.goalsAway);
  return (
    <div className="md">
      <span>Win chance now</span>
      <ProbabilityBar probs={now} home={m.home.name} away={m.away.name} size="mini" minLabel={0.18} />
    </div>
  );
}

export function LiveRow({ m }: { m: LiveMatch }) {
  const w = m.status === "FT" ? resultIdx(m) : -1;
  const pk = prePick(m);
  const running = m.events.reduce<{ h: number; a: number }[]>((acc, e) => {
    const last = acc[acc.length - 1] ?? { h: 0, a: 0 };
    acc.push(e.side === "home" ? { h: last.h + 1, a: last.a } : { h: last.h, a: last.a + 1 });
    return acc;
  }, []);
  return (
    <details className="fx">
      <summary>
        <Status m={m} />
        <div className="tms">
          <span className={w === 0 ? "win" : ""}><Badge team={m.home} size="sm" />{m.home.name}</span>
          <span className={w === 2 ? "win" : ""}><Badge team={m.away} size="sm" />{m.away.name}</span>
        </div>
        <div className="scs num">
          {m.status === "NS" || m.status === "PST"
            ? <><span className="muted">–</span><span className="muted">–</span></>
            : <><span>{m.goalsHome}</span><span>{m.goalsAway}</span></>}
        </div>
        <ModelColumn m={m} />
      </summary>
      <div className="evs">
        {m.events.map((e, i) => (
          <div key={i}>
            <b className="num">{e.minute}&apos;</b>
            <span>Goal, {(e.side === "home" ? m.home : m.away).name} <span className="muted num">({running[i].h}–{running[i].a})</span></span>
          </div>
        ))}
        {m.status === "NS" && (
          <div><b className="num">{timeLabel(m.kickoff)}</b><span>Kick-off, UK time. Pre-match chances: {pct(pk.probs[0])} / {pct(pk.probs[1])} / {pct(pk.probs[2])}</span></div>
        )}
        {(m.status === "LIVE" || m.status === "HT" || m.status === "FT") && m.events.length === 0 && (
          <div><b /><span>{m.goalsHome + m.goalsAway === 0 ? "No goals yet." : `Score ${m.goalsHome}–${m.goalsAway}. Goal-by-goal timeline coming soon.`}</span></div>
        )}
        {m.fixtureId && <div><b /><Link href={`/match/${m.fixtureId}`} style={{ color: "var(--acc)" }}>Full match prediction →</Link></div>}
      </div>
    </details>
  );
}

export function LiveCard({ m }: { m: LiveMatch }) {
  return (
    <Link className="lc panel" href="/live">
      <div className="mc-top"><span>{leagues[m.league].name}</span><Status m={m} /></div>
      <div className="lc-row"><Badge team={m.home} />{m.home.name}<span className="sc num">{m.goalsHome}</span></div>
      <div className="lc-row"><Badge team={m.away} />{m.away.name}<span className="sc num">{m.goalsAway}</span></div>
      <ModelColumn m={m} />
    </Link>
  );
}
