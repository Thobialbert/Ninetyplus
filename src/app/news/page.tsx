import type { Metadata } from "next";
import { NewsBoard } from "@/components/NewsBoard";
import { getArticles } from "@/lib/data";

export const metadata: Metadata = { title: "News", description: "Football previews, model analysis and results round-ups." };

export default async function NewsPage() {
  const articles = await getArticles();
  return (
    <div className="wrap">
      <div className="ph">
        <h1>News</h1>
        <p>Match previews, model analysis and results round-ups from across the leagues we cover.</p>
      </div>
      <NewsBoard articles={articles} />
    </div>
  );
}
