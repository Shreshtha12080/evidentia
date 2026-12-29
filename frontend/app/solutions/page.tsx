import { ContentCards, PageHero, SiteShell } from "../components/site-shell";
import { solutions } from "../site-content";

export default function SolutionsPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="Solutions"
        title="A more inspectable way through research."
        description="Explore the current literature-search workflow and the evidence tools planned around it. Each page makes clear what is available today."
      />
      <section className="interior-section">
        <div className="container interior-section-heading">
          <p className="eyebrow">Choose a research challenge</p>
          <h2>Start with the question you need to answer.</h2>
        </div>
        <ContentCards items={solutions.map((item) => ({
          title: item.title,
          summary: item.summary,
          href: `/solutions/${item.slug}`,
          status: item.status,
        }))} />
      </section>
    </SiteShell>
  );
}
