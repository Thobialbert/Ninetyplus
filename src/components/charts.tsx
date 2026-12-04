"use client";
import { useEffect, useRef, useState } from "react";

/** Measures an SVG so charts draw at real pixel size (sharp text at every width). */
function useSize() {
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export function ProfitChart({ points, label }: { points: { week: string; value: number }[]; label: string }) {
  const { ref, w: W, h: H } = useSize();
  const vals = points.map((p) => p.value);
  const span0 = Math.max(...vals, 0) - Math.min(...vals, 0) || 1;
  const raw = span0 / 5, mag = 10 ** Math.floor(Math.log10(raw));
  const tickStep = [1, 2, 5, 10].map((k) => k * mag).find((x) => x >= raw) ?? 10 * mag;
  const mn = Math.floor(Math.min(0, ...vals) / tickStep) * tickStep;
  const mx = Math.ceil(Math.max(0, ...vals) / tickStep) * tickStep + tickStep * 0.4;
  const L = String(Math.round(mx)).length * 8 + 16, R = 28, T = 22, B = 28;
  const x = (i: number) => L + (i * (W - L - R)) / (points.length - 1);
  const y = (v: number) => T + ((mx - v) * (H - T - B)) / (mx - mn);
  const ticks: number[] = [];
  for (let v = mn; v <= mx + 1e-9; v += tickStep) ticks.push(Math.round(v * 100) / 100);
  const step = Math.max(1, Math.ceil(points.length / (W < 520 ? 4 : 9)));
  const line = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  return (
    <div className="fig">
      <svg ref={ref} role="img" aria-label={label}>
        {W > 0 && (
          <>
            <defs>
              <linearGradient id="profit-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#22E07A" stopOpacity=".35" /><stop offset="1" stopColor="#22E07A" stopOpacity="0" />
              </linearGradient>
            </defs>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#4a5a6c" : "#1f2a36"} />
                <text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text>
              </g>
            ))}
            <polygon points={`${x(0)},${y(0)} ${line} ${x(last)},${y(0)}`} fill="url(#profit-area)" />
            <polyline points={line} fill="none" stroke="#22E07A" strokeWidth="3" strokeLinejoin="round" />
            {points.map((p, i) => (i % step === 0 || i === last) && (
              <text key={p.week} x={x(i)} y={H - 8} textAnchor="middle">{p.week}</text>
            ))}
            <circle cx={x(last)} cy={y(vals[last])} r="5" fill="#22E07A" />
            <text x={x(last) - 8} y={y(vals[last]) - 12} textAnchor="end" style={{ fill: "#E8EEF5", fontWeight: 600 }}>
              {vals[last] >= 0 ? "+" : ""}{vals[last].toFixed(1)}u
            </text>
          </>
        )}
      </svg>
    </div>
  );
}

export function CalibrationChart({ data }: { data: { predicted: number; actual: number; n: number }[] }) {
  const { ref, w: W, h: H } = useSize();
  const L = 40, R = 16, T = 14, B = 30, lo = 0.15, hi = 0.85;
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const ticks = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8];
  return (
    <div className="fig" style={{ minHeight: 300 }}>
      <svg ref={ref} role="img" aria-label="Calibration: predicted probability against how often it happened">
        {W > 0 && (
          <>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#1f2a36" />
                <text x={L - 8} y={y(v) + 4} textAnchor="end">{Math.round(v * 100)}%</text>
                <text x={x(v)} y={H - 10} textAnchor="middle">{Math.round(v * 100)}%</text>
              </g>
            ))}
            <line x1={x(lo)} y1={y(lo)} x2={x(hi)} y2={y(hi)} stroke="#4a5a6c" strokeDasharray="5 5" />
            {data.map((d) => (
              <circle key={d.predicted} cx={x(d.predicted)} cy={y(d.actual)} r={Math.min(18, 4 + Math.sqrt(d.n) * 0.5)}
                fill="#22E07A" fillOpacity=".8" stroke="#0B0F14" strokeWidth="2">
                <title>{`Predicted ${Math.round(d.predicted * 100)}%, happened ${Math.round(d.actual * 100)}% (${d.n} picks)`}</title>
              </circle>
            ))}
            <text x={W - R} y={y(0.82)} textAnchor="end">Perfect calibration</text>
          </>
        )}
      </svg>
    </div>
  );
}
