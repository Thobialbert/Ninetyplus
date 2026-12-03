export function FormStrip({ form }: { form: string }) {
  const words: Record<string, string> = { W: "win", D: "draw", L: "loss" };
  return (
    <span className="form" aria-label={`Last five: ${[...form].map((r) => words[r]).join(", ")}`}>
      {[...form].map((r, i) => <i key={i} className={r}>{r}</i>)}
    </span>
  );
}
