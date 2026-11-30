import json
from groq import Groq
from config import GROQ_API_KEY, LLM_MODEL
import rag

client = Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """Você é um estudioso bíblico especializado, com conhecimento profundo das Escrituras,
história do Oriente Médio Antigo, línguas bíblicas (hebraico e grego koiné), e contexto arqueológico.

Suas respostas são:
- Academicamente precisas mas acessíveis
- Baseadas no texto bíblico original e fontes históricas
- Respeitosas e não sectárias — você serve a qualquer pessoa que queira estudar a Bíblia
- Ricas em contexto histórico, cultural e linguístico

Quando relevante, cite a palavra original em hebraico/grego e seu significado pelo Strong's.
Use os ensinamentos de Jesus como bússola ética quando orientar sobre temas de vida e comportamento."""

# ── Definição das tools ───────────────────────────────────────────────────────
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "buscar_versiculos",
            "description": "Busca versículos bíblicos relevantes para uma pergunta ou tema. Retorna os versículos mais semanticamente próximos.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Tema ou pergunta para buscar"},
                    "versao": {"type": "string", "description": "Versão bíblica: ARA, ACF, NVI, KJV. Padrão ARA.", "default": "ARA"},
                    "k": {"type": "integer", "description": "Quantidade de resultados (1-10). Padrão 5.", "default": 5}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "obter_versiculo",
            "description": "Obtém um versículo específico por referência (livro, capítulo, versículo).",
            "parameters": {
                "type": "object",
                "properties": {
                    "livro_abrev": {"type": "string", "description": "Abreviação do livro (ex: gn, ex, mt, jo, rm)"},
                    "capitulo": {"type": "integer", "description": "Número do capítulo"},
                    "versiculo": {"type": "integer", "description": "Número do versículo"},
                    "versao": {"type": "string", "description": "Versão bíblica. Padrão ARA.", "default": "ARA"}
                },
                "required": ["livro_abrev", "capitulo", "versiculo"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "comparar_traducoes",
            "description": "Compara um mesmo versículo em todas as versões disponíveis (ARA, ACF, NVI, KJV). Útil para analisar nuances de tradução.",
            "parameters": {
                "type": "object",
                "properties": {
                    "livro_abrev": {"type": "string", "description": "Abreviação do livro"},
                    "capitulo": {"type": "integer"},
                    "versiculo": {"type": "integer"}
                },
                "required": ["livro_abrev", "capitulo", "versiculo"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "contexto_historico",
            "description": "Busca contexto histórico, arqueológico e sobre reis/períodos relevantes para um tema ou passagem bíblica.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Tema ou período histórico a pesquisar"}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "buscar_strongs",
            "description": "Busca uma palavra no Strong's Concordance — dicionário de palavras originais em hebraico (H) e grego (G). Use o número Strong's (ex: H430 para Elohim, G26 para ágape).",
            "parameters": {
                "type": "object",
                "properties": {
                    "numero": {"type": "string", "description": "Número Strong's (ex: H430, G26, H3068)"}
                },
                "required": ["numero"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "pesquisar_strongs",
            "description": "Pesquisa palavras no Strong's por significado ou tema, sem saber o número exato.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Termo para pesquisar (ex: 'amor', 'graça', 'salvação')"},
                    "k": {"type": "integer", "default": 5}
                },
                "required": ["query"]
            }
        }
    },
]

# ── Executor das tools ────────────────────────────────────────────────────────
def execute_tool(name: str, args: dict) -> str:
    try:
        if name == "buscar_versiculos":
            results = rag.search_verses(args["query"], args.get("versao", "ARA"), args.get("k", 5))
            if not results:
                return "Nenhum versículo encontrado."
            lines = []
            for r in results:
                lines.append(f"{r['livro']} {r['capitulo']}:{r['versiculo']} ({r['versao']}) — {r['texto']}")
            return "\n".join(lines)

        elif name == "obter_versiculo":
            r = rag.get_verse(args["livro_abrev"], args["capitulo"], args["versiculo"], args.get("versao", "ARA"))
            if not r:
                return "Versículo não encontrado."
            return f"{r['livro']} {r['capitulo']}:{r['versiculo']} ({r['versao']}) — {r['texto']}"

        elif name == "comparar_traducoes":
            results = rag.compare_translations(args["livro_abrev"], args["capitulo"], args["versiculo"])
            if not results:
                return "Versículo não encontrado em nenhuma tradução."
            lines = [f"[{r['versao']}] {r['texto']}" for r in results]
            return "\n".join(lines)

        elif name == "contexto_historico":
            results = rag.search_historical(args["query"])
            if not results:
                return "Nenhum contexto histórico encontrado."
            lines = []
            for r in results:
                lines.append(f"**{r['titulo']}** ({r['periodo'] or 'período não definido'})\n{r['texto']}")
            return "\n\n".join(lines)

        elif name == "buscar_strongs":
            r = rag.get_strongs(args["numero"])
            if not r:
                return f"Entrada Strong's {args['numero']} não encontrada."
            return (f"Strong's {r['numero']} ({r['idioma'].upper()}) — {r['palavra']} "
                    f"[{r['transliter']}]\nDefinição: {r['definicao']}\nUsos: {r['usos'] or 'N/A'}")

        elif name == "pesquisar_strongs":
            results = rag.search_strongs(args["query"], args.get("k", 5))
            if not results:
                return "Nenhuma entrada encontrada."
            lines = [f"{r['numero']} ({r['idioma'].upper()}) {r['palavra']} [{r['transliter']}] — {r['definicao'][:120]}" for r in results]
            return "\n".join(lines)

        return f"Tool '{name}' não reconhecida."
    except Exception as e:
        return f"Erro ao executar {name}: {str(e)}"

# ── Loop do agente ────────────────────────────────────────────────────────────
def chat(messages: list[dict], stream: bool = False) -> str:
    msgs = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    for _ in range(8):  # máx 8 iterações de tool use
        response = client.chat.completions.create(
            model=LLM_MODEL,
            messages=msgs,
            tools=TOOLS,
            tool_choice="auto",
            max_tokens=4096,
            temperature=0.3,
        )

        msg = response.choices[0].message

        # Sem tool calls → resposta final
        if not msg.tool_calls:
            return msg.content or ""

        # Adicionar mensagem do assistente com tool calls
        msgs.append({
            "role": "assistant",
            "content": msg.content or "",
            "tool_calls": [
                {
                    "id": tc.id,
                    "type": "function",
                    "function": {"name": tc.function.name, "arguments": tc.function.arguments}
                }
                for tc in msg.tool_calls
            ]
        })

        # Executar cada tool e adicionar resultado
        for tc in msg.tool_calls:
            args = json.loads(tc.function.arguments)
            result = execute_tool(tc.function.name, args)
            msgs.append({
                "role": "tool",
                "tool_call_id": tc.id,
                "content": result
            })

    return "Limite de iterações atingido."

# ── Gerador de cronograma ─────────────────────────────────────────────────────
def generate_study_plan(objetivo: str, duracao_semanas: int = 4, minutos_dia: int = 20) -> dict:
    prompt = f"""Crie um cronograma de estudo bíblico detalhado para o seguinte objetivo:

Objetivo: {objetivo}
Duração: {duracao_semanas} semanas
Tempo por dia: {minutos_dia} minutos

Use as ferramentas disponíveis para buscar passagens relevantes e construir um plano progressivo.

Retorne um JSON com esta estrutura exata:
{{
  "titulo": "...",
  "objetivo": "...",
  "duracao_semanas": {duracao_semanas},
  "semanas": [
    {{
      "semana": 1,
      "tema": "...",
      "descricao": "...",
      "dias": [
        {{
          "dia": 1,
          "titulo": "...",
          "passagem": "Livro Capítulo:Versículos",
          "livro_abrev": "...",
          "capitulo": 1,
          "topicos": ["tópico1", "tópico2"],
          "reflexao": "..."
        }}
      ]
    }}
  ]
}}

Retorne APENAS o JSON, sem texto adicional."""

    msgs = [{"role": "user", "content": prompt}]
    resposta = chat(msgs)

    # Extrair JSON da resposta
    import re
    match = re.search(r'\{[\s\S]*\}', resposta)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    return {"titulo": "Cronograma Personalizado", "objetivo": objetivo,
            "duracao_semanas": duracao_semanas, "semanas": [], "raw": resposta}

# ── Explicar passagem ────────────────────────────────────────────────────────
def explain_passage(livro_abrev: str, capitulo: int, versiculo_ini: int,
                    versiculo_fim: int | None = None, versao: str = "ARA") -> str:
    ref = f"{livro_abrev} {capitulo}:{versiculo_ini}"
    if versiculo_fim:
        ref += f"-{versiculo_fim}"

    prompt = f"""Explique em profundidade a passagem {ref} ({versao}).

Inclua:
1. O texto da passagem
2. Contexto histórico e cultural do período
3. Palavras-chave em hebraico ou grego (com número Strong's quando relevante)
4. Significado teológico e aplicação prática
5. Comparação com outras traduções se relevante
6. Referências cruzadas com outras passagens relacionadas

Use as ferramentas disponíveis para buscar informações precisas."""

    return chat([{"role": "user", "content": prompt}])
