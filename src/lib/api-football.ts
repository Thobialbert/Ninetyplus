/**
 * API-Football client (server only — the key must never reach the browser).
 * Docs: https://www.api-football.com/documentation-v3
 *
 * Every call is cached with unstable_cache so visitors share one request.
 * Errors are thrown (and therefore NOT cached), so a temporary problem
 * doesn't stick around for hours.
 */
import { unstable_cache } from "next/cache";

const BASE = "https://v3.football.api-sports.io";

export const hasApiKey = () => Boolean(process.env.API_FOOTBALL_KEY?.trim());

export interface ApiResult<T> {
  response: T[];
  paging?: { current: number; total: number };
  errors?: unknown;
}

export async function apiGetRaw<T>(path: string, params: Record<string, string | number> = {}): Promise<ApiResult<T>> {
  const key = process.env.API_FOOTBALL_KEY?.trim();
  if (!key) throw new Error("API_FOOTBALL_KEY is not set");
  const url = new URL((process.env.API_FOOTBALL_BASE_URL || BASE) + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "x-apisports-key": key }, cache: "no-store" });
  if (!res.ok) throw new Error(`API-Football ${path} failed: HTTP ${res.status}`);
  const data = (await res.json()) as ApiResult<T>;
  const errs = data.errors;
  const hasErrors = Array.isArray(errs) ? errs.length > 0 : errs && typeof errs === "object" && Object.keys(errs).length > 0;
  if (hasErrors) throw new Error(`API-Football ${path} error: ${JSON.stringify(errs)}`);
  return data;
}

/** Cache any async loader for `seconds`, keyed by `key`. */
export function cached<A extends unknown[], R>(key: string, seconds: number, fn: (...args: A) => Promise<R>) {
  return unstable_cache(fn, ["api-football", key], { revalidate: seconds, tags: ["api-football"] });
}
