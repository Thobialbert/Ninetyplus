# NinetyPlus Predictions

Football predictions from a transparent goals model, with value bets, live scores, news and a public track record.

Status: **Phase 1 complete**. Every page is built and uses sample data from `src/mocks/`. Phase 2 connects real data.

## Run it on your computer (Windows)

1. Install **Node.js LTS** from nodejs.org and **Git** from git-scm.com.
2. Unzip this folder, for example to `C:\Users\<you>\Project\ninetyplus`.
3. Open the folder in VS Code, then open a terminal (**Terminal → New Terminal**) and run:

   ```
   npm install
   npm run dev
   ```

4. Open http://localhost:3000 in your browser.

Other commands:

```
npm run build   # production build (must pass before deploying)
npm run test    # model tests
npm run lint    # code checks
```

## Put it on GitHub

1. On github.com create a new **empty** repository called `ninetyplus`. Don't add a README.
2. In the VS Code terminal, inside the project folder:

   ```
   git init
   git add .
   git commit -m "NinetyPlus Phase 1: all pages with sample data"
   git branch -M main
   git remote add origin https://github.com/<your-username>/ninetyplus.git
   git push -u origin main
   ```

## Go live on Netlify

1. On netlify.com choose **Add new site → Import an existing project → GitHub**, then pick `ninetyplus`.
2. Netlify reads `netlify.toml`, so the build settings fill themselves in. Click **Deploy**.
3. Your site gets a free `*.netlify.app` address. Every `git push` to `main` updates it automatically.

## Connect real football data (API-Football)

1. Get your key at dashboard.api-football.com → **Account → My Access**.
2. Open `.env.local` in the project folder (create it from `.env.example` if it's missing) and paste the key after `API_FOOTBALL_KEY=`. Save.
3. Check it: `npm run check-api`. You should see "Key works" and the five league names.
4. Restart the site: stop `npm run dev` with Ctrl + C, then run it again.
5. In Netlify: **Project configuration → Environment variables → Add a variable**. Add `API_FOOTBALL_KEY` with your key and `LIVE_REFRESH_SECONDS` with `1800`. Then **Deploys → Trigger deploy**.

Never commit `.env.local` or paste your key anywhere public. It's already in `.gitignore`.

## How the code is organised

See `CLAUDE.md`. It is the project brief that Claude Code reads before it changes anything.
