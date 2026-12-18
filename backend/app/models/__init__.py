"""Pydantic models for the Interview Coach API."""

from .interview import (
    AnswerEvaluationResponse,
    DifficultyRecommendation,
    EvaluateAnswerRequest,
    FinalReportRequest,
    FinalReportResponse,
    GenerateQuestionRequest,
    GeneratedQuestionResponse,
    HealthResponse,
)

__all__ = [
    "AnswerEvaluationResponse",
    "DifficultyRecommendation",
    "EvaluateAnswerRequest",
    "FinalReportRequest",
    "FinalReportResponse",
    "GenerateQuestionRequest",
    "GeneratedQuestionResponse",
    "HealthResponse",
]
