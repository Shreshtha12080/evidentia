import Link from "next/link";
import { ArrowRight, BookOpenCheck, BrainCircuit, FileSearch, GitCompareArrows, ShieldCheck, Sparkles } from "lucide-react";
import { PageHero, SiteShell, StatusTag } from "../components/site-shell";

const stages = [
  { title: "Question decomposition", text: "Draft PICO fields and a search strategy for review.", icon: BrainCircuit, status: "Available" },
  { title: "Literature search", text: "Retrieve public records and show their metadata and abstracts.", icon: FileSearch, status: "Available" },
  { title: "Evidence extraction", text: "Organise study details from approved abstracts.", icon: BookOpenCheck, status: "Needs Gemini setup" },
  { title: "Study comparison", text: "Review study context and potential differences.", icon: GitCompareArrows, status: "Needs Gemini setup" },
  { title: "Evidence validation", text: "Check candidate claims against exact source passages.", icon: ShieldCheck, status: "Needs Gemini setup" },
  { title: "Research report", text: "Present only claims that pass the source check.", icon: Sparkles, status: "Needs Gemini setup" },
];

export default function InnovationsPage() {
  return (
    <SiteShell>
      <PageHero
        eyebrow="Innovations"
        title="An evidence thread you can inspect."
        description="Evidentia separates retrieval, review, extraction, and reporting so researchers can see what has—and has not—been checked."
      />
      <section className="interior-section">
        <div className="container innovation-flow">
          {stages.map((stage, index) => {
            const Icon = stage.icon;
            return <article className="innovation-stage" key={stage.title}>
              <span className="innovation-number">0{index + 1}</span>
              <span className="innovation-icon"><Icon size={20} /></span>
              <div><h2>{stage.title}</h2><p>{stage.text}</p><StatusTag>{stage.status}</StatusTag></div>
            </article>;
          })}
        </div>
        <div className="container roadmap-card">
          <p className="eyebrow">Roadmap</p>
          <h2>Human review stays in the loop.</h2>
          <p>Conflict exploration, evidence mapping, and export are planned. They are not represented as working features until implemented and tested.</p>
          <Link className="text-link" href="/workspace">Visit the research workspace <ArrowRight size={14} /></Link>
        </div>
      </section>
    </SiteShell>
  );
}
