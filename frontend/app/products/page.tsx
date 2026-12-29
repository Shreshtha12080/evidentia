import { ContentCards, PageHero, SiteShell } from "../components/site-shell";
import { products } from "../site-content";

export default function ProductsPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="Products"
        title="Tools built around the source."
        description="The research workspace is live. Other product concepts are labelled as planned so you can distinguish the current experience from the roadmap."
      />
      <section className="interior-section">
        <div className="container interior-section-heading">
          <p className="eyebrow">Product overview</p>
          <h2>One live workspace. A transparent roadmap.</h2>
        </div>
        <ContentCards items={products.map((item) => ({
          title: item.title,
          summary: item.summary,
          href: `/products/${item.slug}`,
          status: item.status,
        }))} />
        <div className="container comparison-wrap">
          <h2>Availability at a glance</h2>
          <div className="comparison-table" role="table" aria-label="Evidentia product availability">
            <div className="comparison-row comparison-head" role="row"><span role="columnheader">Product</span><span role="columnheader">Status</span><span role="columnheader">What it does</span></div>
            {products.map((item) => <div className="comparison-row" role="row" key={item.slug}><strong role="cell">{item.title}</strong><span role="cell">{item.status}</span><span role="cell">{item.summary}</span></div>)}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
