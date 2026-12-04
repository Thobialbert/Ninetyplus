import type { Article, LiveMatch, Market, Prediction, WeekRecord } from "@/lib/types";
import { dayKey, edgePts, odds2, pct } from "@/lib/format";
import { prePick, resultIdx } from "@/lib/live";
import { leagues } from "@/config/leagues";

const hoursBefore = (now: string, h: number) => new Date(new Date(now).getTime() - h * 3600000).toISOString();
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const LEAGUE_ORDER = ["pl", "ll", "sa", "bl", "np"];

function preview(p: Prediction, now: string, hoursAgo: number): Article {
  const f = p.fixture, h = f.home.name, a = f.away.name;
  const fav = p.probs[0] >= p.probs[2] ? 0 : 2;
  const v = p.value[0];
  const mk = (k: Market["key"]) => p.markets.find((m) => m.key === k)!;
  const lead = mk(fav === 0 ? "home" : "away");
  const close = Math.abs(p.probs[0] - p.probs[2]) < 0.1;
  return {
    slug: `${slugify(h)}-v-${slugify(a)}-preview-${f.id}`, category: "Preview", league: f.league, home: f.home, away: f.away, fixtureId: f.id,
    publishedAt: hoursBefore(now, hoursAgo), figure: pct(p.probs[fav]),
    title: close ? `${h} v ${a}: the model sees a close game` : `${h} v ${a}: why the model favours ${fav === 0 ? h : a}`,
    summary: `Our goals model gives ${fav === 0 ? h : a} a ${pct(p.probs[fav])} chance, with the draw at ${pct(p.probs[1])}.`,
    body: [
      `Our model rates ${h} at ${pct(p.probs[0])}, the draw at ${pct(p.probs[1])} and ${a} at ${pct(p.probs[2])} in this ${leagues[f.league].name} fixture.`,
      `The most likely single score is ${p.topScores[0].home}–${p.topScores[0].away}. Over 2.5 goals comes up in ${pct(p.over25)} of outcomes and both teams score in ${pct(p.btts)}. Expected goals: ${f.xgHome.toFixed(2)} for ${h}, ${f.xgAway.toFixed(2)} for ${a}.`,
      f.reasoning,
      v && v.odds !== null && v.implied !== null
        ? `The bookmakers price ${v.label.toLowerCase()} at ${odds2(v.odds)}, which implies ${pct(v.implied)}. Our model says ${pct(v.p)}, so it shows as a value pick (${edgePts(v.edge ?? 0)}).`
        : lead.odds !== null && lead.implied !== null
          ? `At ${odds2(lead.odds)} the bookmakers imply ${pct(lead.implied)} for ${lead.label.toLowerCase()}, close to our number, so there is no value tag on the result.`
          : "Bookmaker prices for this game aren't available yet, so we can't compare the model with the market.",
    ],
  };
}

/**
 * Articles generated from model data. In production these become drafts
 * in the `articles` table that a human edits before publishing.
 */
export function buildArticles(
  preds: Prediction[],
  values: { prediction: Prediction; market: Market }[],
  live: LiveMatch[],
  weeks: WeekRecord[],
  now: string,
): Article[] {
  const out: Article[] = [];
  const featured = [...preds]
    .sort((a, b) => LEAGUE_ORDER.indexOf(a.fixture.league) - LEAGUE_ORDER.indexOf(b.fixture.league) || b.value.length - a.value.length)
    .slice(0, 4);
  featured.forEach((p, i) => out.push(preview(p, now, 1 + i * 2)));

  if (values.length) {
    out.push({
      slug: "value-picks", category: "Analysis", publishedAt: hoursBefore(now, 3), figure: String(values.length),
      title: "Value picks: the prices our model disagrees with",
      summary: `${values.length} selection${values.length === 1 ? "" : "s"} where our probability beats the bookmaker's by 5 points or more.`,
      body: [
        `Each day we compare our probabilities with bookmaker prices after removing their margin. Right now, ${values.length} selection${values.length === 1 ? " clears" : "s clear"} our 5-point threshold.`,
        ...values.map(({ prediction: p, market: v }) =>
          `${p.fixture.home.name} v ${p.fixture.away.name}: ${v.label}. Our model says ${pct(v.p)}; odds of ${odds2(v.odds ?? 0)} imply ${pct(v.implied ?? 0)}, an edge of ${edgePts(v.edge ?? 0)}.`),
        "Value means the price looks generous over many bets. It does not mean the outcome is likely, and any single bet can lose.",
      ],
    });
  }

  const yesterday = dayKey(new Date(new Date(now).getTime() - 86400000).toISOString());
  const finished = live.filter((m) => m.status === "FT" && dayKey(m.kickoff) === yesterday);
  if (finished.length) {
    const correct = finished.filter((m) => resultIdx(m) === prePick(m).idx);
    out.push({
      slug: `results-${yesterday}`, category: "Results", publishedAt: hoursBefore(now, 10), figure: `${correct.length}/${finished.length}`,
      title: "Yesterday's results: what the model got right and wrong",
      summary: `The model called ${correct.length} of ${finished.length} results correctly.`,
      body: [
        `Yesterday's games are in. Using each team's current ratings, the model's pick would have been right in ${correct.length} of ${finished.length}.`,
        ...finished.map((m) => {
          const pk = prePick(m);
          return `${m.home.name} ${m.goalsHome}–${m.goalsAway} ${m.away.name}. We said ${pk.label} at ${pct(pk.probs[pk.idx])}. ${resultIdx(m) === pk.idx ? "Correct." : "Missed."}`;
        }),
        "Misses are part of any honest model. Over hundreds of games, what matters is whether our percentages come true at the right rate.",
      ],
    });
  }

  const hit = weeks.reduce((s, w) => s + w.won, 0) / weeks.reduce((s, w) => s + w.picks, 0);
  out.push({
    slug: "how-we-keep-score", category: "Guide", publishedAt: hoursBefore(now, 26), figure: pct(hit),
    title: "How we keep score: inside our public track record",
    summary: "Every main pick is logged before kick-off and settled after the final whistle. Here's how it works.",
    body: [
      "Every prediction we publish is stored with a timestamp before kick-off. We never edit it after the game starts.",
      "When the match ends, the result is settled automatically and added to our track record. That record shows hit rate, profit at level £1 stakes and calibration, so you can check whether our percentages come true.",
      "Losing weeks stay on the record. A model you can't check isn't worth following.",
    ],
  });
  return out.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}
