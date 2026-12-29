import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero, SiteShell } from "../components/site-shell";

export default function CareersPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="Careers and collaboration"
        title="A student capstone, open to thoughtful collaboration."
        description="Evidentia is an independent student project. There are no open roles at this time."
      />
      <section className="interior-section">
        <div className="container careers-card">
          <p className="eyebrow">Current status</p>
          <h2>No open positions</h2>
          <p>Researchers, educators, and developers interested in evidence transparency are welcome to explore the project and share feedback through the public repository.</p>
          <a className="button button-primary" href="https://github.com/Shreshtha12080/evidentia" target="_blank" rel="noreferrer">View the project on GitHub <ArrowRight size={15} /></a>
          <Link className="text-link" href="/about">About the project <ArrowRight size={14} /></Link>
        </div>
      </section>
    </SiteShell>
  );
}
