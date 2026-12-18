# CareerPilot AI — RAG Pipeline Setup & Usage Guide

This guide documents the **Retrieval-Augmented Generation (RAG)** pipeline built for the CareerPilot AI Interview Coach using **Sentence Transformers**, **PostgreSQL + pgvector**, **FastAPI**, and **Gemini AI**.

---

## Architecture Overview

1. **Knowledge Base (`backend/app/services/knowledge_base.py`):**
   - Loads and validates `src/data/interview-knowledge/interview_knowledge_dataset.json` (50 structured questions across Python, Java, AI/ML, Web Development, and HR).
   - Organizes `question`, `ideal_answer`, `key_concepts`, `evaluation_criteria`, and `follow_up_question` into `PreparedKnowledgeDocument` records with full metadata.
2. **Embeddings (`backend/app/services/embedding_service.py`):**
   - Uses `sentence-transformers/all-MiniLM-L6-v2` (384 dimensions, L2-normalized vectors for cosine similarity).
3. **Vector Database (`backend/app/db/schema.sql` & `backend/app/services/vector_store.py`):**
   - Stores embeddings (`vector(384)`), document text, and `JSONB` metadata in `interview_knowledge_documents`.
   - Creates an HNSW cosine index (`vector_cosine_ops`) and `(domain, difficulty)` metadata index.
4. **Retrieval & Gemini Evaluation (`backend/app/services/rag_service.py` & `gemini_service.py`):**
   - Embeds incoming student question/answer text, runs pgvector cosine search with optional `domain` and `difficulty` filters, and injects the top-k retrieved rubrics into Gemini with a technical-accuracy guardrail so retrieved snippets guide grading without overriding valid technical truths.

---

## Environment Variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

# PostgreSQL + pgvector connection string
DATABASE_URL=postgresql://postgres:your_password@127.0.0.1:5432/careerpilot_ai

EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
EMBEDDING_DIMENSION=384
RAG_TOP_K=3
```

---

## PostgreSQL + pgvector Setup

### Option A: Docker (Recommended for Instant pgvector)

```powershell
docker run --name careerpilot-pgvector `
  -e POSTGRES_PASSWORD=postgres `
  -e POSTGRES_DB=careerpilot_ai `
  -p 5432:5432 `
  -d pgvector/pgvector:pg16
```

Set `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/careerpilot_ai` in `backend/.env`.

### Option B: Existing Local PostgreSQL (Windows / Linux)

1. Install the **pgvector** extension matching your PostgreSQL major version (e.g., PostgreSQL 18 requires `vector.control` and `vector.dll` in `C:\Program Files\PostgreSQL\18\share\extension\` and `lib\`).
2. Create the target database:
   ```sql
   CREATE DATABASE careerpilot_ai;
   ```
3. Run `backend/app/db/schema.sql` or let `POST /api/rag/ingest` initialize the extension and table automatically.

---

## RAG API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/rag/status` | Check embedding model, `DATABASE_URL`, `pgvector` extension, and indexed document count. |
| `POST` | `/api/rag/ingest` | Validate dataset, generate 384-dim embeddings, initialize `pgvector` schema, and upsert all 50 records. |
| `POST` | `/api/rag/search` | Semantic cosine similarity search with optional `domain`, `difficulty`, and `top_k` filters. |
| `POST` | `/api/rag/evaluate` | Retrieve top-k matching rubrics from `pgvector` and evaluate a student's answer with Gemini. |
| `POST` | `/api/rag/test-retrieval` | Run retrieval relevance checks across all 5 domains and verify top-k hit accuracy. |

### Example `curl` / PowerShell Flow

```powershell
# 1. Check status
Invoke-RestMethod http://127.0.0.1:8000/api/rag/status

# 2. Ingest the 50-question knowledge base
Invoke-RestMethod -Method Post http://127.0.0.1:8000/api/rag/ingest

# 3. Run semantic search with domain + difficulty filter
Invoke-RestMethod -Method Post http://127.0.0.1:8000/api/rag/search `
  -ContentType "application/json" `
  -Body '{"query":"How does Python GIL affect CPU-bound threads?","domain":"Python","difficulty":"Advanced","top_k":3}'

# 4. Run retrieval test suite
Invoke-RestMethod -Method Post http://127.0.0.1:8000/api/rag/test-retrieval -ContentType "application/json" -Body '{}'
```
