import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { PageHero, SiteShell } from "../../components/site-shell";
import { insights } from "../../site-content";

export function generateStaticParams() {
  return insights.map(({ slug }) => ({ slug }));
}

export default async function InsightArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = insights.find((item) => item.slug === slug);
  if (!article) notFound();

  return (
    <SiteShell>
      <PageHero eyebrow={article.category} title={article.title} description={article.summary} />
      <article className="container insight-article">
        <div className="article-content">
          {article.sections.map((section) => <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>)}
          <p className="article-disclaimer">Research assistance only—not medical advice, diagnosis, or treatment guidance.</p>
        </div>
        <aside className="article-sources">
          <p className="eyebrow">Sources and further reading</p>
          {article.sources.map((source) => <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>{source.label}<ExternalLink size={14} /></a>)}
          <Link className="text-link" href="/insights"><ArrowLeft size={14} /> All insights</Link>
        </aside>
      </article>
    </SiteShell>
  );
}
