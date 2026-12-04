// Checks your API-Football key and league ids.
// Run with:  npm run check-api
// Uses 5 of your daily requests (the /status call is free).
const key = process.env.API_FOOTBALL_KEY?.trim();
if (!key) {
  console.error("\n✗ API_FOOTBALL_KEY not found. Create a file called .env.local in the project folder with:\n\n  API_FOOTBALL_KEY=your-key-here\n");
  process.exit(1);
}
const get = async (path) => {
  const res = await fetch("https://v3.football.api-sports.io" + path, { headers: { "x-apisports-key": key } });
  const data = await res.json();
  const errs = data.errors && Object.keys(data.errors).length ? data.errors : null;
  return { data, errs };
};

const status = await get("/status");
if (status.errs) {
  console.error("\n✗ The key was rejected:", JSON.stringify(status.errs));
  console.error("  Copy the key from dashboard.api-football.com → Account → My Access into .env.local.\n");
  process.exitCode = 1;
} else {
const s = status.data.response;
console.log(`\n✓ Key works. Plan: ${s.subscription?.plan}. Requests used today: ${s.requests?.current} of ${s.requests?.limit_day}.\n`);

const leagues = { pl: 39, ll: 140, sa: 135, bl: 78, np: 399 };
for (const [code, id] of Object.entries(leagues)) {
  const { data, errs } = await get(`/leagues?id=${id}`);
  if (errs) { console.log(`  ${code}  id ${id}: error ${JSON.stringify(errs)}`); continue; }
  const l = data.response[0];
  if (!l) { console.log(`  ${code}  id ${id}: not found — check the id in src/config/leagues.ts`); continue; }
  const current = l.seasons?.find((x) => x.current);
  console.log(`  ${code}  id ${id}: ${l.league.name} (${l.country.name}), current season ${current?.year ?? "?"}`);
}
console.log("\nIf a name above is wrong, change its apiId in src/config/leagues.ts.\n");
}
