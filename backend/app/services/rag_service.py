"""Orchestration service for the CareerPilot AI RAG pipeline."""

from __future__ import annotations

from typing import Optional

from app.config import Settings, get_settings
from app.models.rag import (
    IngestResponse,
    RagEvaluateRequest,
    RagEvaluateResponse,
    RagStatusResponse,
    RetrievalTestCase,
    RetrievalTestCaseResult,
    RetrievalTestRequest,
    RetrievalTestResponse,
    RetrievedChunkDTO,
    SemanticSearchRequest,
    SemanticSearchResponse,
)
from app.services.embedding_service import EmbeddingService
from app.services.gemini_service import GeminiInterviewService
from app.services.knowledge_base import KnowledgeBase, load_knowledge_base
from app.services.vector_store import PgVectorKnowledgeStore, RetrievedKnowledgeChunk


DEFAULT_RETRIEVAL_TEST_CASES = [
    RetrievalTestCase(
        query="What is the difference between lists, tuples, and sets in Python regarding mutability and hashing?",
        expected_domain="Python",
        expected_difficulty="Beginner",
        expected_question_id="py-01",
    ),
    RetrievalTestCase(
        query="How does HashMap handle collisions using red-black trees and why override equals and hashCode?",
        expected_domain="Java",
        expected_difficulty="Intermediate",
        expected_question_id="java-04",
    ),
    RetrievalTestCase(
        query="How does scaled dot-product self-attention divide by sqrt(d_k) in Transformers?",
        expected_domain="Artificial Intelligence and Machine Learning",
        expected_difficulty="Advanced",
        expected_question_id="aiml-08",
    ),
    RetrievalTestCase(
        query="How does the JavaScript event loop prioritize microtasks like Promises over setTimeout macrotasks?",
        expected_domain="Web Development",
        expected_difficulty="Intermediate",
        expected_question_id="web-04",
    ),
    RetrievalTestCase(
        query="Tell me about a time you disagreed with a teammate using the STAR method.",
        expected_domain="Human Resources (HR)",
        expected_difficulty="Intermediate",
        expected_question_id="hr-04",
    ),
]


def _chunk_to_dto(chunk: RetrievedKnowledgeChunk) -> RetrievedChunkDTO:
    return RetrievedChunkDTO(
        doc_id=chunk.doc_id,
        question_id=chunk.question_id,
        domain=chunk.domain,
        topic=chunk.topic,
        difficulty=chunk.difficulty,  # type: ignore[arg-type]
        question=chunk.question,
        ideal_answer=chunk.ideal_answer,
        evaluation_criteria=chunk.evaluation_criteria,
        key_concepts=chunk.key_concepts,
        follow_up_question=chunk.follow_up_question,
        similarity=chunk.similarity,
        metadata=chunk.metadata,
    )


class RagInterviewService:
    """Coordinates KB preparation, SentenceTransformer embeddings, pgvector search, and Gemini evaluation."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        kb: Optional[KnowledgeBase] = None,
        embedder: Optional[EmbeddingService] = None,
        vector_store: Optional[PgVectorKnowledgeStore] = None,
        gemini_service: Optional[GeminiInterviewService] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.kb = kb or load_knowledge_base(self.settings)
        self.embedder = embedder or EmbeddingService(self.settings)
        self.vector_store = vector_store or PgVectorKnowledgeStore(self.settings)
        self.gemini_service = gemini_service or GeminiInterviewService(self.settings, self.kb)

    def _normalize_optional_domain(self, domain: Optional[str], interview_type: str = "technical") -> Optional[str]:
        if not domain or not domain.strip():
            return None
        if domain.strip().lower() in ("hr", "hr & behavioral", "behavioral", "human resources (hr)"):
            return "Human Resources (HR)"
        return self.kb.normalize_domain(domain, interview_type if interview_type == "hr" else "technical")

    def get_status(self) -> RagStatusResponse:
        db_status = self.vector_store.get_status()
        return RagStatusResponse(
            embedding_model=self.embedder.model_name,
            embedding_dimension=self.embedder.expected_dimension,
            **db_status,
        )

    def ingest_knowledge_base(self) -> IngestResponse:
        documents = self.kb.prepare_rag_documents()
        contents = [doc.content_for_embedding for doc in documents]
        embeddings = self.embedder.embed_texts(contents)
        upserted = self.vector_store.upsert_documents(documents, embeddings)
        return IngestResponse(
            status="ok",
            dataset_name=self.kb.dataset_name,
            dataset_version=self.kb.version,
            documents_prepared=len(documents),
            documents_ingested=upserted,
            embedding_model=self.embedder.model_name,
            embedding_dimension=self.embedder.expected_dimension,
        )

    def semantic_search(self, req: SemanticSearchRequest) -> SemanticSearchResponse:
        applied_domain = self._normalize_optional_domain(req.domain)
        query_vec = self.embedder.embed_query(req.query)
        chunks = self.vector_store.similarity_search(
            query_embedding=query_vec,
            top_k=req.top_k,
            domain=applied_domain,
            difficulty=req.difficulty,
        )
        return SemanticSearchResponse(
            query=req.query,
            applied_domain=applied_domain,
            applied_difficulty=req.difficulty,
            top_k=req.top_k,
            results=[_chunk_to_dto(c) for c in chunks],
        )

    def evaluate_with_rag(self, req: RagEvaluateRequest) -> RagEvaluateResponse:
        applied_domain = self._normalize_optional_domain(req.domain, req.interview_type)
        retrieval_query = f"Question: {req.question}\nStudent Answer: {req.student_answer}"
        query_vec = self.embedder.embed_query(retrieval_query)

        chunks = self.vector_store.similarity_search(
            query_embedding=query_vec,
            top_k=req.top_k,
            domain=applied_domain,
            difficulty=req.difficulty,
        )

        # If strict domain+difficulty filter returned 0 rows, relax difficulty filter within the same domain.
        if not chunks and applied_domain and req.difficulty:
            chunks = self.vector_store.similarity_search(
                query_embedding=query_vec,
                top_k=req.top_k,
                domain=applied_domain,
                difficulty=None,
            )

        effective_difficulty = req.difficulty or (chunks[0].difficulty if chunks else "Intermediate")
        effective_domain = applied_domain or (chunks[0].domain if chunks else "General")

        evaluation = self.gemini_service.evaluate_answer_with_rag(
            question=req.question,
            student_answer=req.student_answer,
            domain=effective_domain,
            difficulty=effective_difficulty,  # type: ignore[arg-type]
            interview_type=req.interview_type,
            retrieved_chunks=chunks,
            previous_scores=req.previous_scores,
        )

        return RagEvaluateResponse(
            evaluation=evaluation,
            retrieved_context=[_chunk_to_dto(c) for c in chunks],
            retrieval_query=retrieval_query,
            applied_domain=applied_domain,
            applied_difficulty=req.difficulty,
        )

    def test_retrieval(self, req: RetrievalTestRequest) -> RetrievalTestResponse:
        cases = req.cases or DEFAULT_RETRIEVAL_TEST_CASES
        results: list[RetrievalTestCaseResult] = []
        passed = 0

        for case in cases:
            applied_domain = self._normalize_optional_domain(case.expected_domain)
            query_vec = self.embedder.embed_query(case.query)
            chunks = self.vector_store.similarity_search(
                query_embedding=query_vec,
                top_k=case.top_k,
                domain=applied_domain,
                difficulty=case.expected_difficulty,
            )
            retrieved_ids = [c.question_id for c in chunks]
            top = chunks[0] if chunks else None

            domain_ok = (
                True
                if not applied_domain
                else (top is not None and top.domain.lower() == applied_domain.lower())
            )
            qid_ok = (
                True
                if not case.expected_question_id
                else (case.expected_question_id in retrieved_ids)
            )
            if top is not None and domain_ok and qid_ok:
                passed += 1

            results.append(
                RetrievalTestCaseResult(
                    query=case.query,
                    top_hit_question_id=top.question_id if top else None,
                    top_hit_domain=top.domain if top else None,
                    top_hit_difficulty=top.difficulty if top else None,
                    top_similarity=top.similarity if top else None,
                    domain_matched=domain_ok if applied_domain else None,
                    expected_question_found_in_top_k=qid_ok if case.expected_question_id else None,
                    retrieved_ids=retrieved_ids,
                )
            )

        return RetrievalTestResponse(
            total_cases=len(cases),
            passed_cases=passed,
            results=results,
        )
