"""Request and response schemas for the CareerPilot AI Interview Coach backend."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


DifficultyLevel = Literal["Beginner", "Intermediate", "Advanced"]
InterviewType = Literal["technical", "hr", "mixed"]


def normalize_difficulty_value(value: str) -> DifficultyLevel:
    cleaned = (value or "Intermediate").strip().lower()
    mapping: dict[str, DifficultyLevel] = {
        "beginner": "Beginner",
        "intermediate": "Intermediate",
        "advanced": "Advanced",
    }
    return mapping.get(cleaned, "Intermediate")


def normalize_interview_type(value: str) -> InterviewType:
    cleaned = (value or "technical").strip().lower()
    if cleaned in ("hr", "behavioral", "hr & behavioral"):
        return "hr"
    if cleaned == "mixed":
        return "mixed"
    return "technical"


class GenerateQuestionRequest(BaseModel):
    domain: str = Field(..., min_length=1, description="Selected interview domain (e.g., Python, Java, AI/ML, Web Development)")
    difficulty: str = Field("Intermediate", description="Beginner, Intermediate, or Advanced")
    interview_type: str = Field("technical", description="technical, hr, or mixed")
    question_number: int = Field(1, ge=1, le=20)
    total_questions: int = Field(5, ge=1, le=20)
    asked_questions: list[str] = Field(default_factory=list)
    previous_score: Optional[int] = Field(default=None, ge=0, le=100)
    previous_scores: list[int] = Field(default_factory=list)
    previous_missing_concepts: list[str] = Field(default_factory=list)
    previous_question: Optional[str] = None
    previous_follow_up: Optional[str] = None
    followup_streak: int = Field(0, ge=0, le=5)

    @field_validator("difficulty")
    @classmethod
    def _validate_difficulty(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)

    @field_validator("interview_type")
    @classmethod
    def _validate_type(cls, v: str) -> InterviewType:
        return normalize_interview_type(v)


class GeneratedQuestionResponse(BaseModel):
    question_id: str
    domain: str
    topic: str
    difficulty: DifficultyLevel
    interview_type: Literal["technical", "hr"]
    question: str = Field(..., min_length=5)
    hint: str = Field(..., min_length=1)
    estimated_minutes: int = Field(3, ge=1, le=15)
    evaluation_criteria: list[str] = Field(..., min_length=1)
    key_concepts: list[str] = Field(..., min_length=1)
    suggested_follow_up: str = Field(..., min_length=5)
    ideal_answer_reference: str = Field(..., min_length=10)
    dataset_grounded: bool = False
    is_follow_up: bool = False
    parent_question: Optional[str] = None


class EvaluateAnswerRequest(BaseModel):
    question: str = Field(..., min_length=3)
    student_answer: str = Field(..., min_length=1)
    domain: str = Field(..., min_length=1)
    difficulty: str = Field("Intermediate")
    interview_type: str = Field("technical")
    question_id: Optional[str] = None
    topic: Optional[str] = None
    ideal_answer: Optional[str] = None
    evaluation_criteria: list[str] = Field(default_factory=list)
    key_concepts: list[str] = Field(default_factory=list)
    follow_up_question: Optional[str] = None
    previous_scores: list[int] = Field(default_factory=list)

    @field_validator("difficulty")
    @classmethod
    def _validate_difficulty(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)

    @field_validator("interview_type")
    @classmethod
    def _validate_type(cls, v: str) -> InterviewType:
        return normalize_interview_type(v)


ContextStatus = Literal["rag_grounded", "dataset_rubric", "insufficient_context"]


class DifficultyRecommendation(BaseModel):
    current_difficulty: DifficultyLevel
    next_difficulty: DifficultyLevel
    action: Literal["increase", "maintain", "decrease"]
    reason: str = Field(..., min_length=1)


class AnswerEvaluationResponse(BaseModel):
    question: str = Field(..., min_length=1)
    student_answer: str
    accuracy_score: int = Field(..., ge=0, le=100)
    concept_understanding_score: int = Field(..., ge=0, le=100)
    completeness_score: int = Field(..., ge=0, le=100)
    communication_score: int = Field(..., ge=0, le=100)
    overall_score: int = Field(..., ge=0, le=100)
    score_weights: dict[str, float] = Field(
        default_factory=lambda: {
            "technical_accuracy": 0.40,
            "concept_understanding": 0.30,
            "completeness": 0.20,
            "communication_clarity": 0.10,
        }
    )
    correct_concepts: list[str] = Field(default_factory=list)
    incorrect_concepts: list[str] = Field(default_factory=list)
    strengths: list[str] = Field(..., min_length=1)
    weaknesses: list[str] = Field(default_factory=list)
    missing_concepts: list[str] = Field(default_factory=list)
    learning_recommendations: list[str] = Field(default_factory=list)
    constructive_explanation: str = Field(..., min_length=1)
    improved_answer: str = Field(..., min_length=1)
    follow_up_question: str = Field(..., min_length=1)
    difficulty_recommendation: DifficultyRecommendation
    context_status: ContextStatus = "dataset_rubric"
    context_note: str = ""
    retrieved_question_ids: list[str] = Field(default_factory=list)


class FinalReportRequest(BaseModel):
    domain: str = Field(..., min_length=1)
    starting_difficulty: str = Field("Intermediate")
    final_difficulty: str = Field("Intermediate")
    evaluations: list[dict] = Field(..., min_length=1)

    @field_validator("starting_difficulty", "final_difficulty")
    @classmethod
    def _validate_diff(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)


class FinalReportResponse(BaseModel):
    domain: str
    starting_difficulty: DifficultyLevel
    final_difficulty: DifficultyLevel
    questions_completed: int = Field(..., ge=1)
    overall_score: int = Field(..., ge=0, le=100)
    accuracy_score: int = Field(..., ge=0, le=100)
    concept_understanding_score: int = Field(..., ge=0, le=100)
    completeness_score: int = Field(..., ge=0, le=100)
    communication_score: int = Field(..., ge=0, le=100)
    readiness_level: Literal["Needs Foundation", "Developing", "Interview Ready", "Strong Hire"]
    difficulty_progression: list[DifficultyLevel] = Field(..., min_length=1)
    top_strengths: list[str] = Field(..., min_length=1)
    priority_improvement_areas: list[str] = Field(..., min_length=1)
    concepts_mastered: list[str] = Field(default_factory=list)
    concepts_to_review: list[str] = Field(default_factory=list)
    learning_recommendations: list[str] = Field(default_factory=list)
    study_action_plan: list[str] = Field(..., min_length=1)
    summary_feedback: str = Field(..., min_length=1)


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    gemini_configured: bool
    gemini_connected: Optional[bool] = None
    model: str
    dataset_loaded: bool
    dataset_question_count: int
    prompt_config_loaded: bool
    message: str


class StorageStatusResponse(BaseModel):
    database_configured: bool
    database_connected: bool
    tables_ready: bool
    session_count: int
    message: str


class CreateSessionRequest(BaseModel):
    session_id: Optional[str] = None
    user_id: str = Field("anonymous", min_length=1)
    title: Optional[str] = None
    mode: str = Field("technical")
    domain: str = Field(..., min_length=1)
    starting_difficulty: str = Field("Intermediate")
    question_limit: int = Field(5, ge=1, le=20)

    @field_validator("mode")
    @classmethod
    def _validate_mode(cls, v: str) -> InterviewType:
        return normalize_interview_type(v)

    @field_validator("starting_difficulty")
    @classmethod
    def _validate_diff(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)


class SaveTurnRequest(BaseModel):
    turn_number: int = Field(..., ge=1, le=20)
    question_id: str = Field(..., min_length=1)
    domain: str = Field(..., min_length=1)
    topic: str = ""
    difficulty: str = Field("Intermediate")
    interview_type: str = Field("technical")
    is_follow_up: bool = False
    question_text: str = Field(..., min_length=1)
    student_answer: str = ""
    time_spent_seconds: int = Field(0, ge=0)
    skipped: bool = False
    evaluation: Optional[AnswerEvaluationResponse] = None

    @field_validator("difficulty")
    @classmethod
    def _validate_diff(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)


class CompleteSessionTurnItem(BaseModel):
    turn_number: int = Field(..., ge=1, le=20)
    question_id: str = Field(..., min_length=1)
    domain: str = Field(..., min_length=1)
    topic: str = ""
    difficulty: str = Field("Intermediate")
    interview_type: str = Field("technical")
    is_follow_up: bool = False
    question_text: str = Field(..., min_length=1)
    student_answer: str = ""
    time_spent_seconds: int = Field(0, ge=0)
    skipped: bool = False
    evaluation: Optional[AnswerEvaluationResponse] = None

    @field_validator("difficulty")
    @classmethod
    def _validate_diff(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)


class CompleteSessionRequest(BaseModel):
    user_id: str = Field("anonymous", min_length=1)
    title: Optional[str] = None
    mode: str = Field("technical")
    domain: str = Field(..., min_length=1)
    starting_difficulty: str = Field("Intermediate")
    final_difficulty: str = Field("Intermediate")
    question_limit: int = Field(5, ge=1, le=20)
    duration_seconds: int = Field(0, ge=0)
    turns: list[CompleteSessionTurnItem] = Field(default_factory=list)
    final_report: Optional[FinalReportResponse] = None

    @field_validator("mode")
    @classmethod
    def _validate_mode(cls, v: str) -> InterviewType:
        return normalize_interview_type(v)

    @field_validator("starting_difficulty", "final_difficulty")
    @classmethod
    def _validate_diff(cls, v: str) -> DifficultyLevel:
        return normalize_difficulty_value(v)


class DomainPerformanceMetric(BaseModel):
    domain: str
    sessions_count: int
    questions_count: int
    overall_score: int
    accuracy_score: int
    concept_understanding_score: int
    completeness_score: int
    communication_score: int


class ConceptStat(BaseModel):
    concept: str
    count: int


class WeakConceptStat(BaseModel):
    concept: str
    missing_count: int
    incorrect_count: int
    total_issues: int


class InterviewComparisonEntry(BaseModel):
    session_id: str
    title: str
    domain: str
    mode: str
    difficulty: str
    overall_score: int
    accuracy_score: int
    concept_understanding_score: int
    completeness_score: int
    communication_score: int
    delta_from_previous: Optional[int] = None
    domain_delta_from_previous: Optional[int] = None
    created_at: str


class PerformanceAnalyticsResponse(BaseModel):
    storage_configured: bool
    total_sessions: int
    total_questions_answered: int
    overall_interview_score: int
    best_score: int
    average_accuracy: int
    average_concept_understanding: int
    average_completeness: int
    average_communication: int
    domain_wise_performance: list[DomainPerformanceMetric] = Field(default_factory=list)
    strongest_concepts: list[ConceptStat] = Field(default_factory=list)
    weakest_concepts: list[WeakConceptStat] = Field(default_factory=list)
    improvement_suggestions: list[str] = Field(default_factory=list)
    previous_interview_comparisons: list[InterviewComparisonEntry] = Field(default_factory=list)
