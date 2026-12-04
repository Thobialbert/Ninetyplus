import Link from "next/link";
import type { Article } from "@/lib/types";
import { ArticleArt } from "./ArticleArt";
import { leagues } from "@/config/leagues";
import { timeAgo } from "@/lib/format";

export function ArticleMeta({ a, now }: { a: Article; now: string }) {
  return (
    <div className="meta">
      <span className="cat">{a.category}</span>
      {a.league && <span>{leagues[a.league].name}</span>}
      <span>{timeAgo(a.publishedAt, now)}</span>
    </div>
  );
}

export function NewsCard({ a, now, lead, summary = true }: { a: Article; now: string; lead?: boolean; summary?: boolean }) {
  return (
    <Link className={`nc panel ${lead ? "lead" : ""}`} href={`/news/${a.slug}`}>
      <ArticleArt a={a} />
      <div className="tx">
        <ArticleMeta a={a} now={now} />
        <h3>{a.title}</h3>
        {summary && <p>{a.summary}</p>}
      </div>
    </Link>
  );
}
