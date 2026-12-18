"""Application configuration and environment loading."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Load environment variables from backend/.env first, then project root .env if present.
load_dotenv(BACKEND_DIR / ".env", override=False)
load_dotenv(PROJECT_ROOT / ".env", override=False)


@dataclass(frozen=True)
class Settings:
    """Centralized backend settings loaded from environment variables."""

    app_name: str = "CareerPilot AI Interview Coach API"
    app_version: str = "1.0.0"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    database_url: str = ""
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    embedding_dimension: int = 384
    rag_top_k: int = 3
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")
    dataset_path: Path = PROJECT_ROOT / "src" / "data" / "interview-knowledge" / "interview_knowledge_dataset.json"
    prompt_config_path: Path = PROJECT_ROOT / "src" / "features" / "interview" / "prompts" / "interviewerPromptConfig.json"
    system_prompt_path: Path = PROJECT_ROOT / "src" / "features" / "interview" / "prompts" / "interviewerSystemPrompt.md"
    schema_sql_path: Path = BACKEND_DIR / "app" / "db" / "schema.sql"
    interview_schema_sql_path: Path = BACKEND_DIR / "app" / "db" / "interview_schema.sql"
    jobs_schema_sql_path: Path = BACKEND_DIR / "app" / "db" / "jobs_schema.sql"


def get_settings() -> Settings:
    """Read current environment variables dynamically so test overrides work cleanly."""
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    model = (os.getenv("GEMINI_MODEL") or "gemini-2.5-flash").strip()
    database_url = (os.getenv("DATABASE_URL") or "").strip()
    embedding_model = (os.getenv("EMBEDDING_MODEL") or "sentence-transformers/all-MiniLM-L6-v2").strip()
    embedding_dim = int(os.getenv("EMBEDDING_DIMENSION") or "384")
    rag_top_k = int(os.getenv("RAG_TOP_K") or "3")
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())
    return Settings(
        gemini_api_key=api_key,
        gemini_model=model,
        database_url=database_url,
        embedding_model=embedding_model,
        embedding_dimension=embedding_dim,
        rag_top_k=rag_top_k,
        cors_origins=origins,
    )
