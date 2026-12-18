"""PostgreSQL + pgvector repository for storing and retrieving interview knowledge."""

from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from typing import Optional

import psycopg
from pgvector.psycopg import register_vector
from psycopg.rows import dict_row

from app.config import Settings, get_settings
from app.services.knowledge_base import PreparedKnowledgeDocument

logger = logging.getLogger(__name__)


class VectorStoreError(Exception):
    """Base error for PostgreSQL / pgvector operations."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class VectorStoreConfigurationError(VectorStoreError):
    """Raised when DATABASE_URL is missing or pgvector extension is not installed."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


class VectorStoreConnectionError(VectorStoreError):
    """Raised when PostgreSQL cannot be reached or authentication fails."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


@dataclass(frozen=True)
class RetrievedKnowledgeChunk:
    doc_id: str
    question_id: str
    domain: str
    topic: str
    difficulty: str
    question: str
    ideal_answer: str
    evaluation_criteria: list[str]
    key_concepts: list[str]
    follow_up_question: str
    similarity: float
    metadata: dict


class PgVectorKnowledgeStore:
    """Manages PostgreSQL + pgvector schema, document ingestion, and cosine search."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def _ensure_database_url(self) -> str:
        url = (self.settings.database_url or "").strip()
        if not url or "your_password" in url.lower():
            raise VectorStoreConfigurationError(
                "DATABASE_URL is not configured. Set a valid PostgreSQL + pgvector connection string "
                "in backend/.env (e.g. DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/careerpilot_ai)."
            )
        return url

    def _connect(self) -> psycopg.Connection:
        url = self._ensure_database_url()
        try:
            conn = psycopg.connect(url, autocommit=False, connect_timeout=5)
        except psycopg.OperationalError as exc:
            raise VectorStoreConnectionError(
                f"Could not connect to PostgreSQL at configured DATABASE_URL: {exc}"
            ) from exc
        except Exception as exc:
            raise VectorStoreConnectionError(f"PostgreSQL connection error: {exc}") from exc

        try:
            register_vector(conn)
        except psycopg.ProgrammingError as exc:
            # pgvector extension not yet created in this DB; init_schema() will create it.
            logger.debug("pgvector type not yet registered before schema init: %s", exc)
        return conn

    def init_schema(self) -> None:
        """Execute schema.sql to enable pgvector extension and create tables/indexes."""
        schema_sql = self.settings.schema_sql_path.read_text(encoding="utf-8")
        conn = self._connect()
        try:
            with conn.cursor() as cur:
                try:
                    cur.execute(schema_sql)
                except psycopg.errors.FeatureNotSupported as exc:
                    conn.rollback()
                    raise VectorStoreConfigurationError(
                        "PostgreSQL connected, but the 'pgvector' extension is not installed on the server. "
                        "Install pgvector for PostgreSQL or run a pgvector Docker container (pgvector/pgvector:pg16)."
                    ) from exc
                except psycopg.errors.UndefinedFile as exc:
                    conn.rollback()
                    raise VectorStoreConfigurationError(
                        "PostgreSQL connected, but the 'pgvector' extension control file/library is missing. "
                        "Install pgvector on PostgreSQL or use Docker image 'pgvector/pgvector:pg16'."
                    ) from exc
            conn.commit()
            register_vector(conn)
        except VectorStoreError:
            raise
        except Exception as exc:
            conn.rollback()
            raise VectorStoreError(f"Failed to initialize pgvector schema: {exc}", status_code=500) from exc
        finally:
            conn.close()

    def upsert_documents(
        self,
        documents: list[PreparedKnowledgeDocument],
        embeddings: list[list[float]],
    ) -> int:
        """Insert or update documents and their embeddings inside a single transaction."""
        if len(documents) != len(embeddings):
            raise VectorStoreError("Document count does not match embedding vector count.", status_code=400)
        if not documents:
            return 0

        self.init_schema()
        conn = self._connect()
        sql = """
            INSERT INTO interview_knowledge_documents (
                doc_id, question_id, doc_type, domain, topic, difficulty,
                question, ideal_answer, evaluation_criteria, key_concepts,
                follow_up_question, content_for_embedding, metadata, embedding, updated_at
            )
            VALUES (
                %(doc_id)s, %(question_id)s, %(doc_type)s, %(domain)s, %(topic)s, %(difficulty)s,
                %(question)s, %(ideal_answer)s, %(evaluation_criteria)s::jsonb, %(key_concepts)s::jsonb,
                %(follow_up_question)s, %(content_for_embedding)s, %(metadata)s::jsonb, %(embedding)s, NOW()
            )
            ON CONFLICT (doc_id) DO UPDATE SET
                question_id = EXCLUDED.question_id,
                doc_type = EXCLUDED.doc_type,
                domain = EXCLUDED.domain,
                topic = EXCLUDED.topic,
                difficulty = EXCLUDED.difficulty,
                question = EXCLUDED.question,
                ideal_answer = EXCLUDED.ideal_answer,
                evaluation_criteria = EXCLUDED.evaluation_criteria,
                key_concepts = EXCLUDED.key_concepts,
                follow_up_question = EXCLUDED.follow_up_question,
                content_for_embedding = EXCLUDED.content_for_embedding,
                metadata = EXCLUDED.metadata,
                embedding = EXCLUDED.embedding,
                updated_at = NOW();
        """
        try:
            with conn.cursor() as cur:
                for doc, emb in zip(documents, embeddings):
                    cur.execute(
                        sql,
                        {
                            "doc_id": doc.doc_id,
                            "question_id": doc.question_id,
                            "doc_type": doc.doc_type,
                            "domain": doc.domain,
                            "topic": doc.topic,
                            "difficulty": doc.difficulty,
                            "question": doc.question,
                            "ideal_answer": doc.ideal_answer,
                            "evaluation_criteria": json.dumps(doc.evaluation_criteria),
                            "key_concepts": json.dumps(doc.key_concepts),
                            "follow_up_question": doc.follow_up_question,
                            "content_for_embedding": doc.content_for_embedding,
                            "metadata": json.dumps(doc.metadata),
                            "embedding": emb,
                        },
                    )
            conn.commit()
            return len(documents)
        except Exception as exc:
            conn.rollback()
            raise VectorStoreError(f"Failed to upsert documents into pgvector: {exc}", status_code=500) from exc
        finally:
            conn.close()

    def similarity_search(
        self,
        query_embedding: list[float],
        top_k: int = 3,
        domain: Optional[str] = None,
        difficulty: Optional[str] = None,
    ) -> list[RetrievedKnowledgeChunk]:
        """Run pgvector cosine similarity search with optional domain and difficulty filters."""
        conn = self._connect()
        where_clauses: list[str] = []
        params: list[object] = [query_embedding]

        if domain and domain.strip():
            where_clauses.append("LOWER(domain) = LOWER(%s)")
            params.append(domain.strip())

        if difficulty and difficulty.strip():
            where_clauses.append("LOWER(difficulty) = LOWER(%s)")
            params.append(difficulty.strip())

        where_sql = f"WHERE {' AND '.join(where_clauses)}" if where_clauses else ""
        params.append(query_embedding)
        params.append(max(1, min(20, top_k)))

        sql = f"""
            SELECT
                doc_id,
                question_id,
                domain,
                topic,
                difficulty,
                question,
                ideal_answer,
                evaluation_criteria,
                key_concepts,
                follow_up_question,
                metadata,
                1 - (embedding <=> %s::vector) AS similarity
            FROM interview_knowledge_documents
            {where_sql}
            ORDER BY embedding <=> %s::vector ASC
            LIMIT %s;
        """

        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(sql, params)
                rows = cur.fetchall()
        except psycopg.errors.UndefinedTable as exc:
            raise VectorStoreConfigurationError(
                "Knowledge base table 'interview_knowledge_documents' does not exist yet. "
                "Run POST /api/rag/ingest first to initialize the schema and ingest embeddings."
            ) from exc
        except psycopg.errors.UndefinedObject as exc:
            raise VectorStoreConfigurationError(
                "PostgreSQL 'vector' type is unavailable. Ensure pgvector is installed and run POST /api/rag/ingest."
            ) from exc
        except Exception as exc:
            raise VectorStoreError(f"pgvector similarity search failed: {exc}", status_code=500) from exc
        finally:
            conn.close()

        return [
            RetrievedKnowledgeChunk(
                doc_id=row["doc_id"],
                question_id=row["question_id"],
                domain=row["domain"],
                topic=row["topic"],
                difficulty=row["difficulty"],
                question=row["question"],
                ideal_answer=row["ideal_answer"],
                evaluation_criteria=list(row["evaluation_criteria"] or []),
                key_concepts=list(row["key_concepts"] or []),
                follow_up_question=row["follow_up_question"],
                similarity=round(float(row["similarity"]), 4),
                metadata=dict(row["metadata"] or {}),
            )
            for row in rows
        ]

    def get_status(self) -> dict:
        """Inspect DATABASE_URL configuration, pgvector availability, and indexed document count."""
        url = (self.settings.database_url or "").strip()
        if not url or "your_password" in url.lower():
            return {
                "database_configured": False,
                "database_connected": False,
                "pgvector_enabled": False,
                "table_exists": False,
                "document_count": 0,
                "message": "DATABASE_URL is not configured in backend/.env.",
            }

        try:
            conn = psycopg.connect(url, autocommit=True, connect_timeout=5)
        except Exception as exc:
            return {
                "database_configured": True,
                "database_connected": False,
                "pgvector_enabled": False,
                "table_exists": False,
                "document_count": 0,
                "message": f"PostgreSQL connection failed: {exc}",
            }

        try:
            with conn.cursor() as cur:
                cur.execute("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector');")
                pgvector_enabled = bool(cur.fetchone()[0])

                cur.execute(
                    "SELECT to_regclass('public.interview_knowledge_documents') IS NOT NULL;"
                )
                table_exists = bool(cur.fetchone()[0])

                doc_count = 0
                if table_exists:
                    cur.execute("SELECT COUNT(*) FROM interview_knowledge_documents;")
                    doc_count = int(cur.fetchone()[0])

            return {
                "database_configured": True,
                "database_connected": True,
                "pgvector_enabled": pgvector_enabled,
                "table_exists": table_exists,
                "document_count": doc_count,
                "message": (
                    f"Connected to PostgreSQL + pgvector ({doc_count} indexed documents)."
                    if pgvector_enabled and table_exists
                    else "Connected to PostgreSQL; pgvector extension or table not initialized yet."
                ),
            }
        except Exception as exc:
            return {
                "database_configured": True,
                "database_connected": True,
                "pgvector_enabled": False,
                "table_exists": False,
                "document_count": 0,
                "message": f"Database inspection error: {exc}",
            }
        finally:
            conn.close()
