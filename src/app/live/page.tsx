import type { Metadata } from "next";
import { LiveBoard } from "@/components/live/LiveBoard";
import { getLiveMatches, getSource, now } from "@/lib/data";

export const metadata: Metadata = { title: "Live scores", description: "Live football scores, results and kick-off times with in-play win chances." };

export const revalidate = 120;

export default async function LivePage() {
  const [matches, source, nowIso] = await Promise.all([getLiveMatches(), getSource(), now()]);
  return (
    <div className="wrap">
      <div className="ph">
        <h1>Live scores</h1>
        <p>Scores, results and kick-off times, with our model&apos;s pre-match call beside every game. Tap a match for goals and timings.</p>
      </div>
      <LiveBoard initial={matches} now={nowIso} />
      <p className="sample" style={{ marginBottom: 56 }}>{source === "sample" ? "Sample scores. The minute counter ticks to preview how live updates will look." : "Scores from API-Football. Refresh the page for the latest."}</p>
    </div>
  );
}
