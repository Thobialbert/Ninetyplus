import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap" style={{ paddingBlock: 80 }}>
      <h1 style={{ fontSize: 44 }}>Offside.</h1>
      <p className="muted" style={{ margin: "10px 0 24px" }}>We couldn&apos;t find that page. It may have moved, or the match may be over.</p>
      <Link className="btn" href="/">Back to today&apos;s predictions</Link>
    </div>
  );
}
