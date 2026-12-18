"""FastAPI endpoints for the CareerPilot AI RAG pipeline."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.config import Settings, get_settings
from app.models.rag import (
    IngestResponse,
    RagEvaluateRequest,
    RagEvaluateResponse,
    RagStatusResponse,
    RetrievalTestRequest,
    RetrievalTestResponse,
    SemanticSearchRequest,
    SemanticSearchResponse,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError
from app.services.knowledge_base import DatasetValidationError
from app.services.rag_service import RagInterviewService
from app.services.vector_store import VectorStoreError

router = APIRouter(prefix="/api/rag", tags=["rag"])


def get_rag_service(settings: Settings = Depends(get_settings)) -> RagInterviewService:
    return RagInterviewService(settings=settings)


@router.get("/status", response_model=RagStatusResponse)
def rag_status(service: RagInterviewService = Depends(get_rag_service)) -> RagStatusResponse:
    return service.get_status()


@router.post("/ingest", response_model=IngestResponse)
def ingest_knowledge_base(
    service: RagInterviewService = Depends(get_rag_service),
) -> IngestResponse:
    try:
        return service.ingest_knowledge_base()
    except DatasetValidationError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    except VectorStoreError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/search", response_model=SemanticSearchResponse)
def semantic_search(
    payload: SemanticSearchRequest,
    service: RagInterviewService = Depends(get_rag_service),
) -> SemanticSearchResponse:
    try:
        return service.semantic_search(payload)
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except VectorStoreError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/evaluate", response_model=RagEvaluateResponse)
def evaluate_with_rag(
    payload: RagEvaluateRequest,
    service: RagInterviewService = Depends(get_rag_service),
) -> RagEvaluateResponse:
    try:
        return service.evaluate_with_rag(payload)
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except VectorStoreError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except GeminiServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/test-retrieval", response_model=RetrievalTestResponse)
def test_retrieval(
    payload: RetrievalTestRequest = RetrievalTestRequest(),
    service: RagInterviewService = Depends(get_rag_service),
) -> RetrievalTestResponse:
    try:
        return service.test_retrieval(payload)
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except VectorStoreError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
