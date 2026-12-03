import type { Metadata } from "next";
import { ValueCalculator } from "@/components/ValueCalculator";

export const metadata: Metadata = { title: "Learn the numbers", description: "Plain-English guides to probability, odds and value, with a value calculator." };

export default function LearnPage() {
  return (
    <div className="wrap">
      <div className="ph">
        <h1>Learn the numbers</h1>
        <p>Short, plain-English guides to reading probabilities, odds and value. Try the calculator with any price.</p>
      </div>
      <div className="learn">
        <ValueCalculator />
        <div className="panel">
          <h3>What does 54% really mean?</h3>
          <p>It means that in 100 matches like this one, we&apos;d expect this outcome about 54 times. It also means 46 times it won&apos;t happen. A prediction is not a promise.</p>
          <p>That&apos;s why we show the probability of every outcome, not just a pick.</p>
        </div>
        <div className="panel">
          <h3>How the model works</h3>
          <p>We rate every team&apos;s attack and defence from recent matches, with more weight on recent games. Those ratings give each side an expected number of goals.</p>
          <p>From those we calculate the chance of every scoreline, from 0–0 up to 8–8, and add them up into win, draw, goals and both-teams-to-score markets.</p>
        </div>
      </div>
    </div>
  );
}
