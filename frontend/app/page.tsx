"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  FileSearch,
  FileText,
  FlaskConical,
  GitCompareArrows,
  Layers3,
  Menu,
  Moon,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

const solutionLinks = [
  { title: "Literature review", copy: "Find and organise the studies that matter.", icon: FileSearch, href: "/solutions/literature-review" },
  { title: "Evidence synthesis", copy: "Connect findings with their original sources.", icon: Layers3, href: "/solutions/evidence-synthesis" },
  { title: "Contradiction detection", copy: "Understand where results diverge and why.", icon: GitCompareArrows, href: "/solutions/contradiction-detection" },
  { title: "Research gap discovery", copy: "See what the evidence has yet to answer.", icon: CircleHelp, href: "/solutions/research-gap-discovery" },
];

const productLinks = [
  { title: "Research Workspace", copy: "A guided path from question to evidence.", icon: FlaskConical, href: "/products/research-workspace" },
  { title: "Study Comparator", copy: "Review study details side by side.", icon: GitCompareArrows, href: "/products/study-comparator" },
  { title: "Evidence Map", copy: "Explore topics, years, and study designs.", icon: Network, href: "/products/evidence-map" },
  { title: "Report Builder", copy: "Shape clear, source-linked reports.", icon: FileText, href: "/products/report-builder" },
];

const siteSearchItems = [
  { title: "Literature review", detail: "Solution · Find and organise studies", href: "/solutions/literature-review" },
  { title: "Evidence synthesis", detail: "Solution · Connect findings to sources", href: "/solutions/evidence-synthesis" },
  { title: "Research workspace", detail: "Product · A guided evidence journey", href: "/workspace" },
  { title: "When studies disagree", detail: "Insight · Interpreting evidence", href: "/insights/when-studies-disagree" },
  { title: "What RAG means for research", detail: "Insight · How the technology works", href: "/insights/what-rag-means" },
  { title: "About Evidentia", detail: "Project · Mission and principles", href: "/about" },
];

const agents = [
  { number: "01", name: "Question", detail: "Shape the research question" },
  { number: "02", name: "Search", detail: "Find relevant literature" },
  { number: "03", name: "Extract", detail: "Capture study details" },
  { number: "04", name: "Compare", detail: "Surface patterns and conflicts" },
  { number: "05", name: "Validate", detail: "Check claims against passages" },
  { number: "06", name: "Report", detail: "Connect every claim to a source" },
];

const capabilities = [
  { icon: Search, title: "Question to search strategy", detail: "Turn a broad question into an editable PICO and search plan." },
  { icon: BookOpen, title: "Literature discovery", detail: "Find papers and narrow results by year and study type." },
  { icon: FileText, title: "Structured extraction", detail: "Review objectives, methods, results, and limitations." },
  { icon: GitCompareArrows, title: "Study comparison", detail: "See populations, interventions, and outcomes side by side." },
  { icon: AudioLines, title: "Conflict exploration", detail: "Explore where findings differ and possible reasons." },
  { icon: Network, title: "Research gaps", detail: "Spot questions current evidence leaves open." },
  { icon: ShieldCheck, title: "Claim-level citations", detail: "Trace a summary statement back to a paper passage." },
  { icon: Sparkles, title: "Confidence indicators", detail: "See a transparent indicator and why it was assigned." },
];

function Logo() {
  return (
    <Link className="brand" href="/" aria-label="Evidentia home">
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 34 34" fill="none">
          <path d="M5 25.5h8.2l4.3-7 3.2 4.5 3.1-5.3H29" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="7" cy="25.5" r="2" fill="currentColor" />
          <circle cx="17.5" cy="18.5" r="2" fill="currentColor" />
          <circle cx="29" cy="17.7" r="2" fill="currentColor" />
        </svg>
      </span>
      <span>evidentia<span className="brand-period">.</span></span>
    </Link>
  );
}

function Header() {
  const [openMenu, setOpenMenu] = useState<"solutions" | "products" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
  }, [darkMode]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        setOpenMenu(null);
        setMobileOpen(false);
      } else if (event.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
        setSearchOpen(false);
      }
    }
    function onPointerDown(event: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setOpenMenu(null);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, []);

  function toggleMenu(name: "solutions" | "products") {
    setOpenMenu((current) => (current === name ? null : name));
  }

  const matchingSearchItems = siteSearchItems.filter((item) =>
    `${item.title} ${item.detail}`.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-inner container">
        <Logo />
        <nav className="desktop-nav" aria-label="Main navigation">
          <button className={`nav-item ${openMenu === "solutions" ? "nav-active" : ""}`} onClick={() => toggleMenu("solutions")} aria-expanded={openMenu === "solutions"}>
            Solutions <ChevronDown size={14} />
          </button>
          <button className={`nav-item ${openMenu === "products" ? "nav-active" : ""}`} onClick={() => toggleMenu("products")} aria-expanded={openMenu === "products"}>
            Products <ChevronDown size={14} />
          </button>
          <Link className="nav-item" href="/innovations">Innovations</Link>
          <Link className="nav-item" href="/insights">Insights</Link>
          <Link className="nav-item" href="/about">About</Link>
          <Link className="nav-item" href="/careers">Careers</Link>
        </nav>
        <div className="header-actions">
          <button className="icon-button search-toggle" aria-label="Search Evidentia" aria-expanded={searchOpen} title="Search (Ctrl+K)" onClick={() => { setSearchOpen((value) => !value); setOpenMenu(null); }}>
            <Search size={17} />
          </button>
          <button className="icon-button theme-toggle" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setDarkMode((value) => !value)}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link className="button button-small button-primary header-cta" href="/workspace">Start research <ArrowUpRight size={15} /></Link>
          <button className="icon-button mobile-menu-button" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>
            {mobileOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
      {searchOpen && (
        <div className="site-search-backdrop" role="dialog" aria-modal="true" aria-label="Search Evidentia" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <div className="site-search-panel">
            <div className="site-search-input-wrap"><Search size={18} /><input autoFocus type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search solutions, products, and insights..." aria-label="Search site content" /><kbd>ESC</kbd><button className="icon-button search-close" aria-label="Close search" onClick={() => setSearchOpen(false)}><X size={18} /></button></div>
            <div className="site-search-results" aria-live="polite">
              <span className="search-results-label">{searchQuery ? "MATCHING CONTENT" : "SUGGESTED"}</span>
              {matchingSearchItems.length ? matchingSearchItems.map((item) => <a href={item.href} key={item.title} onClick={() => { setSearchOpen(false); setSearchQuery(""); }}><span><b>{item.title}</b><small>{item.detail}</small></span><ArrowUpRight size={15} /></a>) : <p className="search-empty">No matching pages or insights. Try a broader term.</p>}
            </div>
            <div className="site-search-hint"><span>Search across Evidentia</span><span><kbd>CTRL</kbd> + <kbd>K</kbd> to open <span className="hint-separator">·</span> <kbd>ESC</kbd> to close</span></div>
          </div>
        </div>
      )}
      {openMenu && (
        <div className="mega-wrap">
          <div className="mega-menu container">
            <div className="mega-intro">
              <span className="eyebrow">Explore {openMenu}</span>
              <h2>{openMenu === "solutions" ? "Make the evidence easier to work with." : "A workspace built around the source."}</h2>
              <Link href={openMenu === "solutions" ? "/solutions" : "/products"} className="text-link">See everything <ArrowRight size={15} /></Link>
            </div>
            <div className="mega-links">
              {(openMenu === "solutions" ? solutionLinks : productLinks).map((item) => {
                const Icon = item.icon;
                return (
                  <Link className="mega-link" href={item.href} key={item.title} onClick={() => setOpenMenu(null)}>
                    <span className="mega-icon"><Icon size={18} /></span>
                    <span><strong>{item.title}</strong><small>{item.copy}</small></span>
                    <ChevronRight className="mega-chevron" size={16} />
                  </Link>
                );
              })}
            </div>
            <div className="mega-note"><span className="note-line" /><p>Evidence is only useful when you can see where it came from.</p></div>
          </div>
        </div>
      )}
      {mobileOpen && (
        <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div className="mobile-menu-scroll">
            <div className="mobile-menu-group">
              <p>Explore</p>
              {[["Solutions", "/solutions"], ["Products", "/products"], ["Innovations", "/innovations"], ["Insights", "/insights"], ["About", "/about"], ["Careers", "/careers"]].map(([item, href]) => (
                <Link key={item} href={href} onClick={() => setMobileOpen(false)}>
                  {item}<ArrowUpRight size={16} />
                </Link>
              ))}
            </div>
            <div className="mobile-menu-bottom">
              <p>Research should be traceable, understandable, and open to review.</p>
              <Link className="button button-primary" href="/workspace" onClick={() => setMobileOpen(false)}>Start research <ArrowRight size={16} /></Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function HeroArtwork() {
  return (
    <div className="hero-art" role="img" aria-label="Original illustration of a researcher connecting study findings to source passages">
      <div className="art-glow" />
      <div className="art-grid" />
      <div className="art-page art-page-back"><span /><span /><span /><span /><span /></div>
      <div className="art-page art-page-front">
        <div className="art-page-top"><span>EVIDENCE VIEW</span><span className="art-page-dot" /></div>
        <div className="art-heading-line" />
        <div className="art-heading-line short" />
        <div className="art-chart">
          <div className="chart-y-labels"><span>1.0</span><span>0.8</span><span>0.6</span><span>0.4</span></div>
          <div className="chart-plot">
            <div className="chart-gridline g1" /><div className="chart-gridline g2" /><div className="chart-gridline g3" />
            <svg viewBox="0 0 220 104" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 20 C32 22 38 24 56 33 S92 40 112 56 S156 61 176 77 S202 84 216 91" stroke="#1b9b8a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M4 17 C30 20 40 24 56 30 S94 42 112 50 S154 65 176 70 S203 79 216 82" stroke="#82b8ac" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
              <circle cx="56" cy="33" r="3" fill="#1b9b8a" /><circle cx="112" cy="56" r="3" fill="#1b9b8a" /><circle cx="176" cy="77" r="3" fill="#1b9b8a" />
            </svg>
            <div className="chart-x-labels"><span>0</span><span>2</span><span>4</span><span>6 years</span></div>
          </div>
        </div>
        <div className="art-source"><span className="source-check"><Check size={10} /></span><span className="source-copy"><i /><i /><i /></span><span className="source-tag">SOURCE LINKED</span></div>
      </div>
      <div className="art-thread"><span className="thread-node" /><span className="thread-node" /><span className="thread-node" /></div>
      <div className="art-float float-claim"><span className="float-icon"><ShieldCheck size={15} /></span><span><b>Claim checked</b><small>Matched to source passage</small></span><Check className="float-check" size={14} /></div>
      <div className="art-float float-papers"><span className="paper-stack"><i /><i /><i /></span><span><b>Evidence, connected</b><small>Sources stay in view</small></span><ArrowUpRight className="float-arrow" size={14} /></div>
      <span className="art-caption"><span className="caption-dot" /> A clearer line from question to source</span>
    </div>
  );
}

function HomePage() {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [notice, setNotice] = useState("");

  function handleQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question.trim()) {
      setNotice("Add a research question to get started.");
      return;
    }
    sessionStorage.setItem("evidentia-research-question", question.trim());
    router.push("/workspace");
  }

  return (
    <>
      <Header />
      <main>
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-copy">
              <div className="hero-kicker"><span className="kicker-line" /> CLINICAL RESEARCH, MADE CLEARER</div>
              <h1>From research question to <em>traceable evidence.</em></h1>
              <p className="hero-description">Move through medical literature with a clearer view of what the evidence says, where it comes from, and what remains uncertain.</p>
              <form className="question-card" id="try-it" onSubmit={handleQuestion}>
                <label htmlFor="research-question">Start with a research question</label>
                <textarea id="research-question" value={question} onChange={(event) => { setQuestion(event.target.value); setNotice(""); }} placeholder="Does metformin reduce cancer risk in type 2 diabetes?" rows={2} />
                <div className="question-card-bottom">
                  <span><span className="privacy-dot" /> Research assistance, with sources in view</span>
                  <button type="submit" className="button button-primary">Start research <ArrowRight size={16} /></button>
                </div>
                {notice && <p className="form-notice" role="status">{notice}</p>}
              </form>
              <div className="hero-assurance"><span className="assurance-icon"><ShieldCheck size={15} /></span><span>Every answer should be open to inspection.</span><span className="assurance-divider" /><a href="#evidence-thread">See how it works <ArrowDown size={13} /></a></div>
            </div>
            <HeroArtwork />
          </div>
          <div className="hero-bottom container"><span>BUILT FOR PEOPLE WHO ASK BETTER QUESTIONS</span><div className="audience-list"><span>Clinical researchers</span><i /><span>Medical students</span><i /><span>Doctors</span></div></div>
        </section>

        <section className="pipeline-section section-pad" id="innovations">
          <div className="container">
            <div className="section-heading heading-split">
              <div><p className="eyebrow">A guided evidence journey</p><h2>Six focused steps.<br /><em>One connected thread.</em></h2></div>
              <p className="section-intro">Purpose-built agents work in sequence, with the evidence kept visible at every step. You stay in control of what moves forward.</p>
            </div>
            <div className="agent-flow">
              {agents.map((agent, index) => (
                <div className="agent-step" key={agent.number}>
                  <div className="agent-top"><span className={`agent-number ${index === 4 ? "agent-number-teal" : ""}`}>{agent.number}</span>{index < agents.length - 1 && <span className="agent-connector"><i /></span>}</div>
                  <h3>{agent.name}</h3><p>{agent.detail}</p>
                </div>
              ))}
            </div>
            <div className="pipeline-footnote"><span className="footnote-mark"><Check size={13} /></span><span>Designed for human review, not hands-off conclusions.</span><Link href="/about">Our principles <ArrowRight size={14} /></Link></div>
          </div>
        </section>

        <section className="capabilities-section section-pad" id="workspace">
          <div className="container">
            <div className="section-heading heading-center">
              <p className="eyebrow">Inside the research workspace</p>
              <h2>From scattered studies<br />to a <em>readable picture.</em></h2>
              <p className="section-intro">A practical set of tools for exploring a question without losing sight of its context or sources.</p>
            </div>
            <div className="capability-grid">
              {capabilities.map((item, index) => {
                const Icon = item.icon;
                return <article className="capability-card" key={item.title}>
                  <div className={`capability-icon cap-icon-${index}`}><Icon size={18} strokeWidth={1.8} /></div>
                  <span className="capability-number">0{index + 1}</span>
                  <h3>{item.title}</h3><p>{item.detail}</p>
                </article>;
              })}
            </div>
          </div>
        </section>

        <section className="sample-section section-pad" id="evidence-thread">
          <div className="container sample-layout">
            <div className="sample-copy">
              <p className="eyebrow">A glimpse of the output</p>
              <h2>Follow the <em>evidence thread.</em></h2>
              <p className="section-intro">A useful summary is more than a conclusion. It shows you how a finding connects to a study—and where the study leaves room for doubt.</p>
              <a className="text-link" href="#try-it">Bring your own question <ArrowRight size={15} /></a>
              <div className="sample-disclaimer"><span className="disclaimer-star">*</span><span>Interface illustration only. No clinical finding or study result is being presented.</span></div>
            </div>
            <div className="report-card" aria-label="Illustrative sample report interface, not a real evidence report">
              <div className="report-card-top"><div><span className="report-overline">RESEARCH QUESTION</span><p>How does a researcher trace a claim to its source?</p></div><span className="sample-label"><span /> SAMPLE VIEW</span></div>
              <div className="report-status"><span className="report-status-icon"><Sparkles size={14} /></span><span>Evidence summary <small>Illustrative interface · No real findings</small></span><span className="status-pill">IN REVIEW</span></div>
              <div className="report-body">
                <div className="report-section-heading"><span>01</span><b>What the evidence says</b><span className="report-lines"><i /><i /></span></div>
                <div className="report-claim"><span className="claim-thread"><i /><i /><i /></span><p>This is where a carefully qualified statement would appear, with its source passage one click away.</p><span className="citation-chip"><BookOpen size={11} /> PMID: —</span></div>
                <div className="report-section-heading report-heading-lower"><span>02</span><b>What needs a closer look</b><span className="report-lines"><i /><i /></span></div>
                <div className="report-note"><span className="note-icon"><CircleHelp size={13} /></span><span>No conclusion shown. A real report requires retrieved, checked evidence.</span></div>
              </div>
              <div className="report-footer"><span><span className="report-footer-dot" /> Sources stay attached to each claim</span><span>Illustrative only</span></div>
            </div>
          </div>
        </section>

        <section className="solutions-section section-pad" id="solutions">
          <div className="container">
            <div className="section-heading heading-split">
              <div><p className="eyebrow">Explore what you can do</p><h2>Start with the challenge<br /><em>in front of you.</em></h2></div>
              <Link className="text-link section-heading-link" href="/solutions">Explore all solutions <ArrowRight size={15} /></Link>
            </div>
            <div className="solution-grid">
              {solutionLinks.map((item, index) => {
                const Icon = item.icon;
                return <Link className="solution-card" href={item.href} key={item.title}>
                  <span className={`solution-index solution-index-${index}`}>0{index + 1}</span>
                  <span className="solution-icon"><Icon size={19} /></span>
                  <h3>{item.title}</h3><p>{item.copy}</p>
                  <span className="solution-arrow"><ArrowUpRight size={17} /></span>
                </Link>;
              })}
            </div>
          </div>
        </section>

        <section className="research-gallery-section section-pad" aria-labelledby="research-gallery-title">
          <div className="container">
            <div className="section-heading heading-split research-gallery-heading">
              <div><p className="eyebrow">Research in context</p><h2 id="research-gallery-title">People, tools, <em>and evidence.</em></h2></div>
              <p className="research-gallery-note">Illustrative photography only. These images do not represent study results, partners, or Evidentia team members.</p>
            </div>
            <div className="research-gallery-grid">
              <article className="research-gallery-card">
                <div className="research-gallery-image"><Image src="/images/clinician-digital.jpg" alt="Clinician using a mobile device" width={960} height={640} sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw" /></div>
                <div className="research-gallery-caption"><span>01</span><p>Questions begin with people and the care they need to understand.</p></div>
              </article>
              <article className="research-gallery-card">
                <div className="research-gallery-image"><Image src="/images/research-lab.jpg" alt="Laboratory glassware arranged on a research bench" width={960} height={640} sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw" /></div>
                <div className="research-gallery-caption"><span>02</span><p>Methods and context matter when reading across research.</p></div>
              </article>
              <article className="research-gallery-card">
                <div className="research-gallery-image"><Image src="/images/clinical-workspace.jpg" alt="Stethoscope beside a laptop used for clinical work" width={960} height={640} sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw" /></div>
                <div className="research-gallery-caption"><span>03</span><p>Evidence is a starting point for careful human review.</p></div>
              </article>
            </div>
            <p className="research-gallery-credit">Illustrative photos from <a href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash, under its free-use license</a>.</p>
          </div>
        </section>

        <section className="insights-section section-pad" id="insights">
          <div className="container">
            <div className="insights-heading"><div><p className="eyebrow">Notes on the evidence</p><h2>For the curious <em>reader.</em></h2></div><Link className="text-link" href="/insights">More perspectives <ArrowRight size={15} /></Link></div>
            <div className="insight-grid">
              <Link className="insight-card insight-card-featured" href="/insights/reading-systematic-reviews">
                <div className="insight-art insight-art-review"><div className="mini-paper"><i /><i /><i /><b /></div><div className="mini-paper mini-paper-side"><i /><i /><i /></div><span className="art-orbit orbit-a" /><span className="art-orbit orbit-b" /></div>
                <div className="insight-meta"><span>READING THE EVIDENCE</span><span>6 MIN READ</span></div>
                <h3>Reading a systematic review: what to look for beyond the abstract</h3><span className="insight-read">Explore the idea <ArrowRight size={14} /></span>
              </Link>
              <Link className="insight-card" href="/insights/when-studies-disagree">
                <div className="insight-art insight-art-conflict"><div className="conflict-line conflict-line-one"><i /><i /><i /><i /></div><div className="conflict-line conflict-line-two"><i /><i /><i /><i /></div><span className="conflict-center" /></div>
                <div className="insight-meta"><span>INTERPRETING STUDIES</span><span>5 MIN READ</span></div>
                <h3>When studies disagree, the differences matter</h3><span className="insight-read">Explore the idea <ArrowRight size={14} /></span>
              </Link>
              <Link className="insight-card" href="/insights/what-rag-means">
                <div className="insight-art insight-art-rag"><div className="rag-node node-a"><FileText size={13} /></div><div className="rag-node node-b"><Search size={14} /></div><div className="rag-node node-c"><Sparkles size={13} /></div><div className="rag-link rag-link-a" /><div className="rag-link rag-link-b" /><div className="rag-link rag-link-c" /></div>
                <div className="insight-meta"><span>HOW IT WORKS</span><span>4 MIN READ</span></div>
                <h3>What retrieval-augmented generation means for research</h3><span className="insight-read">Explore the idea <ArrowRight size={14} /></span>
              </Link>
            </div>
          </div>
        </section>

        <section className="closing-section">
          <div className="container closing-inner"><div className="closing-mark"><Logo /></div><div className="closing-copy"><p className="eyebrow">A more considered way through the literature</p><h2>Good questions deserve<br /><em>traceable answers.</em></h2></div><Link className="button button-light" href="/workspace">Start with a question <ArrowRight size={16} /></Link><div className="closing-orbit closing-orbit-one" /><div className="closing-orbit closing-orbit-two" /></div>
        </section>
      </main>
      <footer className="site-footer" id="footer">
        <div className="container footer-main">
          <div className="footer-brand" id="about"><Logo /><p>A clearer path through medical evidence. Built to keep the source in view.</p><a className="footer-contact" href="https://github.com/Shreshtha12080/evidentia" target="_blank" rel="noreferrer">View the project <ArrowUpRight size={14} /></a></div>
          <div className="footer-links-col"><span className="footer-heading">EXPLORE</span><Link href="/solutions">Solutions</Link><Link href="/products">Products</Link><Link href="/innovations">Innovations</Link><Link href="/insights">Insights</Link></div>
          <div className="footer-links-col"><span className="footer-heading">EVIDENTIA</span><Link href="/about">About the project</Link><Link href="/careers">Careers & collaborators</Link><Link href="/workspace">Research workspace</Link></div>
          <div className="footer-note"><span className="footer-heading">OUR COMMITMENT</span><div className="footer-note-mark"><ShieldCheck size={17} /></div><p>Research assistance only.<br /><strong>Not medical advice.</strong></p><span className="footer-source-note">Designed around public research sources.</span></div>
        </div>
        <div className="container footer-bottom"><span>© 2026 Evidentia. An independent student capstone project.</span><span>Thoughtful research. Transparent evidence.</span></div>
      </footer>
    </>
  );
}

export default function Page() {
  return <HomePage />;
}
