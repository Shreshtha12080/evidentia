import { PageHero, SiteShell } from "../components/site-shell";

const principles = [
  { title: "Traceability", text: "Keep claims connected to their supporting source passages, so readers can inspect the evidence." },
  { title: "Honest uncertainty", text: "Show limitations and missing information instead of overstating what an abstract can establish." },
  { title: "Human review", text: "Let researchers approve the search set and examine records before requesting synthesis." },
];

export default function AboutPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="About Evidentia"
        title="Research should be easier to inspect."
        description="Evidentia is an independent student capstone project exploring how AI can support literature review while keeping evidence and uncertainty visible."
      />
      <section className="interior-section">
        <div className="container about-layout">
          <div className="about-mission">
            <p className="eyebrow">Mission</p>
            <h2>Make the path from question to source clearer.</h2>
            <p>The platform is designed for researchers, students, and clinicians who need help navigating public research literature. It supports research work; it does not make clinical decisions.</p>
          </div>
          <div className="principle-list">
            {principles.map((principle, index) => <article key={principle.title}>
              <span>0{index + 1}</span><div><h3>{principle.title}</h3><p>{principle.text}</p></div>
            </article>)}
          </div>
        </div>
        <div className="container team-card">
          <p className="eyebrow">Project lead</p>
          <h2>Shreshtha Srivastava</h2>
          <p>Student project lead</p>
        </div>
      </section>
    </SiteShell>
  );
}
