import type { Article, LiveMatch, Prediction, WeekRecord, Market } from "@/lib/types";
import { edgePts, odds2, pct } from "@/lib/format";
import { prePick, resultIdx } from "@/lib/live";
import { teams } from "@/mocks/teams";

const nm = (id: string) => teams[id].name;
const hoursBefore = (now: string, h: number) => new Date(new Date(now).getTime() - h * 3600000).toISOString();

/**
 * SAMPLE articles generated from model data. In production these become
 * drafts in the `articles` table that a human edits before publishing.
 */
export function buildArticles(
  preds: Prediction[],
  values: { prediction: Prediction; market: Market }[],
  live: LiveMatch[],
  weeks: WeekRecord[],
  now: string,
): Article[] {
  const P = (id: string) => preds.find((p) => p.fixture.id === id)!;
  const a1 = P("ars-liv"), a2 = P("int-nap"), a3 = P("bay-b04"), a4 = P("rma-sev");
  const finished = live.filter((m) => m.status === "FT");
  const correct = finished.filter((m) => resultIdx(m) === prePick(m).idx);
  const np = preds.filter((p) => p.fixture.league === "np");
  const npHome = np.reduce((s, p) => s + p.probs[0], 0) / np.length;
  const hit = weeks.reduce((s, w) => s + w.won, 0) / weeks.reduce((s, w) => s + w.picks, 0);
  const napoliValue = a2.markets[2].isValue;

  return [
    { slug: "arsenal-v-liverpool-preview", category: "Preview", league: "pl", home: "ars", away: "liv", fixtureId: "ars-liv",
      publishedAt: hoursBefore(now, 1), figure: pct(a1.probs[0]),
      title: "Arsenal v Liverpool: why the model leans towards the hosts",
      summary: `Our goals model gives Arsenal a ${pct(a1.probs[0])} chance on Saturday, a little higher than the bookmakers.`,
      body: [
        `Saturday's late kick-off at the Emirates is the biggest game of the weekend, and our model sees it as close. Arsenal win in ${pct(a1.probs[0])} of simulations, Liverpool in ${pct(a1.probs[2])}, with the draw at ${pct(a1.probs[1])}.`,
        `The most likely single score is ${a1.topScores[0].home}–${a1.topScores[0].away}, and both teams score in ${pct(a1.btts)} of outcomes. Expected goals sit at ${a1.fixture.xgHome.toFixed(2)} for Arsenal and ${a1.fixture.xgAway.toFixed(2)} for Liverpool.`,
        `At odds of ${odds2(a1.markets[0].odds)}, the bookmakers imply only ${pct(a1.markets[0].implied)} for an Arsenal win. That gap is why the home win shows as a value pick.`,
      ] },
    { slug: "weekend-value", category: "Analysis", publishedAt: hoursBefore(now, 3), figure: String(values.length),
      title: "Weekend value: the prices our model disagrees with",
      summary: `${values.length} selections this weekend where our probability beats the bookmaker's by 5 points or more.`,
      body: [
        `Each week we compare our probabilities with the bookmakers' prices after removing their margin. This weekend, ${values.length} selections clear our 5-point threshold.`,
        ...values.map(({ prediction: p, market: v }) =>
          `${nm(p.fixture.home)} v ${nm(p.fixture.away)}: ${v.label}. Our model says ${pct(v.p)}; odds of ${odds2(v.odds)} imply ${pct(v.implied)}, an edge of ${edgePts(v.edge)}.`),
        "Value means the price looks generous over many bets. It does not mean the outcome is likely, and any single bet can lose.",
      ] },
    { slug: "wednesday-results", category: "Results", publishedAt: hoursBefore(now, 14), figure: `${correct.length}/${finished.length}`,
      title: "Wednesday's results: what the model got right and wrong",
      summary: `The model called ${correct.length} of ${finished.length} results correctly in last night's games.`,
      body: [
        `Wednesday's games are settled and logged in our public record. The model's main pick was correct in ${correct.length} of ${finished.length} matches.`,
        ...finished.map((m) => {
          const pk = prePick(m);
          return `${nm(m.home)} ${m.goalsHome}–${m.goalsAway} ${nm(m.away)}. We said ${pk.label} at ${pct(pk.probs[pk.idx])}. ${resultIdx(m) === pk.idx ? "Correct." : "Missed."}`;
        }),
        "Misses are part of any honest model. Over hundreds of games, what matters is whether our percentages come true at the right rate.",
      ] },
    { slug: "inter-v-napoli-preview", category: "Preview", league: "sa", home: "int", away: "nap", fixtureId: "int-nap",
      publishedAt: hoursBefore(now, 4), figure: `${a2.topScores[0].home}–${a2.topScores[0].away}`,
      title: "Inter v Napoli shapes up as the tightest game of the weekend",
      summary: `Under 2.5 goals lands in ${pct(1 - a2.over25)} of our simulations for Sunday night's meeting.`,
      body: [
        `Two of Serie A's strongest defences meet on Sunday evening. Our model rates Inter at ${pct(a2.probs[0])}, the draw at ${pct(a2.probs[1])} and Napoli at ${pct(a2.probs[2])}.`,
        `Low scores dominate: ${a2.topScores.slice(0, 3).map((s) => `${s.home}–${s.away}`).join(", ")} are the three most likely results, and under 2.5 goals comes up ${pct(1 - a2.over25)} of the time.`,
        napoliValue
          ? `Napoli at ${odds2(a2.markets[2].odds)} are priced longer than the model expects, so the away win shows as value.`
          : `The bookmakers' prices are close to the model's on all three outcomes, so there is no value tag on the result.`,
      ] },
    { slug: "bayern-v-leverkusen-preview", category: "Preview", league: "bl", home: "bay", away: "b04", fixtureId: "bay-b04",
      publishedAt: hoursBefore(now, 5), figure: pct(a3.over25),
      title: "Bayern v Leverkusen: why goals look likely in Munich",
      summary: `Over 2.5 goals comes up in ${pct(a3.over25)} of simulations for Saturday's top-of-the-table game.`,
      body: [
        `Bayern's attack gives them ${a3.fixture.xgHome.toFixed(2)} expected goals on Saturday, while Leverkusen bring ${a3.fixture.xgAway.toFixed(2)} of their own.`,
        `That adds up to over 2.5 goals in ${pct(a3.over25)} of outcomes and both teams scoring in ${pct(a3.btts)}. Bayern remain favourites at ${pct(a3.probs[0])}.`,
        `Leverkusen are priced at ${odds2(a3.markets[2].odds)}, implying ${pct(a3.markets[2].implied)}. Our model is a touch higher at ${pct(a3.probs[2])}, but that is below our 25% minimum for a value tag.`,
      ] },
    { slug: "npfl-home-advantage", category: "Analysis", league: "np", home: "eny", away: "riv", publishedAt: hoursBefore(now, 7), figure: pct(npHome),
      title: "NPFL: why home advantage carries so much weight in our model",
      summary: `Home sides in this NPFL round average a ${pct(npHome)} win chance in our model.`,
      body: [
        `Home advantage is one of the strongest effects our model measures, and it is especially large in the NPFL. Across this round's fixtures, home sides average a ${pct(npHome)} chance of winning.`,
        "Travel distances, pitch conditions and crowd support all play a part. The model doesn't need to know why. It learns the size of the effect from past results.",
        "We have less historical data for Nigerian football, so these predictions carry a Low confidence label until the record grows.",
      ] },
    { slug: "real-madrid-v-sevilla-preview", category: "Preview", league: "ll", home: "rma", away: "sev", fixtureId: "rma-sev",
      publishedAt: hoursBefore(now, 9), figure: pct(a4.probs[0]),
      title: "Real Madrid v Sevilla: the weekend's strongest pick",
      summary: `Madrid win ${pct(a4.probs[0])} of simulations, the highest home-win chance on our weekend card.`,
      body: [
        `No team on this weekend's card is a bigger favourite than Real Madrid. The model gives them a ${pct(a4.probs[0])} chance against Sevilla on Saturday night.`,
        `Strong favourites rarely offer value on the match result, and at ${odds2(a4.markets[0].odds)} this price is fair. The more interesting market is both teams to score, where the model sees ${pct(a4.btts)} against an implied ${pct(a4.markets[4].implied)}.`,
      ] },
    { slug: "how-we-keep-score", category: "Guide", publishedAt: hoursBefore(now, 26), figure: pct(hit),
      title: "How we keep score: inside our public track record",
      summary: "Every main pick is logged before kick-off and settled after the final whistle. Here's how it works.",
      body: [
        "Every prediction we publish is stored with a timestamp before kick-off. We never edit it after the game starts.",
        "When the match ends, the result is settled automatically and added to our track record. That record shows hit rate, profit at level £1 stakes and calibration, so you can check whether our percentages come true.",
        "Losing weeks stay on the record. A model you can't check isn't worth following.",
      ] },
  ];
}
