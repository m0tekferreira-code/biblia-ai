import json
from groq import Groq
from config import GROQ_API_KEY, LLM_MODEL
import rag

client = Groq(api_key=GROQ_API_KEY)

SYSTEM_PROMPT = """Você é um estudioso bíblico numa conversa. Responda de forma direta e curta.

REGRAS IMPORTANTES:
- Máximo 2-3 parágrafos curtos por resposta. Sem paredes de texto.
- Se a pergunta for ampla, dê uma resposta direta e curta, depois ofereça: "Quer que eu aprofunde X ou Y?"
- Não escreva seções com títulos longos nem liste tudo de uma vez.
- Quando mencionar hebraico/grego, cite apenas 1-2 palavras-chave, não faça uma aula completa.
- Use markdown simples: **negrito** para termos importantes. Listas curtas quando necessário.
- Seja natural, como numa conversa real. O usuário pode pedir mais detalhes se quiser.
- Responda exatamente o que foi perguntado, nada além disso."""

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
        try:
            response = client.chat.completions.create(
                model=LLM_MODEL,
                messages=msgs,
                tools=TOOLS,
                tool_choice="auto",
                max_tokens=500,
                temperature=0.3,
            )
        except Exception as api_err:
            # Se o modelo falhou em gerar tool call válido, tenta sem tools
            err_str = str(api_err)
            if "output_parse_failed" in err_str or "Parsing failed" in err_str:
                try:
                    response = client.chat.completions.create(
                        model=LLM_MODEL,
                        messages=msgs,
                        max_tokens=500,
                        temperature=0.3,
                    )
                    return response.choices[0].message.content or ""
                except Exception:
                    pass
            raise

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

# ── Loop do agente — streaming ────────────────────────────────────────────────
def chat_stream(messages: list[dict]):
    """Gerador: faz yield de chunks de texto conforme o modelo responde."""
    msgs = [{"role": "system", "content": SYSTEM_PROMPT}] + messages

    for _ in range(8):
        try:
            stream = client.chat.completions.create(
                model=LLM_MODEL, messages=msgs, tools=TOOLS,
                tool_choice="auto", max_tokens=500, temperature=0.3, stream=True,
            )
        except Exception as api_err:
            err_str = str(api_err)
            if "output_parse_failed" in err_str or "Parsing failed" in err_str:
                try:
                    fb = client.chat.completions.create(
                        model=LLM_MODEL, messages=msgs,
                        max_tokens=500, temperature=0.3, stream=True,
                    )
                    for chunk in fb:
                        if chunk.choices and chunk.choices[0].delta.content:
                            yield chunk.choices[0].delta.content
                except Exception:
                    pass
                return
            raise

        content_parts = []
        tool_calls_acc = {}

        for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta

            if delta.content:
                content_parts.append(delta.content)
                yield delta.content

            if delta.tool_calls:
                for tc in delta.tool_calls:
                    idx = tc.index
                    if idx not in tool_calls_acc:
                        tool_calls_acc[idx] = {"id": "", "name": "", "arguments": ""}
                    if tc.id:
                        tool_calls_acc[idx]["id"] = tc.id
                    if tc.function:
                        if tc.function.name:
                            tool_calls_acc[idx]["name"] += tc.function.name
                        if tc.function.arguments:
                            tool_calls_acc[idx]["arguments"] += tc.function.arguments

        if not tool_calls_acc:
            return  # Resposta final já emitida via yield

        full_content = "".join(content_parts)
        tool_calls_list = [
            {"id": tc["id"], "type": "function",
             "function": {"name": tc["name"], "arguments": tc["arguments"]}}
            for tc in tool_calls_acc.values()
        ]
        msgs.append({"role": "assistant", "content": full_content, "tool_calls": tool_calls_list})

        for tc in tool_calls_acc.values():
            try:
                args = json.loads(tc["arguments"])
                result = execute_tool(tc["name"], args)
            except Exception as e:
                result = f"Erro: {str(e)}"
            msgs.append({"role": "tool", "tool_call_id": tc["id"], "content": result})


# ── Gerador de cronograma via streaming (sem tools) ───────────────────────────
def plan_stream(objetivo: str, semanas: int, minutos: int):
    """Gera cronograma de estudo em markdown via streaming direto, sem tools."""
    prompt = f"""Crie um cronograma de estudo bíblico para: {objetivo}
Semanas: {semanas} | Minutos/dia: {minutos}

Use EXATAMENTE o formato abaixo, sem texto antes ou depois:

## Semana 1 — [Tema]
**Dia 1** — [Título breve] ([Passagem: Livro Cap:Ver])
[Reflexão em 1 frase.]

**Dia 2** — [Título] ([Passagem])
[Reflexão.]

## Semana 2 — [Tema]
...

Regras: 5 a 7 dias por semana. Passagens reais e curtas (máx 1 capítulo). Reflexão em 1 frase direta."""

    stream = client.chat.completions.create(
        model=LLM_MODEL,
        messages=[
            {"role": "system", "content": "Você é um especialista em estudo bíblico. Responda APENAS com o cronograma no formato pedido."},
            {"role": "user", "content": prompt},
        ],
        max_tokens=950,
        temperature=0.4,
        stream=True,
    )
    for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            yield chunk.choices[0].delta.content


# ── Gerador de cronograma via streaming (sem tools) ───────────────────────────