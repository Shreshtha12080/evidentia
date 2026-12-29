import json
import sqlite3
import time
import uuid
from pathlib import Path
from typing import Any, AsyncIterator

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from agents import search_graph, synthesis_graph
from providers.gemini import GeminiConfigurationError, configured_api_key


BACKEND_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BACKEND_DIR / "evidentia.sqlite3"
load_dotenv(BACKEND_DIR / ".env")

app = FastAPI(title="Evidentia Research API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class SearchRequest(BaseModel):
    question: str = Field(min_length=5, max_length=1000)
    search_query: str | None = Field(default=None, max_length=500)


class SynthesisRequest(BaseModel):
    search_id: str
    included_source_ids: list[str] = Field(min_length=1, max_length=20)


def _connect() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def _initialize_database() -> None:
    with _connect() as connection:
        connection.execute(
            """CREATE TABLE IF NOT EXISTS projects (
                search_id TEXT PRIMARY KEY,
                question TEXT NOT NULL,
                search_query TEXT NOT NULL,
                papers_json TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )"""
        )


_initialize_database()


def _event(name: str, data: dict[str, Any]) -> str:
    return f"event: {name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _get_project(search_id: str) -> dict[str, Any] | None:
    with _connect() as connection:
        row = connection.execute(
            "SELECT search_id, question, search_query, papers_json FROM projects WHERE search_id = ?",
            (search_id,),
        ).fetchone()
    if row is None:
        return None
    return {
        "search_id": row["search_id"],
        "question": row["question"],
        "search_query": row["search_query"],
        "papers": json.loads(row["papers_json"]),
    }


def _save_project(search_id: str, question: str, query: str, papers: list[dict[str, Any]]) -> None:
    with _connect() as connection:
        connection.execute(
            "INSERT OR REPLACE INTO projects (search_id, question, search_query, papers_json) VALUES (?, ?, ?, ?)",
            (search_id, question, query, json.dumps(papers, ensure_ascii=False)),
        )


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "literature_source": "Europe PMC with PubMed E-utilities fallback",
        "gemini_configured": bool(configured_api_key()),
    }


@app.get("/api/configuration")
async def configuration() -> dict[str, Any]:
    import os

    gemini_configured = bool(configured_api_key())
    return {
        "gemini_configured": gemini_configured,
        "provider": "Gemini",
        "model": os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip(),
        "setup_instruction": (
            "Open backend/.env and replace add_your_key_here with your GEMINI_API_KEY, then restart the backend."
            if not gemini_configured
            else "Gemini is configured on the backend."
        ),
    }


@app.post("/api/research/search")
async def stream_search(request: SearchRequest) -> StreamingResponse:
    async def events() -> AsyncIterator[str]:
        state: dict[str, Any] = {
            "question": request.question.strip(),
            "search_query": request.search_query.strip() if request.search_query else "",
        }
        try:
            yield _event("agent", {"name": "Question decomposition", "status": "running"})
            last_tick = time.perf_counter()
            async for updates in search_graph.astream(state, stream_mode="updates"):
                for node_name, values in updates.items():
                    state.update(values)
                    display_name = "Question decomposition" if node_name == "question_decomposition" else "Literature search"
                    now = time.perf_counter()
                    output = (
                        f"Draft PICO and search terms: {state['search_query']}"
                        if node_name == "question_decomposition"
                        else f"Retrieved {len(state.get('papers', []))} real records from {state.get('papers', [{}])[0].get('source_database', 'the literature service')}" if state.get("papers")
                        else "Search completed; no matching records were returned."
                    )
                    yield _event("agent", {"name": display_name, "status": "complete", "duration": f"{now - last_tick:.1f}s", "output": output})
                    last_tick = now
                    if node_name == "question_decomposition":
                        yield _event("pico", {"pico": state["pico"], "search_query": state["search_query"]})
                        yield _event("agent", {"name": "Literature search", "status": "running"})
            search_id = str(uuid.uuid4())
            papers = state.get("papers", [])
            _save_project(search_id, request.question.strip(), state.get("search_query", ""), papers)
            yield _event("sources", {
                "search_id": search_id,
                "search_query": state.get("search_query", ""),
                "papers": papers,
            })
            yield _event("done", {"search_id": search_id})
        except httpx.HTTPError as error:
            yield _event("error", {"message": f"Europe PMC could not be reached ({type(error).__name__}). Check your connection and try again."})
        except RuntimeError as error:
            yield _event("error", {"message": str(error)})
        except (ValueError, KeyError) as error:
            yield _event("error", {"message": f"The literature response could not be processed ({type(error).__name__})."})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.post("/api/research/synthesize")
async def stream_synthesis(request: SynthesisRequest) -> StreamingResponse:
    project = _get_project(request.search_id)
    if project is None:
        raise HTTPException(status_code=404, detail="This search has expired or does not exist. Search again to create a fresh evidence set.")
    available = {str(paper["source_id"]) for paper in project["papers"]}
    selected_ids = list(dict.fromkeys(source_id for source_id in request.included_source_ids if source_id in available))
    if not selected_ids:
        raise HTTPException(status_code=422, detail="No retrieved papers were approved for synthesis.")
    selected_papers = [paper for paper in project["papers"] if paper["source_id"] in selected_ids]

    async def events() -> AsyncIterator[str]:
        state: dict[str, Any] = {
            "question": project["question"],
            "papers": project["papers"],
            "included_source_ids": selected_ids,
        }
        display_names = {
            "evidence_extraction": "Evidence extraction",
            "study_comparison": "Study comparison",
            "evidence_validation": "Evidence validation",
            "research_report": "Research report",
        }
        try:
            yield _event("agent", {"name": "Evidence extraction", "status": "running"})
            last_tick = time.perf_counter()
            async for updates in synthesis_graph.astream(state, stream_mode="updates"):
                for node_name, values in updates.items():
                    state.update(values)
                    now = time.perf_counter()
                    outputs = {
                        "evidence_extraction": f"Extracted fields from {len(state.get('extracted', []))} approved abstracts.",
                        "study_comparison": f"Compared {state.get('comparison', {}).get('included_studies', 0)} approved records.",
                        "evidence_validation": f"Validated {len(state.get('validated_claims', []))} source-linked claims; removed {state.get('rejected_claims', 0)} unverified candidates.",
                        "research_report": "Prepared the report from validated claims only.",
                    }
                    yield _event("agent", {"name": display_names[node_name], "status": "complete", "duration": f"{now - last_tick:.1f}s", "output": outputs[node_name]})
                    last_tick = now
                    next_node = {
                        "evidence_extraction": "study_comparison",
                        "study_comparison": "evidence_validation",
                        "evidence_validation": "research_report",
                    }.get(node_name)
                    if next_node:
                        yield _event("agent", {"name": display_names[next_node], "status": "running"})
            yield _event("report", {"report": state["report"]})
            yield _event("done", {"included_count": len(selected_papers)})
        except GeminiConfigurationError as error:
            yield _event("agent", {"name": "Evidence validation", "status": "error"})
            yield _event("error", {"message": str(error)})
        except (httpx.HTTPError, RuntimeError) as error:
            yield _event("agent", {"name": "Evidence validation", "status": "error"})
            yield _event("error", {"message": str(error)})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
