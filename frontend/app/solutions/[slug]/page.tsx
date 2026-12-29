import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageHero, SiteShell, StatusTag } from "../../components/site-shell";
import { solutions } from "../../site-content";

export function generateStaticParams() {
  return solutions.map(({ slug }) => ({ slug }));
}

export default async function SolutionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const solution = solutions.find((item) => item.slug === slug);
  if (!solution) notFound();

  return (
    <SiteShell>
      <PageHero eyebrow="Solution" title={solution.title} description={solution.summary} />
      <section className="interior-section">
        <div className="container detail-layout">
          <div className="detail-copy">
            <section><p className="eyebrow">The challenge</p><h2>{solution.problem}</h2></section>
            <section><p className="eyebrow">Evidentia approach</p><p>{solution.approach}</p></section>
            <section><p className="eyebrow">Example workflow</p><p>{solution.example}</p></section>
          </div>
          <aside className="detail-aside">
            <StatusTag>{solution.status}</StatusTag>
            <p>Research assistance only. Review the search strategy and source records yourself; summaries are not medical advice.</p>
            <Link className="button button-primary" href="/workspace">Open research workspace <ArrowRight size={15} /></Link>
            <Link className="text-link detail-back" href="/solutions">All solutions <ArrowRight size={14} /></Link>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
