import os
from dotenv import load_dotenv

load_dotenv()  # carrega .env da raiz do projeto

GROQ_API_KEY  = os.getenv("GROQ_API_KEY", "")
DB_URL        = os.getenv("DB_URL", "host=127.0.0.1 dbname=biblia_ai user=biblia_app password=SUA_SENHA_AQUI")
EMBED_MODEL   = "sentence-transformers/all-MiniLM-L6-v2"
LLM_MODEL     = "llama-3.3-70b-versatile"
DEFAULT_VERSAO = "ARA"
SEARCH_K      = 6

