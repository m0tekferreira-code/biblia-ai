"""
MCP Server — Bíblia.AI
Expõe tools bíblicas para qualquer agente externo via protocolo MCP.
Roda em stdio (padrão MCP) ou pode ser conectado via Claude Desktop.
"""
import asyncio
import json
import sys
import os

sys.path.insert(0, "/opt/biblia-ai/backend")
os.chdir("/opt/biblia-ai/backend")

from mcp.server import Server
from mcp.server.stdio import stdio_server
from mcp import types
import rag

server = Server("biblia-ai")

# ── Lista de tools disponíveis ────────────────────────────────────────────────
@server.list_tools()
async def list_tools() -> list[types.Tool]:
    return [
        types.Tool(
            name="get_verse",
            description="Obtém um versículo bíblico por referência exata (livro, capítulo, versículo). Retorna o texto em múltiplas versões se disponível.",
            inputSchema={
                "type": "object",
                "properties": {
                    "livro_abrev": {"type": "string", "description": "Abreviação do livro (ex: gn, ex, mt, jo, rm, sl)"},
                    "capitulo":    {"type": "integer", "description": "Número do capítulo"},
                    "versiculo":   {"type": "integer", "description": "Número do versículo"},
                    "versao":      {"type": "string",  "description": "Versão: ARA, ACF, NVI, KJV. Padrão ARA.", "default": "ARA"}
                },
                "required": ["livro_abrev", "capitulo", "versiculo"]
            }
        ),
        types.Tool(
            name="search_bible",
            description="Busca semântica na Bíblia. Encontra versículos relevantes para qualquer tema, pergunta ou palavra-chave usando IA.",
            inputSchema={
                "type": "object",
                "properties": {
                    "query":  {"type": "string",  "description": "Tema, pergunta ou trecho para buscar"},
                    "versao": {"type": "string",  "description": "Versão bíblica. Padrão ARA.", "default": "ARA"},
                    "k":      {"type": "integer", "description": "Número de resultados (1-10). Padrão 5.", "default": 5}
                },
                "required": ["query"]
            }
        ),
        types.Tool(
            name="compare_translations",
            description="Compara um versículo em todas as traduções disponíveis (ARA, ACF, NVI, KJV) para análise de diferenças.",
            inputSchema={
                "type": "object",
                "properties": {
                    "livro_abrev": {"type": "string"},
                    "capitulo":    {"type": "integer"},
                    "versiculo":   {"type": "integer"}
                },
                "required": ["livro_abrev", "capitulo", "versiculo"]
            }
        ),
        types.Tool(
            name="get_historical_context",
            description="Busca contexto histórico e arqueológico sobre períodos bíblicos, reis de Israel/Judá, e evidências extrabíblicas.",
            inputSchema={
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Período, rei, evento ou tema histórico"}
                },
                "required": ["query"]
            }
        ),
        types.Tool(
            name="lookup_strongs",
            description="Busca uma palavra no Strong's Concordance — dicionário de palavras originais em hebraico (H) e grego koiné (G).",
            inputSchema={
                "type": "object",
                "properties": {
                    "numero": {"type": "string", "description": "Número Strong's (ex: H430 para Elohim, G26 para ágape, H3068 para YHWH)"}
                },
                "required": ["numero"]
            }
        ),
        types.Tool(
            name="search_strongs",
            description="Pesquisa palavras originais em hebraico/grego por significado, sem precisar saber o número Strong's.",
            inputSchema={
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Conceito a pesquisar (ex: 'amor incondicional', 'graça', 'redenção')"},
                    "k":     {"type": "integer", "default": 5}
                },
                "required": ["query"]
            }
        ),
        types.Tool(
            name="get_chapter",
            description="Obtém um capítulo bíblico completo.",
            inputSchema={
                "type": "object",
                "properties": {
                    "livro_abrev": {"type": "string"},
                    "capitulo":    {"type": "integer"},
                    "versao":      {"type": "string", "default": "ARA"}
                },
                "required": ["livro_abrev", "capitulo"]
            }
        ),
        types.Tool(
            name="list_books",
            description="Lista todos os livros bíblicos disponíveis com informações sobre testamento e quantidade de versículos.",
            inputSchema={
                "type": "object",
                "properties": {
                    "versao": {"type": "string", "default": "ARA"}
                }
            }
        ),
    ]

# ── Executor das tools ────────────────────────────────────────────────────────
@server.call_tool()
async def call_tool(name: str, arguments: dict) -> list[types.TextContent]:
    try:
        if name == "get_verse":
            result = rag.get_verse(
                arguments["livro_abrev"],
                arguments["capitulo"],
                arguments["versiculo"],
                arguments.get("versao", "ARA")
            )
            if not result:
                text = "Versículo não encontrado."
            else:
                text = f"{result['livro']} {result['capitulo']}:{result['versiculo']} ({result['versao']})\n{result['texto']}"

        elif name == "search_bible":
            results = rag.search_verses(
                arguments["query"],
                arguments.get("versao", "ARA"),
                arguments.get("k", 5)
            )
            if not results:
                text = "Nenhum versículo encontrado."
            else:
                lines = [f"{r['livro']} {r['capitulo']}:{r['versiculo']} ({r['versao']}) [score: {r['score']:.2f}]\n{r['texto']}"
                         for r in results]
                text = "\n\n".join(lines)

        elif name == "compare_translations":
            results = rag.compare_translations(
                arguments["livro_abrev"],
                arguments["capitulo"],
                arguments["versiculo"]
            )
            if not results:
                text = "Versículo não encontrado."
            else:
                lines = [f"[{r['versao']}] {r['texto']}" for r in results]
                text = "\n".join(lines)

        elif name == "get_historical_context":
            results = rag.search_historical(arguments["query"])
            if not results:
                text = "Nenhum contexto histórico encontrado."
            else:
                parts = [f"## {r['titulo']} ({r['periodo'] or '?'})\nRei/Líder: {r['rei'] or 'N/A'}\n{r['texto']}"
                         for r in results]
                text = "\n\n".join(parts)

        elif name == "lookup_strongs":
            result = rag.get_strongs(arguments["numero"])
            if not result:
                text = f"Strong's {arguments['numero']} não encontrado."
            else:
                text = (f"Strong's {result['numero']} — {result['palavra']} [{result['transliter']}]\n"
                        f"Idioma: {'Hebraico' if result['idioma']=='he' else 'Grego'} ({result['testamento']})\n"
                        f"Definição: {result['definicao']}\n"
                        f"Usos KJV: {result['usos'] or 'N/A'}")

        elif name == "search_strongs":
            results = rag.search_strongs(arguments["query"], arguments.get("k", 5))
            if not results:
                text = "Nenhuma entrada encontrada."
            else:
                lines = [f"{r['numero']} ({r['idioma'].upper()}) {r['palavra']} [{r['transliter']}]\n  {r['definicao'][:200]}"
                         for r in results]
                text = "\n\n".join(lines)

        elif name == "get_chapter":
            verses = rag.get_chapter(
                arguments["livro_abrev"],
                arguments["capitulo"],
                arguments.get("versao", "ARA")
            )
            if not verses:
                text = "Capítulo não encontrado."
            else:
                livro = verses[0]["livro"]
                cap   = verses[0]["capitulo"]
                lines = [f"{v['versiculo']}. {v['texto']}" for v in verses]
                text  = f"{livro} {cap}\n\n" + "\n".join(lines)

        elif name == "list_books":
            books = rag.list_books(arguments.get("versao", "ARA"))
            at = [b for b in books if b["testamento"] == "AT"]
            nt = [b for b in books if b["testamento"] == "NT"]
            at_txt = ", ".join(f"{b['livro']} ({b['livro_abrev']})" for b in at)
            nt_txt = ", ".join(f"{b['livro']} ({b['livro_abrev']})" for b in nt)
            text = f"Antigo Testamento ({len(at)} livros):\n{at_txt}\n\nNovo Testamento ({len(nt)} livros):\n{nt_txt}"

        else:
            text = f"Tool '{name}' não reconhecida."

    except Exception as e:
        text = f"Erro: {str(e)}"

    return [types.TextContent(type="text", text=text)]

# ── Entry point ───────────────────────────────────────────────────────────────
async def main():
    async with stdio_server() as (read_stream, write_stream):
        await server.run(
            read_stream, write_stream,
            server.create_initialization_options()
        )

if __name__ == "__main__":
    asyncio.run(main())
