"use client";
import { useState } from "react";
import type { Article, ArticleCategory } from "@/lib/types";
import { NewsCard } from "./NewsCard";

const CATS: ("All" | ArticleCategory)[] = ["All", "Preview", "Analysis", "Results", "Guide"];

export function NewsBoard({ articles, now }: { articles: Article[]; now: string }) {
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  return (
    <>
      <div className="chips" role="group" aria-label="Category" style={{ marginBottom: 18 }}>
        {CATS.map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="news-list" style={{ marginBottom: 56 }}>
        {articles.filter((a) => cat === "All" || a.category === cat).map((a) => <NewsCard key={a.slug} a={a} now={now} />)}
      </div>
    </>
  );
}
