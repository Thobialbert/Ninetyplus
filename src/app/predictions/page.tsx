import type { Metadata } from "next";
import { PredictionsBoard } from "@/components/PredictionsBoard";
import { getPredictions } from "@/lib/data";

export const metadata: Metadata = { title: "Predictions", description: "Model probabilities for every upcoming match: result, goals and both teams to score." };

export const revalidate = 600;

export default async function PredictionsPage() {
  const preds = await getPredictions();
  return (
    <div className="wrap">
      <div className="ph">
        <h1>Predictions</h1>
        <p>Probabilities from our goals model for every fixture. Switch market to see goals and both-teams-to-score forecasts.</p>
      </div>
      <PredictionsBoard predictions={preds} />
      <div style={{ height: 56 }} />
    </div>
  );
}
