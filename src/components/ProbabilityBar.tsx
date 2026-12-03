import type { Probs } from "@/lib/types";
import { pct } from "@/lib/format";

export function ProbabilityBar({
  probs, home, away, size, minLabel = 0.14,
}: { probs: Probs; home: string; away: string; size?: "big" | "mini"; minLabel?: number }) {
  const cls = ["h", "d", "a"];
  return (
    <div className={`pb ${size ?? ""}`} role="img" aria-label={`${home} ${pct(probs[0])}, draw ${pct(probs[1])}, ${away} ${pct(probs[2])}`}>
      {probs.map((p, i) => (
        <i key={cls[i]} className={cls[i]} style={{ width: `${(p * 100).toFixed(1)}%` }}>
          {p >= minLabel ? pct(p) : ""}
        </i>
      ))}
    </div>
  );
}
