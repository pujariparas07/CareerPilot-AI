"""Interview Coach API endpoints."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.config import Settings, get_settings
from app.models.interview import (
    AnswerEvaluationResponse,
    CompleteSessionRequest,
    CreateSessionRequest,
    EvaluateAnswerRequest,
    FinalReportRequest,
    FinalReportResponse,
    GenerateQuestionRequest,
    GeneratedQuestionResponse,
    HealthResponse,
    PerformanceAnalyticsResponse,
    SaveTurnRequest,
    StorageStatusResponse,
)
from app.services.gemini_service import GeminiInterviewService, GeminiServiceError
from app.services.interview_store import InterviewStorageError, PostgresInterviewStore
from app.services.knowledge_base import KnowledgeBase, load_knowledge_base

router = APIRouter(prefix="/api", tags=["interview"])


def get_kb(settings: Settings = Depends(get_settings)) -> KnowledgeBase:
    return load_knowledge_base(settings)


def get_gemini_service(
    settings: Settings = Depends(get_settings),
    kb: KnowledgeBase = Depends(get_kb),
) -> GeminiInterviewService:
    return GeminiInterviewService(settings=settings, knowledge_base=kb)


def get_interview_store(
    settings: Settings = Depends(get_settings),
) -> PostgresInterviewStore:
    return PostgresInterviewStore(settings=settings)


@router.get("/health", response_model=HealthResponse)
@router.get("/interview/health", response_model=HealthResponse)
def health_check(
    verify_gemini: bool = Query(False, description="When true, runs a lightweight live Gemini API ping."),
    service: GeminiInterviewService = Depends(get_gemini_service),
    kb: KnowledgeBase = Depends(get_kb),
) -> HealthResponse:
    configured, connected, message = service.check_connectivity(verify_live=verify_gemini)
    status = "ok" if configured and (connected is not False) else "degraded"
    return HealthResponse(
        status=status,
        gemini_configured=configured,
        gemini_connected=connected,
        model=service.settings.gemini_model,
        dataset_loaded=len(kb.questions) > 0,
        dataset_question_count=len(kb.questions),
        prompt_config_loaded=bool(kb.system_instruction),
        message=message,
    )


@router.get("/interview/meta")
def get_interview_metadata(kb: KnowledgeBase = Depends(get_kb)) -> dict:
    return {
        "dataset_name": kb.dataset_name,
        "dataset_version": kb.version,
        "total_questions": len(kb.questions),
        "domains": kb.domains,
        "difficulties": ["Beginner", "Intermediate", "Advanced"],
        "interview_types": ["technical", "hr", "mixed"],
    }


@router.post("/interview/question", response_model=GeneratedQuestionResponse)
def generate_interview_question(
    payload: GenerateQuestionRequest,
    service: GeminiInterviewService = Depends(get_gemini_service),
) -> GeneratedQuestionResponse:
    try:
        return service.generate_question(payload)
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/interview/evaluate", response_model=AnswerEvaluationResponse)
def evaluate_interview_answer(
    payload: EvaluateAnswerRequest,
    service: GeminiInterviewService = Depends(get_gemini_service),
    settings: Settings = Depends(get_settings),
    kb: KnowledgeBase = Depends(get_kb),
) -> AnswerEvaluationResponse:
    try:
        # Automatically reuse pgvector RAG retrieval when PostgreSQL + pgvector is configured and indexed.
        retrieved_chunks = None
        if settings.database_url and "your_password" not in settings.database_url.lower():
            try:
                from app.services.embedding_service import EmbeddingService
                from app.services.vector_store import PgVectorKnowledgeStore

                vector_store = PgVectorKnowledgeStore(settings)
                rag_status = vector_store.get_status()
                if rag_status.get("table_exists") and rag_status.get("document_count", 0) > 0:
                    embedder = EmbeddingService(settings)
                    normalized_domain = kb.normalize_domain(payload.domain, payload.interview_type)
                    query_vec = embedder.embed_query(
                        f"Question: {payload.question}\nStudent Answer: {payload.student_answer}"
                    )
                    retrieved_chunks = vector_store.similarity_search(
                        query_embedding=query_vec,
                        top_k=settings.rag_top_k,
                        domain=normalized_domain,
                        difficulty=payload.difficulty,
                    )
                    if not retrieved_chunks:
                        retrieved_chunks = vector_store.similarity_search(
                            query_embedding=query_vec,
                            top_k=settings.rag_top_k,
                            domain=normalized_domain,
                            difficulty=None,
                        )
            except Exception:
                # Fall back to direct dataset rubric evaluation if pgvector/embedding lookup is unavailable.
                retrieved_chunks = None

        return service.evaluate_answer(payload, retrieved_chunks=retrieved_chunks)
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/interview/report", response_model=FinalReportResponse)
def generate_interview_report(
    payload: FinalReportRequest,
    service: GeminiInterviewService = Depends(get_gemini_service),
) -> FinalReportResponse:
    try:
        return service.generate_final_report(payload)
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/interview/storage/status", response_model=StorageStatusResponse)
def interview_storage_status(
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> StorageStatusResponse:
    return store.get_status()


@router.get("/interview/sessions")
def list_interview_sessions(
    user_id: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=100),
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "sessions": []}
    try:
        sessions = store.list_sessions(user_id=user_id, limit=limit)
        return {"storage_configured": True, "sessions": sessions}
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/interview/sessions")
def create_interview_session(
    payload: CreateSessionRequest,
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "persisted": False, "session": None}
    try:
        session = store.create_session(payload)
        return {"storage_configured": True, "persisted": True, "session": session}
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/interview/sessions/{session_id}")
def get_interview_session(
    session_id: str,
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    try:
        session = store.get_session(session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Interview session not found.")
        return session
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/interview/sessions/{session_id}/turns")
def save_interview_turn(
    session_id: str,
    payload: SaveTurnRequest,
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "persisted": False}
    try:
        result = store.save_turn(session_id, payload)
        return {"storage_configured": True, "persisted": True, **result}
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/interview/sessions/{session_id}/complete")
def complete_interview_session(
    session_id: str,
    payload: CompleteSessionRequest,
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "persisted": False, "session": None}
    try:
        session = store.complete_session(session_id, payload)
        return {"storage_configured": True, "persisted": True, "session": session}
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.delete("/interview/sessions/{session_id}")
def delete_interview_session(
    session_id: str,
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "deleted": False}
    try:
        deleted = store.delete_session(session_id)
        return {"storage_configured": True, "deleted": deleted}
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/interview/analytics", response_model=PerformanceAnalyticsResponse)
def get_interview_analytics(
    user_id: Optional[str] = Query(default=None),
    store: PostgresInterviewStore = Depends(get_interview_store),
) -> PerformanceAnalyticsResponse:
    try:
        return store.get_analytics(user_id=user_id)
    except InterviewStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
