import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleArt } from "@/components/ArticleArt";
import { ArticleMeta, NewsCard } from "@/components/NewsCard";
import { getArticle, getArticles, now } from "@/lib/data";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 600;

export async function generateStaticParams() {
  return (await getArticles()).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getArticle((await params).slug);
  return a ? { title: a.title, description: a.summary } : {};
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const a = await getArticle(slug);
  if (!a) notFound();
  const more = (await getArticles()).filter((x) => x.slug !== slug).slice(0, 3);
  const nowIso = await now();
  return (
    <div className="wrap">
      <article className="art">
        <Link className="back" href="/news" style={{ marginTop: 20 }}>← All news</Link>
        <ArticleMeta a={a} now={nowIso} />
        <h1>{a.title}</h1>
        <ArticleArt a={a} className="art-pic" />
        <div className="body">{a.body.map((p, i) => <p key={i}>{p}</p>)}</div>
        {a.fixtureId && <Link className="btn" href={`/match/${a.fixtureId}`}>See the full match prediction</Link>}
        <div className="more">
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>More news</h2>
          <div className="news-list">{more.map((x) => <NewsCard key={x.slug} a={x} now={nowIso} summary={false} />)}</div>
        </div>
      </article>
    </div>
  );
}
