import { site } from "@/config/site";

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const edgePts = (e: number) => `${e >= 0 ? "+" : ""}${(e * 100).toFixed(1)} pts`;
export const odds2 = (o: number) => o.toFixed(2);
export const units = (u: number) => `${u >= 0 ? "+" : ""}${u.toFixed(1)}u`;

const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: site.timeZone });
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: site.timeZone });
const keyFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: site.timeZone });

export const dayLabel = (iso: string) => dayFmt.format(new Date(iso)).replace(",", "");
export const timeLabel = (iso: string) => timeFmt.format(new Date(iso));
export const whenLabel = (iso: string) => `${dayLabel(iso)}, ${timeLabel(iso)}`;
/** YYYY-MM-DD in UK time */
export const dayKey = (iso: string) => keyFmt.format(new Date(iso));

export function timeAgo(iso: string, nowIso: string): string {
  const mins = Math.round((new Date(nowIso).getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
