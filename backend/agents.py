import json
import re
from typing import Any, Literal, TypedDict

from langgraph.graph import END, START, StateGraph
from pydantic import BaseModel, Field, ValidationError

from providers.gemini import GeminiProvider
from research import broader_search_query, make_pico, make_search_query, search_europe_pmc, structured_abstract


class ResearchState(TypedDict, total=False):
    question: str
    search_query: str
    pico: dict[str, str]
    papers: list[dict[str, Any]]
    included_source_ids: list[str]
    extracted: list[dict[str, Any]]
    comparison: dict[str, Any]
    validated_claims: list[dict[str, str]]
    rejected_claims: int
    draft_report: dict[str, Any]
    report: dict[str, Any]


class ClaimDraft(BaseModel):
    source_id: str
    claim: str = Field(min_length=8)
    quote: str = Field(min_length=8)
    confidence: Literal["High", "Moderate", "Low", "Insufficient"]
    confidence_reason: str = Field(min_length=8)


class DraftReport(BaseModel):
    summary: str
    claims: list[ClaimDraft]
    limitations: list[str]
    gaps: list[str]


async def question_decomposition(state: ResearchState) -> dict[str, Any]:
    question = state["question"]
    return {
        "pico": make_pico(question),
        "search_query": state.get("search_query") or make_search_query(question),
    }


async def literature_search(state: ResearchState) -> dict[str, Any]:
    query = state["search_query"]
    papers = await search_europe_pmc(query)
    if len(papers) < 5:
        broader_query = broader_search_query(state["question"])
        if broader_query.casefold() != query.casefold():
            broader_papers = await search_europe_pmc(broader_query)
            existing = {paper["source_id"] for paper in papers}
            papers.extend(paper for paper in broader_papers if paper["source_id"] not in existing)
            query = broader_query
    return {"papers": papers, "search_query": query}


async def evidence_extraction(state: ResearchState) -> dict[str, Any]:
    selected = set(state["included_source_ids"])
    extracted = []
    for paper in state["papers"]:
        if paper["source_id"] not in selected:
            continue
        extracted.append({
            "source_id": paper["source_id"],
            "title": paper["title"],
            "year": paper["year"],
            "study_type": paper["study_type"],
            "abstract": paper["abstract"],
            "fields": structured_abstract(paper["abstract"]),
        })
    return {"extracted": extracted}


async def study_comparison(state: ResearchState) -> dict[str, Any]:
    studies = state["extracted"]
    designs: dict[str, int] = {}
    years: list[int] = []
    for study in studies:
        design = study["study_type"] or "Not specified in record"
        designs[design] = designs.get(design, 0) + 1
        try:
            years.append(int(study["year"]))
        except (ValueError, TypeError):
            continue
    return {
        "comparison": {
            "included_studies": len(studies),
            "study_designs": designs,
            "year_range": [min(years), max(years)] if years else [],
            "abstract_only_count": sum(1 for study in studies if study["abstract"]),
        }
    }


def _normalized(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip().casefold()


def _verified_claims(draft: DraftReport, papers: dict[str, dict[str, Any]]) -> tuple[list[dict[str, str]], list[ClaimDraft]]:
    accepted: list[dict[str, str]] = []
    rejected: list[ClaimDraft] = []
    for claim in draft.claims:
        paper = papers.get(claim.source_id)
        if paper and claim.claim.strip() and claim.quote.strip() and _normalized(claim.quote) in _normalized(paper["abstract"]):
            accepted.append({
                "text": claim.claim.strip(),
                "source_id": claim.source_id,
                "passage": claim.quote.strip(),
                "confidence": claim.confidence,
                "reason": claim.confidence_reason.strip(),
            })
        else:
            rejected.append(claim)
    return accepted, rejected


async def evidence_validation(state: ResearchState) -> dict[str, Any]:
    papers = {
        str(paper["source_id"]): paper
        for paper in state["extracted"]
        if paper["abstract"]
    }
    if not papers:
        return {"validated_claims": [], "rejected_claims": 0}

    source_text = "\n\n".join(
        f"SOURCE_ID: {source_id}\nTITLE: {paper['title']}\nABSTRACT: {paper['abstract']}"
        for source_id, paper in papers.items()
    )
    prompt = f"""You are an evidence extraction assistant for clinical research, not a medical advisor.
Use ONLY the abstracts below. Return JSON with this shape:
{{"summary":"short cautious synthesis","claims":[{{"source_id":"exact supplied ID","claim":"one directly supported statement","quote":"an exact contiguous verbatim quote from that abstract","confidence":"High|Moderate|Low|Insufficient","confidence_reason":"brief, specific reason"}}],"limitations":["..."],"gaps":["..."]}}
Every claim must have one exact quote from its cited abstract. Do not infer causation from association, invent details, make clinical recommendations, or cite text outside the abstracts. If the evidence is insufficient, return no claims and explain why. Use at most 5 claims. Confidence is an indicator, not a formal GRADE assessment. Return JSON only.
Set confidence conservatively using study design, sample size as reported, consistency across included records, directness to the question, and stated limitations. State when any of those details are unavailable in the abstracts.

RESEARCH QUESTION: {state['question']}
SOURCES:
{source_text}"""
    provider = GeminiProvider()
    raw = await provider.generate_json(prompt)
    try:
        draft = DraftReport.model_validate(raw)
    except ValidationError as error:
        raise RuntimeError("The generated evidence report did not match the required validated format.") from error

    accepted, rejected = _verified_claims(draft, papers)
    rejected_count = len(rejected)
    if rejected:
        revision_prompt = f"""Revise these source-check failures once. Use only a source ID and an exact contiguous quote from the supplied abstracts. Remove any claim you cannot support; do not make a second revision. Return the required JSON shape and no unsupported claims.

RESEARCH QUESTION: {state['question']}
SOURCE ABSTRACTS:
{source_text}
CLAIMS THAT FAILED THE FIRST CHECK:
{json.dumps([claim.model_dump() for claim in rejected], ensure_ascii=False)}

Return JSON with keys summary, claims, limitations, gaps. Claims must contain source_id, claim, quote, confidence, confidence_reason. Confidence must be High, Moderate, Low, or Insufficient."""
        revised_raw = await provider.generate_json(revision_prompt)
        try:
            revised_draft = DraftReport.model_validate(revised_raw)
        except ValidationError as error:
            raise RuntimeError("The revised evidence report did not match the required validated format.") from error
        revised_claims, still_rejected = _verified_claims(revised_draft, papers)
        accepted_keys = {(claim["source_id"], _normalized(claim["passage"])) for claim in accepted}
        accepted.extend(
            claim for claim in revised_claims
            if (claim["source_id"], _normalized(claim["passage"])) not in accepted_keys
        )
        rejected_count += len(still_rejected)
        draft = revised_draft
    return {
        "validated_claims": accepted,
        "rejected_claims": rejected_count,
        "draft_report": draft.model_dump(),
    }


async def research_report(state: ResearchState) -> dict[str, Any]:
    draft = state.get("draft_report") or {}
    claims = state.get("validated_claims", [])
    summary = str(draft.get("summary", "")).strip()
    if not claims:
        summary = "No claim passed source-passage validation, so this report does not state a research finding."
    elif not summary:
        summary = "The following source-checked statements summarize only the included abstracts."
    return {
        "report": {
            "summary": summary,
            "claims": claims,
            "limitations": draft.get("limitations", []) or ["The synthesis is limited to the retrieved records and accessible abstracts."],
            "gaps": draft.get("gaps", []) or ["Review full texts and assess study quality before drawing conclusions."],
            "rejected_claims": state.get("rejected_claims", 0),
            "comparison": state.get("comparison", {}),
        }
    }


def _compile_search_graph():
    builder = StateGraph(ResearchState)
    builder.add_node("question_decomposition", question_decomposition)
    builder.add_node("literature_search", literature_search)
    builder.add_edge(START, "question_decomposition")
    builder.add_edge("question_decomposition", "literature_search")
    builder.add_edge("literature_search", END)
    return builder.compile()


def _compile_synthesis_graph():
    builder = StateGraph(ResearchState)
    builder.add_node("evidence_extraction", evidence_extraction)
    builder.add_node("study_comparison", study_comparison)
    builder.add_node("evidence_validation", evidence_validation)
    builder.add_node("research_report", research_report)
    builder.add_edge(START, "evidence_extraction")
    builder.add_edge("evidence_extraction", "study_comparison")
    builder.add_edge("study_comparison", "evidence_validation")
    builder.add_edge("evidence_validation", "research_report")
    builder.add_edge("research_report", END)
    return builder.compile()


search_graph = _compile_search_graph()
synthesis_graph = _compile_synthesis_graph()
