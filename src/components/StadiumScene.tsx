function buildScene() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const colours = ["#2b3a48", "#3a4b5c", "#22E07A", "#c8d3de", "#2b3a48"];
  const crowd = Array.from({ length: 900 }, () => {
    const x = rnd() * 1200;
    const y = 168 + rnd() * 82 - Math.sin((x / 1200) * Math.PI) * 28 * (1 - rnd() * 0.3);
    return { x: Math.round(x), y: Math.round(y), c: colours[Math.floor(rnd() * 5)], o: +(0.25 + rnd() * 0.5).toFixed(2) };
  });
  const S = 14;
  const stripes = Array.from({ length: S }, (_, k) => {
    const t0 = 330 + (k * 540) / S, t1 = t0 + 540 / S, b0 = -200 + (k * 1600) / S, b1 = b0 + 1600 / S;
    return { pts: `${t0},262 ${t1},262 ${b1},470 ${b0},470`, fill: k % 2 ? "#12693b" : "#0f5c33" };
  });
  return { crowd, stripes };
}
const { crowd, stripes } = buildScene();

/** Floodlit stadium illustration for the home hero. Deterministic so server and client match. */
export function StadiumScene() {
  return (
    <div className="scene" aria-hidden="true">
      <svg viewBox="0 0 1200 420" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#04070b" /><stop offset="1" stopColor="#10202c" /></linearGradient>
          <radialGradient id="glow"><stop offset="0" stopColor="#fffbe6" stopOpacity=".95" /><stop offset=".25" stopColor="#d9ffe9" stopOpacity=".35" /><stop offset="1" stopColor="#d9ffe9" stopOpacity="0" /></radialGradient>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e9fff2" stopOpacity=".22" /><stop offset="1" stopColor="#e9fff2" stopOpacity="0" /></linearGradient>
          <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".45" /><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#0B0F14" stopOpacity=".85" /></linearGradient>
        </defs>
        <rect width="1200" height="420" fill="url(#sky)" />
        <path d="M0 175 Q600 120 1200 175 L1200 262 L0 262Z" fill="#0d1620" />
        <path d="M0 150 Q600 98 1200 150 L1200 168 Q600 116 0 168Z" fill="#1b2a38" />
        <g>{crowd.map((d, i) => <rect key={i} x={d.x} y={d.y} width="3" height="3" fill={d.c} opacity={d.o} />)}</g>
        <rect x="0" y="252" width="1200" height="10" fill="#22E07A" opacity=".75" />
        <g>{stripes.map((s, i) => <polygon key={i} points={s.pts} fill={s.fill} />)}</g>
        <g fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2">
          <path d="M330 262 L870 262 L1400 470 L-200 470Z" />
          <path d="M600 262 L600 470" />
          <ellipse cx="600" cy="340" rx="120" ry="34" />
          <path d="M330 262 L440 262 L300 360 L130 360" />
          <path d="M870 262 L760 262 L900 360 L1070 360" />
        </g>
        <polygon points="140,40 30,420 420,420" fill="url(#cone)" />
        <polygon points="1060,40 780,420 1170,420" fill="url(#cone)" />
        <g fill="#26333f"><rect x="136" y="40" width="8" height="140" /><rect x="1056" y="40" width="8" height="140" /></g>
        <g fill="#f4f7fb"><rect x="108" y="26" width="64" height="20" rx="3" /><rect x="1028" y="26" width="64" height="20" rx="3" /></g>
        <circle cx="140" cy="36" r="110" fill="url(#glow)" />
        <circle cx="1060" cy="36" r="110" fill="url(#glow)" />
        <rect width="1200" height="420" fill="url(#shade)" />
      </svg>
    </div>
  );
}
