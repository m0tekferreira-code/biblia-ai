# 📖 Bíblia.AI

Aplicação web de estudo bíblico com inteligência artificial — busca semântica, agente de estudo, explorador de passagens, cronograma personalizado e análise de vocabulário em hebraico/grego.

🌐 **Demo ao vivo:** [bible.edsonferreirajr.com.br](https://bible.edsonferreirajr.com.br)

---

## ✨ Funcionalidades

| Página | Descrição |
|---|---|
| **Dashboard** | Versículo do dia com contexto histórico e anotações pessoais |
| **Explorador de Passagens** | Busca por referência ou tema, comparação de traduções (ARA, ACF, NVI, KJV), explicação por IA com streaming |
| **Agente de Estudo** | Chat com IA especializada em teologia — faz buscas na Bíblia, explica passagens, responde perguntas |
| **Cronograma de Estudo** | Gera plano personalizado com IA, checklist interativo, salvo localmente, exportável em PDF |
| **Strong's** | Dicionário de hebraico e grego — busca por número ou palavra, raiz, transliteração |

---

## 🏗️ Arquitetura

```
biblia-ai/
├── backend/              # API Python (FastAPI)
│   ├── main.py           # Endpoints REST + SSE (streaming)
│   ├── agent.py          # Agente LLM com tools (Groq + LangChain-style)
│   ├── rag.py            # Busca semântica vetorial (pgvector)
│   ├── config.py         # Configurações via variáveis de ambiente
│   ├── mcp_server.py     # Servidor MCP para integração com Claude
│   └── requirements.txt
└── frontend/             # SPA React
    └── src/
        ├── pages/        # Dashboard, Explorador, Agente, Cronograma, Strongs
        ├── components/   # Layout, navegação
        └── api.js        # Funções de acesso à API (REST + SSE)
```

---

## 🛠️ Stack

**Backend**
- [FastAPI](https://fastapi.tiangolo.com/) — API assíncrona
- [Groq](https://console.groq.com/) — LLM `llama-3.3-70b-versatile` via API (rápido e gratuito)
- [pgvector](https://github.com/pgvector/pgvector) — Busca semântica por similaridade de embeddings no PostgreSQL
- [sentence-transformers](https://www.sbert.net/) — Embeddings `all-MiniLM-L6-v2`
- Streaming SSE — respostas em tempo real (typewriter effect)

**Frontend**
- [React 18](https://react.dev/) + [Vite](https://vitejs.dev/)
- [Tailwind CSS](https://tailwindcss.com/) — estilização utility-first
- [react-markdown](https://github.com/remarkjs/react-markdown) — renderização de markdown nas respostas
- [lucide-react](https://lucide.dev/) — ícones

**Infra**
- VPS com Nginx (proxy reverso) + systemd (serviço Python)
- PostgreSQL 16 com extensão pgvector
- Traduções bíblicas: ARA, ACF, NVI, KJV

---

## 🚀 Como rodar localmente

### Pré-requisitos

- Python 3.11+
- PostgreSQL 16+ com extensão `pgvector`
- Node.js 18+
- Conta na [Groq](https://console.groq.com/) (gratuita) para obter a API key

### 1. Clone o repositório

```bash
git clone https://github.com/m0tekferreira-code/biblia-ai.git
cd biblia-ai
```

### 2. Configure o backend

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Crie o arquivo .env a partir do exemplo
cp .env.example .env
# Edite .env e preencha GROQ_API_KEY e DB_URL
```

### 3. Configure o banco de dados

```sql
-- No PostgreSQL
CREATE DATABASE biblia_ai;
CREATE USER biblia_app WITH PASSWORD 'sua_senha';
GRANT ALL PRIVILEGES ON DATABASE biblia_ai TO biblia_app;

-- Dentro do banco
CREATE EXTENSION IF NOT EXISTS vector;
```

Depois indexe as escrituras (faça o download dos arquivos de texto das traduções e rode o indexador):

```bash
python indexer.py    # indexa os versículos com embeddings
```

### 4. Inicie o backend

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 5. Configure e inicie o frontend

```bash
cd ../frontend
npm install
npm run dev        # desenvolvimento com hot-reload
# ou
npm run build      # build de produção em dist/
```

Acesse `http://localhost:5173` no navegador.

---

## ⚙️ Variáveis de ambiente

Crie `backend/.env` baseado em `backend/.env.example`:

| Variável | Descrição | Exemplo |
|---|---|---|
| `GROQ_API_KEY` | Chave da API Groq | `gsk_xxx...` |
| `DB_URL` | String de conexão PostgreSQL | `host=127.0.0.1 dbname=biblia_ai user=biblia_app password=xxx` |

---

## 🔌 API — Principais Endpoints

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/chat/stream` | Chat com agente (SSE streaming) |
| `POST` | `/api/study-plan/stream` | Gera cronograma de estudo (SSE streaming) |
| `POST` | `/api/search` | Busca semântica por tema ou trecho |
| `GET` | `/api/verse/{livro}/{cap}/{ver}` | Versículo específico |
| `GET` | `/api/compare/{livro}/{cap}/{ver}` | Versículo em todas as traduções |
| `POST` | `/api/explain` | Explicação de passagem por IA |
| `GET` | `/api/chapter/{livro}/{cap}` | Capítulo completo |
| `GET` | `/api/strongs/{numero}` | Verbete Strong's (hebraico/grego) |
| `GET` | `/api/historical` | Contexto histórico de um período |

---

## 📋 Traduções disponíveis

- **ARA** — Almeida Revista e Atualizada
- **ACF** — Almeida Corrigida Fiel
- **NVI** — Nova Versão Internacional
- **KJV** — King James Version (inglês)

---

## 📄 Licença

MIT — sinta-se livre para usar, modificar e distribuir.
