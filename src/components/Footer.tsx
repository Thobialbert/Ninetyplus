import Link from "next/link";
import { site } from "@/config/site";

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div>
          <p style={{ margin: "0 0 12px" }}><span className="age">18+</span><b style={{ color: "var(--tx)" }}>Please gamble responsibly.</b></p>
          <p style={{ margin: 0 }}>
            Predictions are statistical estimates, not guarantees. National Gambling Helpline: <span className="num">{site.helpline}</span>.{" "}
            <a href="https://www.begambleaware.org" rel="noopener">BeGambleAware.org</a>
          </p>
          <p style={{ margin: "14px 0 0" }}>© {new Date().getFullYear()} {site.name}</p>
        </div>
        <div className="links"><h4>Football</h4>
          <Link href="/live">Live scores</Link><Link href="/news">News</Link><Link href="/predictions">Predictions</Link>
          <Link href="/value-bets">Value bets</Link><Link href="/accuracy">Track record</Link>
        </div>
        <div className="links"><h4>About</h4>
          <Link href="/learn">How the model works</Link><Link href="/responsible-gambling">Responsible gambling</Link><Link href="/learn">Value calculator</Link>
        </div>
      </div>
    </footer>
  );
}
