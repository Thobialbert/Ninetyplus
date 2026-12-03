import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Responsible gambling", description: "18+. Play safe, and where to get free, confidential support." };

export default function ResponsibleGamblingPage() {
  return (
    <div className="wrap" style={{ maxWidth: 820, paddingBottom: 56 }}>
      <div className="ph">
        <h1>Responsible gambling</h1>
        <p>NinetyPlus publishes football analysis. We do not take bets. If you choose to bet, these rules help keep it fun.</p>
      </div>
      <div className="panel" style={{ padding: 24 }}>
        <h3 style={{ fontSize: 20, marginBottom: 10 }}>Play safe</h3>
        <ul style={{ margin: 0, paddingLeft: 20, color: "#c9d3de", listStyle: "disc" }}>
          <li>You must be 18 or over to gamble.</li>
          <li>Only bet what you can afford to lose. Set a budget before you start and stick to it.</li>
          <li>Never chase losses. No prediction is guaranteed, including ours.</li>
          <li>Take breaks. If betting stops being fun, stop.</li>
        </ul>
        <h3 style={{ fontSize: 20, margin: "22px 0 10px" }}>Get free, confidential support</h3>
        <p style={{ margin: "0 0 6px" }}>National Gambling Helpline (UK), 24 hours: <b className="num">{site.helpline}</b></p>
        <p style={{ margin: "0 0 6px" }}><a href="https://www.begambleaware.org" rel="noopener">BeGambleAware.org</a> for advice and tools.</p>
        <p style={{ margin: 0 }}><a href="https://www.gamstop.co.uk" rel="noopener">GAMSTOP</a> lets you block yourself from UK gambling sites.</p>
      </div>
    </div>
  );
}
