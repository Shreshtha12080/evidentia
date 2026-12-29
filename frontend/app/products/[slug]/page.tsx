import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageHero, SiteShell, StatusTag } from "../../components/site-shell";
import { products } from "../../site-content";

export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();
  const planned = product.status === "Planned";

  return (
    <SiteShell>
      <PageHero eyebrow="Product" title={product.title} description={product.summary} />
      <section className="interior-section">
        <div className="container detail-layout">
          <div className="detail-copy">
            <section><p className="eyebrow">The need</p><h2>{product.problem}</h2></section>
            <section><p className="eyebrow">Product approach</p><p>{product.approach}</p></section>
            <section><p className="eyebrow">Example use</p><p>{product.example}</p></section>
          </div>
          <aside className="detail-aside">
            <StatusTag>{product.status}</StatusTag>
            {planned && <p>This product is a roadmap concept, not a feature currently available in the live workspace.</p>}
            {!planned && <p>Search results come from public literature records. Review and approve papers before requesting synthesis.</p>}
            <Link className="button button-primary" href="/workspace">Open research workspace <ArrowRight size={15} /></Link>
            <Link className="text-link detail-back" href="/products">All products <ArrowRight size={14} /></Link>
          </aside>
        </div>
      </section>
    </SiteShell>
  );
}
