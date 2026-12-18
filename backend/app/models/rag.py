"""Pydantic models for the RAG pipeline endpoints."""

from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field, field_validator

from app.models.interview import (
    AnswerEvaluationResponse,
    DifficultyLevel,
    normalize_difficulty_value,
    normalize_interview_type,
)


class RetrievedChunkDTO(BaseModel):
    doc_id: str
    question_id: str
    domain: str
    topic: str
    difficulty: DifficultyLevel
    question: str
    ideal_answer: str
    evaluation_criteria: list[str]
    key_concepts: list[str]
    follow_up_question: str
    similarity: float
    metadata: dict = Field(default_factory=dict)


class IngestResponse(BaseModel):
    status: str
    dataset_name: str
    dataset_version: str
    documents_prepared: int
    documents_ingested: int
    embedding_model: str
    embedding_dimension: int


class SemanticSearchRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Question, student answer, or topic query to embed and search.")
    domain: Optional[str] = Field(default=None, description="Optional domain filter (e.g., Python, Java, AI/ML, Web Development, Human Resources (HR)).")
    difficulty: Optional[str] = Field(default=None, description="Optional difficulty filter: Beginner, Intermediate, or Advanced.")
    top_k: int = Field(default=3, ge=1, le=10)

    @field_validator("difficulty")
    @classmethod
    def _validate_opt_difficulty(cls, v: Optional[str]) -> Optional[DifficultyLevel]:
        if v is None or not v.strip():
            return None
        return normalize_difficulty_value(v)


class SemanticSearchResponse(BaseModel):
    query: str
    applied_domain: Optional[str] = None
    applied_difficulty: Optional[str] = None
    top_k: int
    results: list[RetrievedChunkDTO]


class RagEvaluateRequest(BaseModel):
    question: str = Field(..., min_length=3)
    student_answer: str = Field(..., min_length=1)
    domain: Optional[str] = Field(default=None, description="Optional domain filter for retrieval.")
    difficulty: Optional[str] = Field(default=None, description="Optional difficulty filter: Beginner, Intermediate, or Advanced.")
    interview_type: str = Field(default="technical")
    top_k: int = Field(default=3, ge=1, le=10)
    previous_scores: list[int] = Field(default_factory=list)

    @field_validator("difficulty")
    @classmethod
    def _validate_opt_difficulty(cls, v: Optional[str]) -> Optional[DifficultyLevel]:
        if v is None or not v.strip():
            return None
        return normalize_difficulty_value(v)

    @field_validator("interview_type")
    @classmethod
    def _validate_type(cls, v: str) -> str:
        return normalize_interview_type(v)


class RagEvaluateResponse(BaseModel):
    evaluation: AnswerEvaluationResponse
    retrieved_context: list[RetrievedChunkDTO]
    retrieval_query: str
    applied_domain: Optional[str] = None
    applied_difficulty: Optional[str] = None


class RetrievalTestCase(BaseModel):
    query: str = Field(..., min_length=2)
    expected_domain: Optional[str] = None
    expected_difficulty: Optional[str] = None
    expected_question_id: Optional[str] = None
    top_k: int = Field(default=3, ge=1, le=10)


class RetrievalTestRequest(BaseModel):
    cases: list[RetrievalTestCase] = Field(default_factory=list)


class RetrievalTestCaseResult(BaseModel):
    query: str
    top_hit_question_id: Optional[str] = None
    top_hit_domain: Optional[str] = None
    top_hit_difficulty: Optional[str] = None
    top_similarity: Optional[float] = None
    domain_matched: Optional[bool] = None
    expected_question_found_in_top_k: Optional[bool] = None
    retrieved_ids: list[str]


class RetrievalTestResponse(BaseModel):
    total_cases: int
    passed_cases: int
    results: list[RetrievalTestCaseResult]


class RagStatusResponse(BaseModel):
    embedding_model: str
    embedding_dimension: int
    database_configured: bool
    database_connected: bool
    pgvector_enabled: bool
    table_exists: bool
    document_count: int
    message: str
