-- CareerPilot AI — PostgreSQL + pgvector Schema for Interview Knowledge RAG
-- Requires PostgreSQL 15+ with the pgvector extension installed.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS interview_knowledge_documents (
    doc_id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL,
    doc_type TEXT NOT NULL DEFAULT 'qa_pair',
    domain TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    question TEXT NOT NULL,
    ideal_answer TEXT NOT NULL,
    evaluation_criteria JSONB NOT NULL DEFAULT '[]'::jsonb,
    key_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
    follow_up_question TEXT NOT NULL,
    content_for_embedding TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    embedding vector(384) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ikd_domain_difficulty
    ON interview_knowledge_documents (domain, difficulty);

CREATE INDEX IF NOT EXISTS idx_ikd_question_id
    ON interview_knowledge_documents (question_id);

-- HNSW cosine distance index for fast approximate nearest-neighbor similarity search.
CREATE INDEX IF NOT EXISTS idx_ikd_embedding_hnsw
    ON interview_knowledge_documents
    USING hnsw (embedding vector_cosine_ops);
