from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import json
import rag
import agent

app = FastAPI(
    title="Bíblia.AI API",
    description="API de estudo bíblico com IA, RAG e contexto histórico",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Modelos de request/response ───────────────────────────────────────────────
class ChatMessage(BaseModel):
    role: str  # user | assistant
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]

class ExplainRequest(BaseModel):
    livro_abrev: str
    capitulo: int
    versiculo_ini: int
    versiculo_fim: Optional[int] = None
    versao: str = "ARA"

class SearchRequest(BaseModel):
    query: str
    versao: str = "ARA"
    k: int = 6

class StudyPlanRequest(BaseModel):
    objetivo: str
    duracao_semanas: int = 4
    minutos_dia: int = 20

# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    stats = rag.get_stats()
    return {"status": "ok", "stats": stats}

# ── Livros ────────────────────────────────────────────────────────────────────
@app.get("/api/books")
def books(versao: str = Query("ARA")):
    return rag.list_books(versao)

# ── Versículo ─────────────────────────────────────────────────────────────────
@app.get("/api/verse/{livro_abrev}/{capitulo}/{versiculo}")
def get_verse(livro_abrev: str, capitulo: int, versiculo: int, versao: str = Query("ARA")):
    result = rag.get_verse(livro_abrev, capitulo, versiculo, versao)
    if not result:
        raise HTTPException(404, "Versículo não encontrado")
    return result

# ── Capítulo ──────────────────────────────────────────────────────────────────
@app.get("/api/chapter/{livro_abrev}/{capitulo}")
def get_chapter(livro_abrev: str, capitulo: int, versao: str = Query("ARA")):
    verses = rag.get_chapter(livro_abrev, capitulo, versao)
    if not verses:
        raise HTTPException(404, "Capítulo não encontrado")
    return {"livro_abrev": livro_abrev, "capitulo": capitulo, "versao": versao, "versiculos": verses}

# ── Comparar traduções ────────────────────────────────────────────────────────
@app.get("/api/compare/{livro_abrev}/{capitulo}/{versiculo}")
def compare(livro_abrev: str, capitulo: int, versiculo: int):
    results = rag.compare_translations(livro_abrev, capitulo, versiculo)
    if not results:
        raise HTTPException(404, "Versículo não encontrado")
    return results

# ── Busca semântica ───────────────────────────────────────────────────────────
@app.post("/api/search")
def search(req: SearchRequest):
    results = rag.search_verses(req.query, req.versao, req.k)
    return {"query": req.query, "versao": req.versao, "results": results}

# ── Contexto histórico ────────────────────────────────────────────────────────
@app.get("/api/historical")
def historical(q: str = Query(..., description="Tema ou período histórico")):
    results = rag.search_historical(q)
    return {"query": q, "results": results}

# ── Strong's ──────────────────────────────────────────────────────────────────
@app.get("/api/strongs/{numero}")
def strongs(numero: str):
    result = rag.get_strongs(numero)
    if not result:
        raise HTTPException(404, f"Strong's {numero} não encontrado")
    return result

@app.get("/api/strongs")
def search_strongs(q: str = Query(...)):
    return rag.search_strongs(q)

# ── Chat com agente ───────────────────────────────────────────────────────────
@app.post("/api/chat")
def chat(req: ChatRequest):
    messages = [{"role": m.role, "content": m.content} for m in req.messages]
    response = agent.chat(messages)
    return {"response": response}

# ── Chat com streaming (SSE) ──────────────────────────────────────────────────
@app.post("/api/chat/stream")
async def chat_stream(req: ChatRequest):
    messages = [{"role": m.role, "content": m.content} for m in req.messages]

    async def generate():
        sep = chr(10) * 2
        try:
            for chunk in agent.chat_stream(messages):
                yield "data: " + json.dumps({"t": chunk}) + sep
        except Exception as e:
            yield "data: " + json.dumps({"e": str(e)}) + sep
        yield "data: [DONE]" + sep

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )

# ── Explicar passagem ─────────────────────────────────────────────────────────
@app.post("/api/explain")
def explain(req: ExplainRequest):
    response = agent.explain_passage(
        req.livro_abrev, req.capitulo,
        req.versiculo_ini, req.versiculo_fim, req.versao
    )
    return {"explanation": response}

# ── Cronograma de estudo ──────────────────────────────────────────────────────
@app.post("/api/study-plan")
def study_plan(req: StudyPlanRequest):
    plan = agent.generate_study_plan(req.objetivo, req.duracao_semanas, req.minutos_dia)
    return plan

# ── Cronograma via streaming (SSE) ───────────────────────────────────────────
@app.post("/api/study-plan/stream")
async def study_plan_stream(req: StudyPlanRequest):
    async def generate():
        sep = chr(10) * 2
        try:
            for chunk in agent.plan_stream(req.objetivo, req.duracao_semanas, req.minutos_dia):
                yield "data: " + json.dumps({"t": chunk}) + sep
        except Exception as e:
            yield "data: " + json.dumps({"e": str(e)}) + sep
        yield "data: [DONE]" + sep

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no", "Connection": "keep-alive"},
    )
