import { ContentCards, PageHero, SiteShell } from "../components/site-shell";
import { insights } from "../site-content";

export default function InsightsPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="Insights"
        title="Notes for careful readers of research."
        description="Original research-literacy articles with links to their underlying methods and sources. These articles do not provide clinical advice."
      />
      <section className="interior-section">
        <ContentCards items={insights.map((article) => ({
          title: article.title,
          summary: article.summary,
          href: `/insights/${article.slug}`,
          status: article.category,
        }))} />
      </section>
    </SiteShell>
  );
}
