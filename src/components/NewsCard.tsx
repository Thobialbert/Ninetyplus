import Link from "next/link";
import type { Article } from "@/lib/types";
import { ArticleArt } from "./ArticleArt";
import { leagues } from "@/mocks/teams";
import { timeAgo } from "@/lib/format";
import { MOCK_NOW } from "@/mocks/fixtures";

export function ArticleMeta({ a }: { a: Article }) {
  return (
    <div className="meta">
      <span className="cat">{a.category}</span>
      {a.league && <span>{leagues[a.league].name}</span>}
      <span>{timeAgo(a.publishedAt, MOCK_NOW)}</span>
    </div>
  );
}

export function NewsCard({ a, lead, summary = true }: { a: Article; lead?: boolean; summary?: boolean }) {
  return (
    <Link className={`nc panel ${lead ? "lead" : ""}`} href={`/news/${a.slug}`}>
      <ArticleArt a={a} />
      <div className="tx">
        <ArticleMeta a={a} />
        <h3>{a.title}</h3>
        {summary && <p>{a.summary}</p>}
      </div>
    </Link>
  );
}
