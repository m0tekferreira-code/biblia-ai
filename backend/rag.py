import psycopg2
import psycopg2.extras
from sentence_transformers import SentenceTransformer
from config import DB_URL, EMBED_MODEL, SEARCH_K

_model = None

def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer(EMBED_MODEL)
    return _model

def get_conn():
    return psycopg2.connect(DB_URL, cursor_factory=psycopg2.extras.RealDictCursor)

def embed(text: str) -> list:
    return get_model().encode(text).tolist()

# ── Busca semântica de versículos ─────────────────────────────────────────────
def search_verses(query: str, versao: str = "ARA", k: int = SEARCH_K) -> list[dict]:
    vec = embed(query)
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT livro, livro_abrev, testamento, capitulo, versiculo, versao, idioma, texto,
               1 - (embedding <=> %s::vector) AS score
        FROM versiculo
        WHERE versao = %s AND embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT %s
    """, (vec, versao, vec, k))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Busca por referência exata ────────────────────────────────────────────────
def get_verse(livro_abrev: str, capitulo: int, versiculo: int, versao: str = "ARA") -> dict | None:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT livro, livro_abrev, testamento, capitulo, versiculo, versao, idioma, texto
        FROM versiculo
        WHERE LOWER(livro_abrev) = LOWER(%s)
          AND capitulo = %s AND versiculo = %s AND versao = %s
    """, (livro_abrev, capitulo, versiculo, versao))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None

# ── Comparar traduções de um versículo ───────────────────────────────────────
def compare_translations(livro_abrev: str, capitulo: int, versiculo: int) -> list[dict]:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT versao, idioma, texto
        FROM versiculo
        WHERE LOWER(livro_abrev) = LOWER(%s)
          AND capitulo = %s AND versiculo = %s
        ORDER BY idioma, versao
    """, (livro_abrev, capitulo, versiculo))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Capítulo completo ─────────────────────────────────────────────────────────
def get_chapter(livro_abrev: str, capitulo: int, versao: str = "ARA") -> list[dict]:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT livro, livro_abrev, capitulo, versiculo, texto
        FROM versiculo
        WHERE LOWER(livro_abrev) = LOWER(%s)
          AND capitulo = %s AND versao = %s
        ORDER BY versiculo
    """, (livro_abrev, capitulo, versao))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Contexto histórico ────────────────────────────────────────────────────────
def search_historical(query: str, k: int = 3) -> list[dict]:
    vec = embed(query)
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT titulo, periodo, rei, livros_rel, texto, fonte,
               1 - (embedding <=> %s::vector) AS score
        FROM contexto_historico
        WHERE embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT %s
    """, (vec, vec, k))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Strong's Concordância ─────────────────────────────────────────────────────
def get_strongs(numero: str) -> dict | None:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT numero, testamento, idioma, transliter, palavra, definicao, usos
        FROM strongs WHERE UPPER(numero) = UPPER(%s)
    """, (numero,))
    row = cur.fetchone()
    conn.close()
    return dict(row) if row else None

def search_strongs(query: str, k: int = 5) -> list[dict]:
    vec = embed(query)
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT numero, testamento, idioma, transliter, palavra, definicao,
               1 - (embedding <=> %s::vector) AS score
        FROM strongs
        WHERE embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT %s
    """, (vec, vec, k))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Listar livros ─────────────────────────────────────────────────────────────
def list_books(versao: str = "ARA") -> list[dict]:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("""
        SELECT DISTINCT livro, livro_abrev, testamento,
               COUNT(*) FILTER (WHERE capitulo IS NOT NULL) as total_versiculos,
               MAX(capitulo) as total_capitulos
        FROM versiculo WHERE versao = %s
        GROUP BY livro, livro_abrev, testamento
        ORDER BY MIN(id)
    """, (versao,))
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]

# ── Stats do banco ────────────────────────────────────────────────────────────
def get_stats() -> dict:
    conn = get_conn()
    cur  = conn.cursor()
    cur.execute("SELECT versao, COUNT(*) as total FROM versiculo GROUP BY versao ORDER BY versao")
    versoes = {r["versao"]: r["total"] for r in cur.fetchall()}
    cur.execute("SELECT idioma, COUNT(*) as total FROM strongs GROUP BY idioma")
    strongs = {r["idioma"]: r["total"] for r in cur.fetchall()}
    cur.execute("SELECT COUNT(*) as total FROM contexto_historico")
    historico = cur.fetchone()["total"]
    conn.close()
    return {"versoes": versoes, "strongs": strongs, "contextos_historicos": historico}
