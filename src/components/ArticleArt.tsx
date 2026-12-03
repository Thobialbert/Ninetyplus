import type { Article } from "@/lib/types";
import { teams } from "@/mocks/teams";

/** Generated cover art for articles: club colours, pitch lines and the story's key number. */
export function ArticleArt({ a, className }: { a: Article; className?: string }) {
  const c1 = a.home ? teams[a.home].bg : "#0f5c33";
  const c2 = a.away ? teams[a.away].bg : "#12693b";
  return (
    <svg className={className} viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="600" height="300" fill={c1} />
      <polygon points="370,0 600,0 600,300 230,300" fill={c2} />
      <rect width="600" height="300" fill="#0B0F14" opacity=".55" />
      <g fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="3">
        <circle cx="300" cy="150" r="78" /><line x1="300" y1="-5" x2="300" y2="305" />
        <rect x="-10" y="70" width="96" height="160" /><rect x="514" y="70" width="96" height="160" />
      </g>
      <text x="300" y="172" textAnchor="middle" fontFamily="Inter Tight,sans-serif" fontWeight="800" fontSize="64" fill="#fff">{a.figure}</text>
    </svg>
  );
}
