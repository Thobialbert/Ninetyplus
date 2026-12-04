# CLAUDE.md — Prediction Website

This file is the project brief. Read it in full before making changes. Keep it up to date when decisions change.

## 1. What we're building

A football prediction website that publishes **model-based match predictions** (win/draw/loss, goals markets, BTTS, correct score) and shows **where the model disagrees with the bookmakers** (value). It's for fans who want data-driven picks they can understand, not tipster hype.

- **Working name:** NinetyPlus Predictions (change it here and in `src/config/site.ts` if it changes)
- **Owner:** Ayeni
- **Audience:** football fans in the UK, Nigeria and internationally, on mobile first
- **Tone:** confident, clear, honest about uncertainty. We show probabilities, not "locks" or "sure wins".

### Core promise
1. Every prediction shows a probability, not just a pick.
2. Every prediction is tracked. Past results are public, so anyone can check our accuracy.
3. We explain *why* (form, xG, home advantage, injuries) in plain English.

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 16 (App Router) + TypeScript | Server components by default |
| Styling | Tailwind CSS v4 + component classes | Tokens in `src/app/globals.css` (`@theme`), see §6 |
| Database | Supabase (Postgres + Auth) | Row Level Security ON for every table |
| Data source | API-Football (via RapidAPI or api-sports.io) | Key in env only, never in client code |
| Hosting | Netlify | Scheduled functions for data jobs |
| Repo | GitHub | `main` = production, feature branches + PRs |
| Charts | Recharts | |

### Environment variables (`.env.local`, never committed)
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server only
API_FOOTBALL_KEY=               # server only
```

### Commands
```
npm run dev        # local dev on http://localhost:3000
npm run build      # production build — must pass before any PR
npm run lint
npm run test       # vitest — model maths must have tests
```

### Folder structure
```
src/app/            pages (/, /live, /predictions, /match/[id], /value-bets, /news, /news/[slug], /accuracy, /learn, /responsible-gambling)
src/components/     UI components (live/ = live scores, client components marked "use client")
src/lib/model/      prediction maths: poisson, value, in-play, predict (+ model.test.ts)
src/lib/data.ts     data access layer: pages ONLY read data through here
src/lib/news.ts     article generation from model data
src/mocks/          sample data used until Phase 2
src/config/site.ts  site name, nav, value thresholds
```
Phase 2 rule: replace the function bodies in `src/lib/data.ts` with Supabase queries. Pages and components should not need to change.

## 3. Pages (sitemap)

| Route | Purpose |
|---|---|
| `/` | Home: today's top picks, value bets, featured match, accuracy badge |
| `/live` | Live scores and results: yesterday / today / upcoming, live minute, goals timeline, in-play win chance, "model called it ✓/✗" on finished games |
| `/news` | News hub: previews, analysis, results round-ups, guides; filter by category |
| `/news/[slug]` | Article page, linked to the match prediction where relevant |
| `/predictions` | All upcoming fixtures, filter by date / league / market |
| `/match/[id]` | Match page: probabilities, model vs bookmaker odds, form, H2H, xG, lineups, reasoning |
| `/leagues/[slug]` | League hub: fixtures, table, model's projected final table |
| `/value-bets` | Matches where model probability beats implied odds by ≥ 5% edge |
| `/accuracy` | Public track record: hit rate, ROI at flat stakes, calibration chart, by league and market |
| `/learn` | Short guides: what probability means, implied odds, value, bankroll basics |
| `/about` | How the model works (plain English) |
| `/responsible-gambling` | Required — see §8 |

Priority leagues for launch: Premier League, Championship, La Liga, Serie A, Bundesliga, Ligue 1, Champions League, Nigeria NPFL.

## 4. Data model (Supabase)

```
leagues        (id, api_id, name, country, season, slug, logo_url)
teams          (id, api_id, name, short_name, logo_url, league_id)
fixtures       (id, api_id, league_id, home_team_id, away_team_id, kickoff_utc,
                status, home_goals, away_goals, venue)
team_ratings   (team_id, date, attack, defence, elo)            -- model inputs, daily snapshot
predictions    (id, fixture_id, model_version, created_at,
                p_home, p_draw, p_away,
                p_over_25, p_btts, xg_home, xg_away,
                top_scores jsonb, reasoning text)
odds           (fixture_id, bookmaker, market, selection, price, fetched_at)
results_log    (prediction_id, market, selection, won bool, settled_at)  -- feeds /accuracy
match_events   (fixture_id, minute, type, team_id, detail)               -- goals, cards for /live
articles       (id, slug, title, summary, body_md, category, league_id,
                fixture_id, published_at, status)                        -- /news
```

Live scores: `fixtures.status` + `home_goals/away_goals` + `elapsed` minute come from API-Football `/fixtures?live=all`. In-play win chance = Poisson on the remaining minutes from the current score (`λ × (90 − minute) / 90`).

News: we write our own articles (previews and round-ups generated from model data, then edited by a human) and store them in `articles`. Never copy other outlets' articles. If we show outside headlines, use a licensed news API or RSS feeds that allow it, show headline + link only, and credit the source.

Rules:
- Never overwrite a prediction after kickoff. New model output = new row with a new `model_version`.
- Store all times in UTC; display in the visitor's local time.

## 5. Prediction model

Start simple, measure, then improve. Keep all model code in `src/lib/model/`, pure functions with unit tests.

**v1 — Poisson goals model**
1. For each team, calculate attack and defence strength from the last ~20 league matches (weighted so recent games count more), relative to league average.
2. Expected goals: `λ_home = league_avg_home × home_attack × away_defence`, the same for away.
3. Build a score matrix (0–10 goals each side) from independent Poisson distributions.
4. Derive markets from the matrix: 1X2, Over/Under 1.5/2.5/3.5, BTTS, correct score top 5.

**v2:** Dixon-Coles correction for low scores, plus a blend with Elo ratings.
**v3:** Use xG in place of raw goals where the API provides it.

**Value calculation**
- Implied probability = `1 / decimal_odds`, normalised to remove the bookmaker margin.
- Edge = `model_p − implied_p`. Flag as value when edge ≥ 0.05 and the model probability ≥ 0.25.

**Honesty rules**
- Show the confidence level (Low / Medium / High) based on how much data is behind the rating.
- `/accuracy` must include losing periods. Never hide or delete settled predictions.

## 6. Design system

**Look:** dark, sporty and data-led, close to a premium stats app rather than a betting shop. Calm, with one bright accent.

### Colours
```
--bg:          #0B0F14   page background
--surface:     #131A22   cards
--surface-2:   #1B2430   raised / hover
--border:      #263241
--text:        #E8EEF5
--text-muted:  #8A99AB
--accent:      #22E07A   brand green — CTAs, highlights, value tag
--home:        #3B82F6   home team / win
--draw:        #A3AEBB   draw
--away:        #F59E0B   away team
--danger:      #EF4444   losses, warnings
```
Light mode is optional for later. Ship dark first.

### Typography
- Headings: **Inter Tight** 700
- Body/UI: **Inter** 400/500
- Numbers (odds, %): **JetBrains Mono** or Inter with `font-variant-numeric: tabular-nums`. Numbers must line up in tables.

### Spacing & shape
- 4px base grid. Card padding 16px on mobile, 24px on desktop.
- Radius: 12px cards, 8px buttons, full-round pills for tags.
- Max content width 1200px.

### Key components (`src/components/`)
- `MatchCard`: teams, kickoff, a three-segment probability bar (home/draw/away), and our pick plus a value tag
- `ProbabilityBar`: segments sized by %, labels inside when wide enough
- `OddsCompare`: model % vs bookmaker implied %, with the edge highlighted in accent
- `ConfidencePill`: Low / Med / High
- `FormStrip`: last 5 results as W/D/L dots
- `AccuracyBadge`: rolling 30-day hit rate, links to `/accuracy`
- `LeagueFilter`: horizontal scroll chips on mobile

### UX rules
- Mobile first: design at 375px wide, then scale up.
- Every probability shows as a % (e.g. 54%). Decimal odds show to 2 places.
- Use skeleton loaders, not spinners.
- Accessibility: contrast ≥ 4.5:1. Colour is never the only signal; always add a label.

## 7. Code conventions

- TypeScript strict mode. No `any`.
- Server components fetch data. Client components only for interactivity.
- API-Football calls only happen in server code or scheduled functions, and the responses are cached in Supabase. Never call the API from the browser. Respect the daily request quota.
- Name files in kebab-case and components in PascalCase.
- Small PRs, one feature each. `npm run build && npm run test` must pass before merging.

### Scheduled jobs (Netlify scheduled functions)
| Job | When | Does |
|---|---|---|
| `sync-fixtures` | daily 05:00 UTC | Pull the next 7 days of fixtures |
| `update-ratings` | daily 05:30 UTC | Recalculate team ratings |
| `generate-predictions` | daily 06:00 UTC | Run the model for upcoming fixtures |
| `sync-odds` | every 3h | Pull latest odds |
| `settle-results` | every 30 min on matchdays | Update scores and settle `results_log` |
| `sync-live` | every 1 min while any game is live | Pull live scores and events into `fixtures` / `match_events` |
| `draft-previews` | daily 07:00 UTC | Generate preview drafts for featured matches into `articles` (status = draft) |

## 8. Legal & responsible gambling (UK — required)

- Show an **18+** notice in the footer and on every page that shows odds.
- Put a **BeGambleAware.org** link and the National Gambling Helpline (0808 8020 133) in the footer and on `/responsible-gambling`.
- Never use language like "guaranteed", "sure win", "risk-free" or "fixed".
- If we ever add bookmaker affiliate links: label them clearly as ads/affiliate, check the operator holds a UK Gambling Commission licence, and follow CAP/ASA gambling advertising rules (no appeal to under-18s).
- Add a privacy policy and cookie consent before any analytics or ads go live (UK GDPR).

## 9. Roadmap

- [x] **Phase 0: setup.** Repo, Next.js + Tailwind, design tokens, layout shell (header, footer with 18+ notice)
- [x] **Phase 1: static UI.** Build all pages with mock data in `src/mocks/`
- [ ] **Phase 2: data.** Supabase schema, API-Football sync jobs, real fixtures
- [ ] **Phase 3: model v1.** Poisson model, tests, predictions written to the DB
- [ ] **Phase 4: value and accuracy.** Odds sync, value page, results settling, accuracy page
- [ ] **Phase 4b: live and news.** Live scores sync + `/live`, articles table + `/news` with preview drafts
- [ ] **Phase 5: launch.** SEO (match pages with schema.org `SportsEvent`), sitemap, Netlify deploy, domain
- [ ] **Later:** model v2/v3, email/Telegram daily picks, user accounts with saved matches, `/learn` content

## 10. Working with Claude

- Before you start a phase, propose a short plan and list the files you'll touch.
- When a decision in this file changes, update the file in the same PR.
- If something is unclear (league choice, a design call), ask. Don't guess.

## 11. Real data (Phase 2 — API-Football)

- Set `API_FOOTBALL_KEY` (and optionally `LIVE_REFRESH_SECONDS`) in `.env.local` locally and in Netlify environment variables.
- No key, or the API fails → the site falls back to `src/mocks` automatically and shows a "sample data" note. It never shows a broken page.
- `src/lib/api-football.ts`: the only place that calls the API. Server only. Every call is wrapped in `unstable_cache`; thrown errors are not cached.
- `src/lib/live-data.ts`: turns API responses into `Fixture` and `LiveMatch`. Model inputs come from the league table (home/away goals for/against) via `src/lib/model/ratings.ts`.
- League ids and season start months live in `src/config/leagues.ts`. Check them with `npm run check-api`.
- Request budget on the free plan (100/day): fixtures by date for 5 days (today refreshes every `LIVE_REFRESH_SECONDS`, default 1800), standings once per league every 12h, odds (Bet365, bookmaker 8) 1–3 pages per league every 12h. Do not add API calls per fixture (events, lineups, statistics) without moving to a paid plan.
- Not yet real: track record (`/accuracy`) and goal timelines. Track record needs Supabase to store picks before kick-off (Phase 3).

## 12. Prediction model v2 (Dixon-Coles)

- `src/lib/model/dixon-coles.ts`: time-weighted Dixon-Coles (attack, defence, home advantage, low-score correction rho), fitted by weighted maximum likelihood with a small prior. Unit tests recover known strengths from simulated leagues.
- Training data: Football-Data.co.uk CSVs (current + previous season) for Premier League (E0), La Liga (SP1), Serie A (I1), Bundesliga (D1). Free, no API-Football requests. Fitted once per league every 12h and cached.
- Odds for value: Football-Data `fixtures.csv`, Pinnacle first (sharpest), then market average, then Bet365. API-Football odds are only a fallback.
- Team names are matched between API-Football and Football-Data in `src/lib/team-names.ts`. If a team shows "Low" confidence unexpectedly, add an alias there.
- NPFL has no Football-Data file, so it still uses the league-table Poisson model.
- `npm run backtest` (scripts/backtest.ts → src/lib/backtest.ts): walk-forward test on the last two seasons + current, refitting weekly with only past data. Tests three time-decay values and keeps the best. Writes `src/data/backtest.json`, which the Accuracy page and home page read, and the site uses its `xi`. Re-run it every few weeks and commit the JSON.
- Judge the model by: log loss vs Pinnacle closing (the market benchmark), calibration, and closing line value (CLV) of value bets. ROI over a few hundred bets is noisy; CLV is the better signal. Never claim guaranteed profit anywhere on the site.
