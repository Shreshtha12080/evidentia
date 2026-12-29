"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  ExternalLink,
  FileSearch,
  FlaskConical,
  LoaderCircle,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Paper = {
  source_id: string;
  pmid: string | null;
  pmcid: string | null;
  title: string;
  authors: string;
  journal: string;
  year: string;
  study_type: string;
  source_database?: string;
  abstract: string;
  url: string;
};

type PICO = { population: string; intervention: string; comparison: string; outcome: string };
type AgentStatus = "waiting" | "running" | "complete" | "error";
type Agent = { name: string; detail: string; output?: string; status: AgentStatus; duration?: string };
type Claim = { text: string; source_id: string; passage: string; confidence: string; reason: string };
type Report = { summary: string; claims: Claim[]; limitations: string[]; gaps: string[] };
type SavedProject = { question: string; savedAt: string };
type ApiConfiguration = { gemini_configured: boolean; provider: string; model: string; setup_instruction: string };

const API_BASE = "/api/backend";
const initialAgents: Agent[] = [
  { name: "Question decomposition", detail: "Building an editable PICO and search plan", status: "waiting" },
  { name: "Literature search", detail: "Searching Europe PMC for real records", status: "waiting" },
  { name: "Evidence extraction", detail: "Reading abstracts and study details", status: "waiting" },
  { name: "Study comparison", detail: "Looking for agreement and differences", status: "waiting" },
  { name: "Evidence validation", detail: "Checking every claim against a source", status: "waiting" },
  { name: "Research report", detail: "Preparing a source-linked synthesis", status: "waiting" },
];

function updateAgent(agents: Agent[], name: string, status: AgentStatus, duration?: string, output?: string): Agent[] {
  const index = agents.findIndex((agent) => agent.name.toLowerCase() === name.toLowerCase());
  if (index < 0) return agents;
  return agents.map((agent, itemIndex) => itemIndex === index ? { ...agent, status, duration, output: output ?? agent.output } : agent);
}

async function consumeEvents(
  response: Response,
  onEvent: (type: string, data: Record<string, unknown>) => void,
) {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { detail?: string } | null;
    throw new Error(body?.detail ?? `Request failed (${response.status}).`);
  }
  if (!response.body) throw new Error("The server did not start a streaming response.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  const readFrames = (final = false) => {
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = final ? "" : frames.pop() ?? "";
    for (const frame of frames) {
      const event = frame.split(/\r?\n/).find((line) => line.startsWith("event:"))?.slice(6).trim() ?? "message";
      const payload = frame.split(/\r?\n/).find((line) => line.startsWith("data:"))?.slice(5).trim();
      if (!payload) continue;
      try {
        onEvent(event, JSON.parse(payload) as Record<string, unknown>);
      } catch {
        onEvent("error", { message: "The server returned an unreadable event." });
      }
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    readFrames();
  }
  buffer += decoder.decode();
  readFrames(true);
}

function labelForStatus(status: AgentStatus) {
  if (status === "complete") return "Complete";
  if (status === "running") return "In progress";
  if (status === "error") return "Needs attention";
  return "Waiting";
}

export default function WorkspacePage() {
  const [question, setQuestion] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [pico, setPico] = useState<PICO>({ population: "", intervention: "", comparison: "", outcome: "" });
  const [agents, setAgents] = useState<Agent[]>(initialAgents);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [report, setReport] = useState<Report | null>(null);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [searchId, setSearchId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [activePane, setActivePane] = useState<"report" | "sources">("report");
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [configuration, setConfiguration] = useState<ApiConfiguration | null>(null);
  const [yearFilter, setYearFilter] = useState("");
  const [studyTypeFilter, setStudyTypeFilter] = useState("");

  const startSearch = useCallback(async (nextQuestion: string, nextQuery?: string, nextPico?: PICO) => {
    if (!nextQuestion.trim()) {
      setError("Enter a research question before searching.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    setReport(null);
    setPapers([]);
    setIncluded(new Set());
    setSelectedSource(null);
    setYearFilter("");
    setStudyTypeFilter("");
    setAgents(initialAgents.map((agent, index) => index === 0 ? { ...agent, status: "running" } : agent));
    try {
      const response = await fetch(`${API_BASE}/api/research/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: nextQuestion.trim(),
          search_query: [nextQuery?.trim(), ...Object.values(nextPico ?? {}).filter((value) => value && !value.startsWith("Not specified"))].filter(Boolean).join(" ") || null,
        }),
      });
      await consumeEvents(response, (type, data) => {
        if (type === "agent") {
          setAgents((current) => updateAgent(current, String(data.name ?? ""), data.status as AgentStatus, typeof data.duration === "string" ? data.duration : undefined, typeof data.output === "string" ? data.output : undefined));
        } else if (type === "pico") {
          setPico(data.pico as PICO);
          setSearchQuery(String(data.search_query ?? ""));
        } else if (type === "sources") {
          const found = data.papers as Paper[];
          setPapers(found);
          setIncluded(new Set(found.map((paper) => paper.source_id)));
          setSearchId(String(data.search_id ?? ""));
          setNotice(found.length
            ? `${found.length} records retrieved. Review and approve the papers before synthesis.`
            : "No matching records were found. Try editing the search terms.");
          if (found.length) {
            let previousProjects: SavedProject[] = [];
            try {
              const stored = JSON.parse(localStorage.getItem("evidentia-saved-projects") ?? "[]") as SavedProject[];
              if (Array.isArray(stored)) previousProjects = stored;
            } catch {
              setNotice("Search results are ready, but saved project history could not be read.");
            }
            const nextSaved = [{ question: nextQuestion.trim(), savedAt: new Date().toISOString() }, ...previousProjects.filter((item) => item.question !== nextQuestion.trim())].slice(0, 8);
            setSavedProjects(nextSaved);
            localStorage.setItem("evidentia-saved-projects", JSON.stringify(nextSaved));
          }
        } else if (type === "error") {
          setError(String(data.message ?? "Search failed."));
        }
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not connect to the research service.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const stored = JSON.parse(localStorage.getItem("evidentia-saved-projects") ?? "[]") as SavedProject[];
        if (Array.isArray(stored)) setSavedProjects(stored);
      } catch {
        setNotice("Saved project history could not be loaded.");
      }
    });
    void fetch(`${API_BASE}/api/configuration`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check AI configuration.");
        setConfiguration(await response.json() as ApiConfiguration);
      })
      .catch(() => {
        setConfiguration(null);
      });
    const savedQuestion = sessionStorage.getItem("evidentia-research-question") ?? "";
    if (!savedQuestion) return;
    sessionStorage.removeItem("evidentia-research-question");
    queueMicrotask(() => {
      setQuestion(savedQuestion);
      void startSearch(savedQuestion);
    });
  }, [startSearch]);

  const synthesize = async () => {
    const approvedIds = visiblePapers.filter((paper) => included.has(paper.source_id)).map((paper) => paper.source_id);
    if (!searchId || approvedIds.length === 0) {
      setError("Include at least one paper before requesting synthesis.");
      return;
    }
    setBusy(true);
    setError("");
    setReport(null);
    setAgents((current) => current.map((agent, index) => index < 2
      ? { ...agent, status: "complete" }
      : { ...agent, status: index === 2 ? "running" : "waiting" }));
    try {
      const response = await fetch(`${API_BASE}/api/research/synthesize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ search_id: searchId, included_source_ids: approvedIds }),
      });
      await consumeEvents(response, (type, data) => {
        if (type === "agent") {
          setAgents((current) => updateAgent(current, String(data.name ?? ""), data.status as AgentStatus, typeof data.duration === "string" ? data.duration : undefined, typeof data.output === "string" ? data.output : undefined));
        } else if (type === "report") {
          setReport(data.report as Report);
          setAgents((current) => current.map((agent) => ({ ...agent, status: "complete" })));
          setNotice("Synthesis complete. Claims are limited to verified passages in the retrieved abstracts.");
          setActivePane("report");
        } else if (type === "error") {
          setError(String(data.message ?? "Synthesis could not be completed."));
        }
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not connect to the research service.");
    } finally {
      setBusy(false);
    }
  };

  const activePaper = papers.find((paper) => paper.source_id === selectedSource) ?? null;
  const studyTypes = Array.from(new Set(papers.map((paper) => paper.study_type).filter(Boolean))).sort();
  const visiblePapers = papers.filter((paper) =>
    (!yearFilter || paper.year === yearFilter) &&
    (!studyTypeFilter || paper.study_type === studyTypeFilter),
  );
  const visibleIncludedCount = visiblePapers.filter((paper) => included.has(paper.source_id)).length;

  const submitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void startSearch(question, searchQuery, pico);
  };

  const togglePaper = (sourceId: string) => {
    setIncluded((current) => {
      const next = new Set(current);
      if (next.has(sourceId)) next.delete(sourceId);
      else next.add(sourceId);
      return next;
    });
  };

  return (
    <main className="workspace-page">
      <header className="workspace-header">
        <Link className="workspace-brand" href="/" aria-label="Back to Evidentia home">
          <span className="workspace-brand-mark">e</span><span>evidentia<span className="workspace-brand-dot">.</span></span>
        </Link>
        <div className="workspace-header-center"><FlaskConical size={16} /><span>Research Workspace</span><span className="workspace-header-divider" /><span className="workspace-project-name">{question || "New research project"}</span></div>
        <Link className="workspace-back" href="/"><ArrowLeft size={15} /><span>Home</span></Link>
      </header>

      <div className="workspace-layout">
        <aside className="workspace-sidebar">
          <Link className="workspace-new-project" href="/workspace"><span>+</span> New project</Link>
          <div className="workspace-sidebar-section">
            <p className="workspace-side-label">YOUR PROJECTS</p>
            {savedProjects.length ? savedProjects.map((project) => (
              <button className={`saved-project ${project.question === question ? "saved-project-active" : ""}`} key={project.savedAt + project.question} onClick={() => { setQuestion(project.question); void startSearch(project.question); }}>
                <FileSearch size={15} /><span>{project.question}</span>
              </button>
            )) : <p className="empty-projects">Your reviewed projects will appear here.</p>}
          </div>
          <div className="workspace-sidebar-note"><ShieldCheck size={16} /><p>Research assistance only.<br /><strong>Not medical advice.</strong></p></div>
        </aside>

        <section className="workspace-main">
          <div className="workspace-mobile-tabs" role="tablist" aria-label="Workspace panels">
            <button role="tab" aria-selected={activePane === "report"} onClick={() => setActivePane("report")}>Research</button>
            <button role="tab" aria-selected={activePane === "sources"} onClick={() => setActivePane("sources")}>Sources {papers.length > 0 && <span>{papers.length}</span>}</button>
          </div>
          <div className="workspace-title-row">
            <div><p className="workspace-eyebrow">EVIDENCE WORKSPACE</p><h1>Research, with the source in view.</h1></div>
            <span className="workspace-live-label"><span /> PUBLIC LITERATURE SEARCH</span>
          </div>
          <form className="workspace-question-form" onSubmit={submitQuestion}>
            <label htmlFor="workspace-question">Research question</label>
            <textarea id="workspace-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="e.g. Does metformin reduce cancer risk in type 2 diabetes?" rows={2} />
            <div className="workspace-form-bottom"><span>Searches Europe PMC public records. Results may include abstracts only.</span><button className="button button-primary" disabled={busy} type="submit">{busy ? <LoaderCircle className="spin" size={15} /> : <Search size={15} />}{busy ? "Searching…" : "Search literature"}</button></div>
          </form>

          <details className="strategy-panel" open={papers.length === 0}>
            <summary><span><Sparkles size={15} /> Editable search strategy</span><ChevronDown size={15} /></summary>
            <div className="strategy-content">
              <div className="pico-grid">
                {(["population", "intervention", "comparison", "outcome"] as const).map((field) => (
                  <label key={field}><span>{field.toUpperCase()}</span><input value={pico[field]} onChange={(event) => setPico((current) => ({ ...current, [field]: event.target.value }))} placeholder="Generated from your question" /></label>
                ))}
              </div>
              <label className="query-label" htmlFor="search-query">Search terms (keywords / MeSH) <span>Editable before searching</span></label>
              <input id="search-query" className="query-input" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Keywords and synonyms…" />
            </div>
          </details>

          {configuration && !configuration.gemini_configured && <div className="workspace-config-notice" role="status"><CircleHelp size={15} /><span><strong>AI synthesis needs setup.</strong> Add GEMINI_API_KEY to backend/.env. Public literature search works without it.</span></div>}
          {error && <div className="workspace-alert" role="alert"><CircleHelp size={17} /><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button></div>}
          {notice && !error && <div className="workspace-notice" role="status"><CheckCircle2 size={16} /><span>{notice}</span></div>}

          <section className="agent-panel" aria-label="Research agent progress">
            <div className="agent-panel-heading"><div><p className="workspace-eyebrow">RESEARCH PIPELINE</p><h2>Six steps, one evidence thread.</h2></div><span className="agent-panel-status">{busy ? <><LoaderCircle className="spin" size={13} /> WORKING</> : papers.length ? "SEARCH READY" : "READY WHEN YOU ARE"}</span></div>
            <div className="workspace-agent-list">
              {agents.map((agent, index) => (
                <div className={`workspace-agent agent-${agent.status}`} key={agent.name}>
                  <span className="workspace-agent-icon">{agent.status === "complete" ? <Check size={14} /> : agent.status === "running" ? <LoaderCircle className="spin" size={14} /> : <span>{String(index + 1).padStart(2, "0")}</span>}</span>
                  <span className="workspace-agent-copy"><strong>{agent.name}</strong><small>{agent.output || agent.detail}</small></span>
                  <span className="workspace-agent-state">{agent.duration ?? labelForStatus(agent.status)}</span>
                </div>
              ))}
            </div>
          </section>

          <div className="research-results">
            {papers.length > 0 && (
              <section className={`paper-review-panel ${activePane === "sources" ? "mobile-pane-active" : ""}`}>
                <div className="results-heading"><div><p className="workspace-eyebrow">HUMAN REVIEW BEFORE SYNTHESIS</p><h2>Review retrieved studies</h2></div><span>{visibleIncludedCount} of {visiblePapers.length} visible · {papers.length} total</span></div>
                <p className="review-instruction">Remove irrelevant or weak matches. Only the papers you include will be used in synthesis.</p>
                <div className="paper-filters">
                  <label>Year <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="">All years</option>{Array.from(new Set(papers.map((paper) => paper.year).filter(Boolean))).sort((a, b) => Number(b) - Number(a)).map((year) => <option value={year} key={year}>{year}</option>)}</select></label>
                  <label>Study type <select value={studyTypeFilter} onChange={(event) => setStudyTypeFilter(event.target.value)}><option value="">All study types</option>{studyTypes.map((type) => <option value={type} key={type}>{type}</option>)}</select></label>
                </div>
                <div className="paper-list">
                  {visiblePapers.map((paper) => {
                    const checked = included.has(paper.source_id);
                    return <article className={`paper-card ${checked ? "" : "paper-excluded"}`} key={paper.source_id}>
                      <label className="paper-check"><input type="checkbox" checked={checked} onChange={() => togglePaper(paper.source_id)} aria-label={`${checked ? "Exclude" : "Include"} ${paper.title}`} /><span>{checked && <Check size={12} />}</span></label>
                      <div className="paper-card-content">
                        <div className="paper-meta"><span>{paper.year || "Year unavailable"}</span><i />{paper.study_type && <><span>{paper.study_type}</span><i /></>}<span>{paper.journal || "Journal unavailable"}</span><i /><span>{paper.source_database || "Literature source"}</span></div>
                        <h3>{paper.title}</h3><p className="paper-authors">{paper.authors}</p>
                        {paper.abstract ? <p className="paper-abstract">{paper.abstract.length > 420 ? `${paper.abstract.slice(0, 420)}…` : paper.abstract}</p> : <p className="paper-abstract paper-no-abstract">Abstract unavailable. This record cannot support an abstract-level synthesis.</p>}
                        <div className="paper-card-footer"><button className="source-open-button" onClick={() => { setSelectedSource(paper.source_id); setActivePane("sources"); }}><BookOpen size={13} /> Inspect source passage</button><a href={paper.url} target="_blank" rel="noreferrer">Open record <ExternalLink size={12} /></a></div>
                      </div>
                    </article>;
                  })}
                </div>
                {!visiblePapers.length && <p className="no-filter-matches">No retrieved records match these filters. Adjust the year or study type.</p>}
                <button className="button button-primary approve-button" disabled={busy || visibleIncludedCount === 0} onClick={() => void synthesize()}><CheckCircle2 size={16} /> Approve {visibleIncludedCount} paper{visibleIncludedCount === 1 ? "" : "s"} &amp; synthesize <ArrowRight size={15} /></button>
                <p className="approval-note"><ShieldCheck size={13} /> You approve the evidence before an AI-generated synthesis is requested.</p>
              </section>
            )}

            <section className={`report-panel ${activePane === "sources" ? "mobile-pane-hidden" : ""}`}>
              <div className="results-heading"><div><p className="workspace-eyebrow">EVIDENCE SUMMARY</p><h2>{report ? "A traceable synthesis" : "Your report will appear here"}</h2></div><span className="sample-label"><span /> {report ? "AI-GENERATED · REVIEW REQUIRED" : "AWAITING REVIEW"}</span></div>
              {!report ? (
                <div className="report-empty"><span className="report-empty-icon"><MessageSquareText size={22} /></span><h3>No conclusions before the evidence.</h3><p>Search public literature, review the papers, then approve them for synthesis. Claims will link to the exact supporting abstract passage.</p></div>
              ) : (
                <>
                  <p className="report-summary">{report.summary}</p>
                  <div className="report-claims">
                    {report.claims.map((claim, index) => {
                      const paper = papers.find((item) => item.source_id === claim.source_id);
                      return <button className={`claim-row ${selectedSource === claim.source_id ? "claim-selected" : ""}`} key={`${claim.source_id}-${index}`} onClick={() => { setSelectedSource(claim.source_id); setActivePane("sources"); }}>
                        <span className="claim-thread-mark"><i /><i /><i /></span><span className="claim-text">{claim.text}<span className="claim-source"><BookOpen size={12} /> PMID {paper?.pmid ?? paper?.pmcid ?? "source"} <ArrowRight size={11} /></span></span><span className={`confidence-pill confidence-${claim.confidence.toLowerCase()}`}>{claim.confidence}</span>
                      </button>;
                    })}
                  </div>
                  <div className="report-supporting-grid">
                    <div><h3><CircleHelp size={14} /> Limitations</h3>{report.limitations.map((item, index) => <p key={index}>{item}</p>)}</div>
                    <div><h3><Search size={14} /> Questions to explore</h3>{report.gaps.map((item, index) => <p key={index}>{item}</p>)}</div>
                  </div>
                  <p className="confidence-disclaimer">Confidence is an evidence indicator, not a formal GRADE assessment. Review each source before relying on this summary.</p>
                </>
              )}
            </section>

            {activePaper && (
              <aside className={`passage-panel ${activePane === "sources" ? "mobile-pane-active" : ""}`}>
                <div className="passage-heading"><div><p className="workspace-eyebrow">EVIDENCE THREAD</p><h2>Source passage</h2></div><button className="icon-button" aria-label="Close source passage" onClick={() => setSelectedSource(null)}><X size={16} /></button></div>
                <a className="passage-title" href={activePaper.url} target="_blank" rel="noreferrer">{activePaper.title}<ExternalLink size={13} /></a>
                <div className="passage-metadata"><span>{activePaper.year || "Year unavailable"}</span>{activePaper.study_type && <span>{activePaper.study_type}</span>}</div>
                <blockquote>{report?.claims.find((claim) => claim.source_id === activePaper.source_id)?.passage || activePaper.abstract || "No abstract passage is available for this record."}</blockquote>
                <div className="passage-confidence"><ShieldCheck size={15} /><span><strong>Why this source?</strong>{report?.claims.find((claim) => claim.source_id === activePaper.source_id)?.reason ?? "Retrieved record for researcher review; not yet used to support a generated claim."}</span></div>
                <a className="passage-open" href={activePaper.url} target="_blank" rel="noreferrer">Open original record <ArrowRight size={14} /></a>
              </aside>
            )}
          </div>
          {!papers.length && !busy && !error && <div className="workspace-bottom-note"><Clock3 size={14} /> The workspace shows no sample results. Search a question to retrieve real public records.</div>}
        </section>
      </div>
      <div className="workspace-disclaimer">Evidentia provides research assistance only—not medical advice, diagnosis, or treatment guidance.</div>
    </main>
  );
}
