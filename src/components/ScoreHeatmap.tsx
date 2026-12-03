import type { Prediction } from "@/lib/types";
import { teams } from "@/mocks/teams";

export function ScoreHeatmap({ p }: { p: Prediction }) {
  const max = p.topScores[0].p;
  const n = [0, 1, 2, 3, 4, 5];
  const h = teams[p.fixture.home].name, a = teams[p.fixture.away].name;
  return (
    <div className="hm">
      <div className="lab" />
      {n.map((j) => <div key={`c${j}`} className="lab">{j}</div>)}
      {n.map((i) => [
        <div key={`r${i}`} className="lab">{i}</div>,
        ...n.map((j) => {
          const v = p.matrix[i][j], w = Math.round((v / max) * 80);
          return (
            <div key={`${i}-${j}`} title={`${h} ${i}–${j} ${a}`}
              style={{ background: `color-mix(in srgb, var(--acc) ${w}%, var(--s2))`, color: w > 45 ? "#0B0F14" : "var(--tx)" }}>
              {v < 0.001 ? "<0.1" : (v * 100).toFixed(v < 0.01 ? 1 : 0)}%
            </div>
          );
        }),
      ])}
    </div>
  );
}
