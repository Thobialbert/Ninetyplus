/**
 * Matches team names between API-Football ("Manchester City", "Bayern München")
 * and Football-Data.co.uk ("Man City", "Bayern Munich").
 */

const DROP = new Set([
  "fc", "cf", "afc", "sc", "ac", "as", "ssc", "us", "uc", "cd", "rcd", "ud", "sd", "vfl", "vfb", "tsg", "fsv",
  "sv", "bv", "calcio", "club", "de", "la", "1", "04", "05", "07", "09", "96", "1846", "1899", "1900", "1907", "1909", "1913",
]);

export function normaliseTeam(name: string): string {
  return name
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((t) => t && !DROP.has(t))
    .join(" ");
}

/** normalised API-Football name → normalised Football-Data name, where the simple rules don't match */
const ALIASES: Record<string, string> = {
  "manchester city": "man city",
  "manchester united": "man united",
  "nottingham forest": "nottm forest",
  "wolverhampton wanderers": "wolves",
  "tottenham hotspur": "tottenham",
  "brighton hove albion": "brighton",
  "west ham united": "west ham",
  "newcastle united": "newcastle",
  "leeds united": "leeds",
  "sheffield utd": "sheffield united",
  "leicester city": "leicester",
  "ipswich town": "ipswich",
  "luton town": "luton",
  "atletico madrid": "ath madrid",
  "athletic": "ath bilbao",
  "athletic bilbao": "ath bilbao",
  "real sociedad": "sociedad",
  "real betis": "betis",
  "celta vigo": "celta",
  "rayo vallecano": "vallecano",
  "deportivo alaves": "alaves",
  "espanyol": "espanol",
  "real oviedo": "oviedo",
  "racing santander": "santander",
  "deportivo coruna": "coruna",
  "sporting gijon": "sp gijon",
  "real valladolid": "valladolid",
  "real mallorca": "mallorca",
  "milan": "milan",
  "inter": "inter",
  "internazionale": "inter",
  "hellas verona": "verona",
  "bayern munchen": "bayern munich",
  "borussia dortmund": "dortmund",
  "bayer leverkusen": "leverkusen",
  "eintracht frankfurt": "ein frankfurt",
  "borussia monchengladbach": "mgladbach",
  "hoffenheim": "hoffenheim",
  "mainz": "mainz",
  "hamburger": "hamburg",
  "hertha berlin": "hertha",
  "hertha bsc": "hertha",
  "fortuna dusseldorf": "fortuna dusseldorf",
  "karlsruher": "karlsruhe",
  "st pauli": "st pauli",
  "heidenheim": "heidenheim",
  "paderborn": "paderborn",
};

function tokens(s: string) {
  return new Set(s.split(" ").filter(Boolean));
}

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const ta = tokens(a), tb = tokens(b);
  let shared = 0;
  for (const t of ta) if (tb.has(t) || [...tb].some((u) => u.length >= 4 && (u.startsWith(t) || t.startsWith(u)))) shared++;
  return shared / Math.max(ta.size, tb.size);
}

/**
 * Finds the Football-Data name for an API-Football team name among `candidates`
 * (the teams in that league's results). Returns undefined if nothing is close enough.
 */
export function matchTeam(apiName: string, candidates: string[]): string | undefined {
  const target = normaliseTeam(apiName);
  const aliased = ALIASES[target] ?? target;
  const norm = candidates.map((c) => [c, normaliseTeam(c)] as const);
  const exact = norm.find(([, n]) => n === aliased || n === target);
  if (exact) return exact[0];
  let best: string | undefined, score = 0;
  for (const [c, n] of norm) {
    const s = Math.max(similarity(aliased, n), similarity(target, n));
    if (s > score) { score = s; best = c; }
  }
  return score >= 0.5 ? best : undefined;
}
