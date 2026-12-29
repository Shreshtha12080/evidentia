import hashlib
import re
import xml.etree.ElementTree as ET
from html import unescape
from html.parser import HTMLParser
from typing import Any

import httpx


EUROPE_PMC_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest/search"
PUBMED_ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi"
PUBMED_EFETCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
STOP_WORDS = {
    "about", "after", "among", "does", "effect", "effects", "evidence", "from",
    "have", "into", "reduce", "risk", "that", "their", "there", "these", "this",
    "through", "type", "what", "when", "where", "which", "with", "would",
}


class _TextOnly(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.parts: list[str] = []

    def handle_data(self, data: str) -> None:
        self.parts.append(data)


def clean_text(value: str | None) -> str:
    if not value:
        return ""
    parser = _TextOnly()
    parser.feed(value)
    return re.sub(r"\s+", " ", unescape(" ".join(parser.parts))).strip()


def make_search_query(question: str) -> str:
    terms = re.findall(r"[A-Za-z0-9][A-Za-z0-9-]{2,}", question.lower())
    unique = list(dict.fromkeys(term for term in terms if term not in STOP_WORDS))
    return " AND ".join(unique[:8]) or question.strip()


def broader_search_query(question: str) -> str:
    terms = re.findall(r"[A-Za-z0-9][A-Za-z0-9-]{2,}", question.lower())
    unique = list(dict.fromkeys(term for term in terms if term not in STOP_WORDS))
    return " OR ".join(unique[:4]) if len(unique) > 1 else question.strip()


def make_pico(question: str) -> dict[str, str]:
    text = question.strip().rstrip("?. ")
    lower = text.lower()
    population = "Not specified in the question — add a population"
    for marker in (" in ", " among ", " with ", " for patients with "):
        position = lower.rfind(marker)
        if position >= 0:
            population = text[position + len(marker):].strip()
            break
    clause = re.sub(r"^(does|do|is|are|can|could|would|will|how does|how do)\s+", "", text, flags=re.IGNORECASE)
    outcome_match = re.search(
        r"\b(?:reduce|reduces|increase|increases|improve|improves|affect|affects|prevent|prevents|associate|associated with)\b\s+(.*?)(?:\s+in\s+|\s+among\s+|\s+with\s+|$)",
        clause,
        flags=re.IGNORECASE,
    )
    intervention = "Not specified in the question — add an intervention or exposure"
    outcome = "Not specified in the question — add an outcome"
    if outcome_match:
        outcome = outcome_match.group(1).strip(" .?")
        start = clause[:outcome_match.start()].strip()
        intervention = re.sub(r"\b(?:the effect of|whether|if)\b", "", start, flags=re.IGNORECASE).strip() or intervention
    return {
        "population": population,
        "intervention": intervention,
        "comparison": "Not specified in the question — define the comparator",
        "outcome": outcome,
    }


def _study_type(result: dict[str, Any]) -> str:
    types = result.get("pubTypeList", {}).get("pubType", [])
    if isinstance(types, str):
        types = [types]
    normalized = [str(value) for value in types]
    for candidate in normalized:
        lowered = candidate.lower()
        if any(term in lowered for term in (
            "systematic review", "meta-analysis", "randomized", "randomised",
            "clinical trial", "observational study", "cohort study", "case-control",
        )):
            return candidate
    return ""


def _paper(result: dict[str, Any]) -> dict[str, str | None]:
    pmid = str(result.get(" PMID") or result.get("pmid") or "").strip() or None
    pmcid = str(result.get("pmcid") or "").strip() or None
    doi = str(result.get("doi") or "").strip()
    source_id = pmid or pmcid or (f"doi:{doi}" if doi else "")
    if not source_id:
        source_id = f"epmc:{result.get('id', '')}"
    if pmid:
        url = f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"
    elif pmcid:
        url = f"https://europepmc.org/articles/{pmcid}"
    elif doi:
        url = f"https://doi.org/{doi}"
    else:
        url = "https://europepmc.org/"
    journal_info = result.get("journalInfo") or {}
    return {
        "source_id": source_id,
        "pmid": pmid,
        "pmcid": pmcid,
        "title": clean_text(result.get("title")) or "Untitled record",
        "authors": clean_text(result.get("authorString")),
        "journal": clean_text(result.get("journalTitle") or journal_info.get("journal", {}).get("title")),
        "year": str(result.get("pubYear") or ""),
        "study_type": _study_type(result),
        "abstract": clean_text(result.get("abstractText")),
        "url": url,
        "source_database": "Europe PMC",
    }


async def search_europe_pmc(query: str, limit: int = 20) -> list[dict[str, str | None]]:
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=8.0)) as client:
            response = await client.get(
                EUROPE_PMC_URL,
                params={
                    "query": query,
                    "format": "json",
                    "pageSize": limit,
                    "resultType": "core",
                    "sort": "RELEVANCE",
                },
                headers={"User-Agent": "EvidentiaResearch/0.1 (public literature discovery)"},
            )
            response.raise_for_status()
    except (httpx.HTTPStatusError, httpx.RequestError):
        try:
            return await search_pubmed(query, limit)
        except (httpx.HTTPStatusError, httpx.RequestError) as pubmed_error:
            raise RuntimeError(
                "Both Europe PMC and PubMed E-utilities are currently unavailable. Try again later."
            ) from pubmed_error
    body = response.json()
    results = body.get("resultList", {}).get("result", [])
    seen: set[str] = set()
    papers: list[dict[str, str | None]] = []
    for result in results:
        paper = _paper(result)
        if paper["source_id"] in seen:
            continue
        seen.add(str(paper["source_id"]))
        papers.append(paper)
    return papers


async def search_pubmed(query: str, limit: int = 20) -> list[dict[str, str | None]]:
    headers = {"User-Agent": "EvidentiaResearch/0.1 (public literature discovery)"}
    timeout = httpx.Timeout(25.0, connect=8.0)
    async with httpx.AsyncClient(timeout=timeout, headers=headers) as client:
        search_response = await client.get(
            PUBMED_ESEARCH_URL,
            params={"db": "pubmed", "term": query, "retmode": "json", "retmax": limit, "sort": "relevance"},
        )
        search_response.raise_for_status()
        ids = search_response.json().get("esearchresult", {}).get("idlist", [])
        if not ids:
            return []
        fetch_response = await client.get(
            PUBMED_EFETCH_URL,
            params={"db": "pubmed", "id": ",".join(ids), "retmode": "xml"},
        )
        fetch_response.raise_for_status()

    root = ET.fromstring(fetch_response.content)
    papers: list[dict[str, str | None]] = []
    for article in root.findall(".//PubmedArticle"):
        medline = article.find("MedlineCitation")
        article_data = medline.find("Article") if medline is not None else None
        if article_data is None:
            continue
        pmid = "".join((medline.findtext("PMID") or "").split())
        title = clean_text(article_data.findtext("ArticleTitle") or "")
        abstract_parts = [
            clean_text("".join(item.itertext()))
            for item in article_data.findall("Abstract/AbstractText")
        ]
        abstract = " ".join(part for part in abstract_parts if part)
        authors = []
        for author in article_data.findall("AuthorList/Author"):
            collective = author.findtext("CollectiveName")
            name = collective or " ".join(filter(None, (author.findtext("LastName"), author.findtext("ForeName"))))
            if name:
                authors.append(name)
        journal = article_data.findtext("Journal/Title") or ""
        pub_date = article_data.find("Journal/JournalIssue/PubDate")
        year = ""
        if pub_date is not None:
            year = pub_date.findtext("Year") or (pub_date.findtext("MedlineDate") or "")[:4]
        publication_types = [
            clean_text("".join(item.itertext()))
            for item in article_data.findall("PublicationTypeList/PublicationType")
        ]
        source_id = pmid or f"pubmed:{hashlib.sha256(title.encode('utf-8')).hexdigest()[:16]}"
        papers.append({
            "source_id": source_id,
            "pmid": pmid or None,
            "pmcid": None,
            "title": title or "Untitled record",
            "authors": ", ".join(authors[:4]) + (" et al." if len(authors) > 4 else ""),
            "journal": clean_text(journal),
            "year": year,
            "study_type": _study_type({"pubTypeList": {"pubType": publication_types}}),
            "abstract": abstract,
            "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/" if pmid else "https://pubmed.ncbi.nlm.nih.gov/",
            "source_database": "PubMed",
        })
    return papers


def structured_abstract(abstract: str) -> dict[str, str]:
    fields = {
        "objective": "",
        "methods": "",
        "sample": "",
        "results": "",
        "limitations": "",
    }
    if not abstract:
        return fields
    pattern = re.compile(
        r"(?i)(?:^|[\s.;])"
        r"(background|objective|aims?|methods?|materials and methods|patients and methods|"
        r"design|participants|results?|conclusions?|limitations?)\s*:\s*"
    )
    matches = list(pattern.finditer(abstract))
    for index, match in enumerate(matches):
        label = match.group(1).lower()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(abstract)
        passage = abstract[match.end():end].strip(" .;")
        if label in {"objective", "aim", "aims", "background"} and not fields["objective"]:
            fields["objective"] = passage
        elif label in {"methods", "method", "materials and methods", "patients and methods", "design"} and not fields["methods"]:
            fields["methods"] = passage
        elif label in {"participants"} and not fields["sample"]:
            fields["sample"] = passage
        elif label in {"result", "results"} and not fields["results"]:
            fields["results"] = passage
        elif label in {"conclusion", "conclusions", "limitation", "limitations"} and not fields["limitations"]:
            fields["limitations"] = passage
    return fields
