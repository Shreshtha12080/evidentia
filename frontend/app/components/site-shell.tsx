import Link from "next/link";
import { ArrowRight, ArrowUpRight, Menu, ShieldCheck } from "lucide-react";

const navigation = [
  { label: "Solutions", href: "/solutions" },
  { label: "Products", href: "/products" },
  { label: "Innovations", href: "/innovations" },
  { label: "Insights", href: "/insights" },
  { label: "About", href: "/about" },
  { label: "Careers", href: "/careers" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="interior-page">
      <header className="interior-header">
        <div className="interior-header-inner">
          <Link className="brand" href="/" aria-label="Evidentia home">
            <span className="brand-mark" aria-hidden="true">e</span>
            <span>evidentia<span className="brand-period">.</span></span>
          </Link>
          <nav className="interior-nav" aria-label="Main navigation">
            {navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          </nav>
          <Link className="button button-small button-primary interior-cta" href="/workspace">Research workspace <ArrowUpRight size={14} /></Link>
          <details className="interior-mobile-nav">
            <summary aria-label="Open navigation menu"><Menu size={20} /></summary>
            <nav aria-label="Mobile navigation">
              {navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
              <Link href="/workspace">Research workspace</Link>
            </nav>
          </details>
        </div>
      </header>
      <main className="interior-main">{children}</main>
      <footer className="interior-footer">
        <div className="interior-footer-inner">
          <div>
            <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">e</span><span>evidentia<span className="brand-period">.</span></span></Link>
            <p>Research assistance only. Not medical advice.</p>
          </div>
          <div className="interior-footer-links">
            {navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            <Link href="/workspace">Workspace</Link>
          </div>
          <Link className="text-link" href="/workspace">Start research <ArrowRight size={14} /></Link>
        </div>
        <div className="interior-footer-bottom"><ShieldCheck size={14} /> Public literature discovery. Claims require human review.</div>
      </footer>
    </div>
  );
}

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="interior-hero">
      <div className="container">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  );
}

export function ContentCards({ items }: { items: { title: string; summary: string; href: string; status?: string }[] }) {
  return (
    <div className="container interior-card-grid">
      {items.map((item) => (
        <Link className="interior-card" href={item.href} key={item.title}>
          {item.status && <span className="content-status">{item.status}</span>}
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
          <span className="text-link">Explore <ArrowRight size={14} /></span>
        </Link>
      ))}
    </div>
  );
}

export function StatusTag({ children }: { children: React.ReactNode }) {
  return <span className="content-status">{children}</span>;
}
