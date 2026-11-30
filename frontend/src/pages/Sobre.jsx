import { ExternalLink, BookOpen, Brain, Network, Cpu, Database, Search, MessageSquare, Calendar, Hash, Server, Terminal, CheckCircle, Github } from 'lucide-react'

function Section({ title, children }) {
  return (
    <div className="mb-14">
      <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 pb-3 border-b border-gray-200 dark:border-zinc-800">
        {title}
      </h2>
      {children}
    </div>
  )
}

function ConceptCard({ icon: Icon, tag, title, what, how, color }) {
  const colors = {
    purple: 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900/50 text-purple-700 dark:text-purple-300',
    blue:   'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-300',
    amber:  'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-300',
    emerald:'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300',
  }
  return (
    <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-5">
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border mb-4 ${colors[color]}`}>
        <Icon className="w-3.5 h-3.5" />
        {tag}
      </div>
      <h3 className="font-semibold text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-sm text-gray-500 dark:text-zinc-400 leading-relaxed mb-3">{what}</p>
      <div className="flex items-start gap-2 p-3 bg-gray-50 dark:bg-zinc-800/60 rounded-xl">
        <CheckCircle className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
        <p className="text-xs text-gray-600 dark:text-zinc-300 leading-relaxed">{how}</p>
      </div>
    </div>
  )
}

function Code({ children, label }) {
  return (
    <div className="mb-4">
      {label && <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mb-2">{label}</p>}
      <pre className="bg-zinc-950 dark:bg-zinc-900 border border-zinc-800 text-green-400 text-xs leading-relaxed p-4 rounded-xl overflow-x-auto font-mono">
        {children}
      </pre>
    </div>
  )
}

function Step({ n, title, children }) {
  return (
    <div className="flex gap-4 mb-6">
      <div className="flex-shrink-0 w-7 h-7 gradient-bg rounded-full flex items-center justify-center text-white text-xs font-bold mt-0.5">
        {n}
      </div>
      <div className="flex-1">
        <p className="font-semibold text-gray-900 dark:text-white text-sm mb-2">{title}</p>
        {children}
      </div>
    </div>
  )
}

const MCP_TOOLS = [
  { name: 'get_verse',              desc: 'Busca um versículo específico por livro, capítulo e versículo' },
  { name: 'search_bible',           desc: 'Busca semântica na Bíblia por tema ou palavra (RAG)' },
  { name: 'compare_translations',   desc: 'Compara ARA, ACF, NVI e KJV lado a lado' },
  { name: 'get_historical_context', desc: 'Retorna contexto histórico e arqueológico de um período' },
  { name: 'lookup_strongs',         desc: 'Consulta uma entrada da Concordância de Strong (H123 / G456)' },
  { name: 'search_strongs',         desc: 'Busca semântica no Strong\'s por palavra em qualquer idioma' },
  { name: 'get_chapter',            desc: 'Retorna um capítulo inteiro de um livro' },
  { name: 'list_books',             desc: 'Lista todos os livros indexados com abreviações' },
]

export default function Sobre() {
  return (
    <div className="min-h-full bg-gray-50 dark:bg-zinc-950">
      {/* Hero */}
      <div className="gradient-bg px-8 pt-10 pb-10 text-white">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 bg-white/15 rounded-full px-3 py-1 text-sm mb-5">
            <BookOpen className="w-3.5 h-3.5" />
            Sobre o projeto
          </div>
          <h1 className="text-3xl font-bold mb-4 leading-snug">
            Bíblia.AI — Estudo bíblico<br />com engenharia de IA
          </h1>
          <p className="text-white/80 leading-relaxed max-w-xl">
            Um projeto que prova na prática os 4 conceitos centrais de engenharia de IA — LLM, RAG, Agente e MCP —
            usando a Bíblia como domínio de conhecimento. Construído do zero sobre uma VPS com recursos mínimos,
            sem custo de IA graças ao Groq free tier.
          </p>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 md:px-8 md:py-10">

        {/* Por que existe */}
        <Section title="Por que este projeto existe">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-6">
            <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed mb-4">
              O Bíblia.AI nasceu da necessidade de <strong className="text-gray-900 dark:text-white">demonstrar engenharia de IA de forma concreta e funcional</strong>,
              não apenas teórica. Em vez de um projeto genérico de chatbot, a escolha foi um domínio real com dados ricos,
              múltiplas línguas antigas, contexto histórico milênar e uma audiência que genuinamente se beneficia de acesso
              mais profundo ao texto.
            </p>
            <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed mb-4">
              A Bíblia é um corpus ideal para engenharia de IA: 66 livros, ~31k versículos por versão, 4 versões em 2 idiomas,
              um léxico original em hebraico e grego (Strong's com 14k entradas), e 3.000 anos de contexto histórico e arqueológico.
              Tudo isso com dados públicos e de domínio público.
            </p>
            <p className="text-sm text-gray-700 dark:text-zinc-300 leading-relaxed">
              O resultado é um app que qualquer pessoa pode usar para estudar a Bíblia com profundidade de scholar —
              e que serve como portfólio técnico mostrando LLM, RAG, Agente e MCP funcionando em produção.
            </p>
          </div>
        </Section>

        {/* Conceitos de IA */}
        <Section title="Conceitos de IA demonstrados">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <ConceptCard
              icon={Cpu}
              tag="LLM"
              color="purple"
              title="Modelo de Linguagem (LLM)"
              what="O cérebro do sistema. Recebe uma pergunta em linguagem natural e gera uma resposta coerente e informativa, sem precisar de regras programadas."
              how="Groq rodando llama-3.3-70b-versatile — 70 bilhões de parâmetros, resposta em ~1s. Sem custo via free tier. Usado no Agente IA e nas explicações de passagens."
            />
            <ConceptCard
              icon={Database}
              tag="RAG"
              color="blue"
              title="Retrieval-Augmented Generation"
              what="Combina busca semântica com geração de texto. Em vez de o LLM 'inventar' respostas, ele recebe trechos relevantes recuperados do banco de dados antes de responder."
              how="pgvector no PostgreSQL 16 com índice HNSW. Modelo all-MiniLM-L6-v2 gera embeddings de 384 dimensões. 124k versículos e 14k entradas Strong's pesquisáveis por significado, não apenas palavra-chave."
            />
            <ConceptCard
              icon={Brain}
              tag="AGENTE"
              color="amber"
              title="Agente com Ferramentas"
              what="Um LLM que não apenas responde — ele decide qual ferramenta usar, executa, analisa o resultado e decide se precisa de mais informações antes de responder ao usuário."
              how="Loop ReAct (Reason + Act) com 8 iterações máximas. 6 ferramentas disponíveis: buscar versículos, obter versículo, comparar traduções, contexto histórico, lookup Strong's, pesquisar Strong's. Implementado via function calling nativo do Groq."
            />
            <ConceptCard
              icon={Network}
              tag="MCP"
              color="emerald"
              title="Model Context Protocol"
              what="Protocolo aberto da Anthropic que permite qualquer agente externo — Claude Desktop, outros LLMs, pipelines de automação — chamar as ferramentas da Bíblia.AI de forma padronizada."
              how="Python MCP SDK 2.3.0, transporte HTTP/SSE. 8 tools expostas publicamente sem SSH nem autenticação. Qualquer cliente MCP-compatível conecta via URL direta."
            />
          </div>
          <div className="p-4 bg-purple-50 dark:bg-purple-950/30 border border-purple-100 dark:border-purple-900/40 rounded-xl text-sm text-purple-700 dark:text-purple-300">
            <strong>Stack completa:</strong> PostgreSQL 16 + pgvector → FastAPI + Uvicorn → React + Tailwind → Nginx + Let's Encrypt —
            tudo em uma VPS Ubuntu com 2 vCPUs e 4GB RAM.
          </div>
        </Section>

        {/* Como usar o MCP */}
        <Section title="Como usar o MCP Server">
          <div className="flex items-center gap-2 mb-5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50">
              <Server className="w-3 h-3" /> HTTP/SSE
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/50">
              Sem SSH
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-zinc-800 text-gray-600 dark:text-zinc-300 border border-gray-200 dark:border-zinc-700">
              Sem autenticação
            </span>
          </div>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mb-6 leading-relaxed">
            O MCP Server está exposto publicamente via HTTP/SSE em <code className="text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-1.5 py-0.5 rounded text-xs font-mono">bible.edsonferreirajr.com.br/mcp/sse</code>.
            Sem SSH, sem instalação — qualquer cliente MCP conecta diretamente pela URL.
          </p>

          <Step n="1" title="Configurar no Claude Desktop (Windows / Mac)">
            <p className="text-sm text-gray-500 dark:text-zinc-400 mb-3">
              Abra o arquivo de configuração do Claude Desktop e adicione o servidor com tipo <code className="text-purple-600 dark:text-purple-400 text-xs bg-purple-50 dark:bg-purple-950/40 px-1 rounded">sse</code>:
            </p>
            <Code label="Windows: %APPDATA%\Claude\claude_desktop_config.json">
{`{
  "mcpServers": {
    "biblia-ai": {
      "type": "sse",
      "url": "https://bible.edsonferreirajr.com.br/mcp/sse"
    }
  }
}`}
            </Code>
            <Code label="Mac: ~/Library/Application Support/Claude/claude_desktop_config.json">
{`{
  "mcpServers": {
    "biblia-ai": {
      "type": "sse",
      "url": "https://bible.edsonferreirajr.com.br/mcp/sse"
    }
  }
}`}
            </Code>
            <p className="text-xs text-gray-400 dark:text-zinc-500">
              Reinicie o Claude Desktop após salvar. O servidor aparecerá automaticamente na lista de ferramentas disponíveis.
            </p>
          </Step>

          <Step n="2" title="Inspecionar com o MCP Inspector">
            <p className="text-sm text-gray-500 dark:text-zinc-400 mb-3">
              Para explorar e testar as 8 tools visualmente (sem nada instalado além do Node.js):
            </p>
            <Code label="Terminal">
{`npx @modelcontextprotocol/inspector`}
            </Code>
            <p className="text-xs text-gray-400 dark:text-zinc-500 mb-3">
              No Inspector, selecione transporte <strong>SSE</strong> e cole a URL:
            </p>
            <Code>
{`https://bible.edsonferreirajr.com.br/mcp/sse`}
            </Code>
          </Step>

          <Step n="3" title="Usar em qualquer cliente MCP">
            <p className="text-sm text-gray-500 dark:text-zinc-400 mb-3">
              Qualquer framework que suporte MCP SSE (LangChain, CrewAI, AutoGen, Continue, Cursor...) pode se conectar com a mesma URL:
            </p>
            <Code label="Python (mcp-client)">
{`from mcp.client.sse import sse_client

async with sse_client("https://bible.edsonferreirajr.com.br/mcp/sse") as (r, w):
    # r = read stream, w = write stream
    # listar tools, chamar get_verse, search_bible, etc.
    pass`}
            </Code>
          </Step>

          {/* Tools table */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-800">
              <p className="text-xs font-bold text-gray-500 dark:text-zinc-400 uppercase tracking-wider">
                8 tools disponíveis
              </p>
            </div>
            {MCP_TOOLS.map((t, i) => (
              <div key={t.name} className={`flex items-start gap-3 px-5 py-3 ${i < MCP_TOOLS.length - 1 ? 'border-b border-gray-100 dark:border-zinc-800/60' : ''}`}>
                <Terminal className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                <div>
                  <code className="text-sm font-mono font-semibold text-purple-600 dark:text-purple-400">{t.name}</code>
                  <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">{t.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Exemplo de chamada (Claude Desktop)</p>
            <p className="text-sm text-green-400 font-mono">
              {'"Qual o significado original de \'amor\' em João 3:16? Use o Strong\'s."'}
            </p>
            <p className="text-xs text-zinc-500 mt-2">
              → O agente chama <span className="text-purple-400">get_verse</span>, depois <span className="text-purple-400">lookup_strongs</span> com G26 (ἀγάπη) e retorna análise completa.
            </p>
          </div>
        </Section>

        {/* Dados técnicos */}
        <Section title="Números do projeto">
          <div className="grid grid-cols-3 gap-3">
            {[
              ['124.399', 'versículos indexados', 'ARA + ACF + NVI + KJV'],
              ['14.298',  "entradas Strong's",    'Hebraico (H) + Grego (G)'],
              ['384',     'dimensões de embedding','all-MiniLM-L6-v2'],
              ['8',       'tools MCP',             'disponíveis para agentes externos'],
              ['6',       'tools do Agente',       'function calling Groq nativo'],
              ['4',       'conceitos de IA',       'LLM + RAG + Agente + MCP'],
            ].map(([val, label, sub]) => (
              <div key={label} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-4">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{val}</p>
                <p className="text-xs font-semibold text-gray-700 dark:text-zinc-300 mt-0.5">{label}</p>
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Criador */}
        <Section title="Quem construiu">
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-2xl p-6 flex items-start gap-5">
            <div className="w-14 h-14 gradient-bg rounded-2xl flex items-center justify-center text-white text-xl font-bold shrink-0">
              EF
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 dark:text-white text-base mb-0.5">Edson Ferreira Jr.</h3>
              <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 mb-3 uppercase tracking-wider">
                Engenheiro de IA
              </p>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mb-3">
                Construiu este projeto do zero —
                arquitetura, backend, banco de dados, frontend e infraestrutura — para demonstrar
                na prática os conceitos centrais que definem o estado da arte em aplicações de IA em 2026.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://www.linkedin.com/in/edson-ferreira-jr/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 gradient-bg text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                  LinkedIn
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://github.com/m0tekferreira-code/biblia-ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-900 dark:bg-zinc-800 text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity border border-gray-700 dark:border-zinc-700"
                >
                  <Github className="w-4 h-4" />
                  Código no GitHub
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </Section>

        {/* Footer note */}
        <div className="text-center py-6 border-t border-gray-200 dark:border-zinc-800">
          <p className="text-xs text-gray-400 dark:text-zinc-600">
            Bíblia.AI · Open source · Dados bíblicos de domínio público ·
            {' '}
            <a href="https://github.com/m0tekferreira-code/biblia-ai" target="_blank" rel="noopener noreferrer"
               className="text-purple-500 hover:underline">
              GitHub
            </a>
            {' · '}
            <a href="https://bible.edsonferreirajr.com.br/api/mcp-info" target="_blank" rel="noopener noreferrer"
               className="text-purple-500 hover:underline">
              MCP Info API
            </a>
          </p>
        </div>

      </div>
    </div>
  )
}
