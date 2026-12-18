"""Official Google Gen AI SDK integration for CareerPilot AI Interview Coach."""

from __future__ import annotations

import json
import logging
from typing import Literal, Optional

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, Field

from app.config import Settings, get_settings
from app.models.interview import (
    AnswerEvaluationResponse,
    ContextStatus,
    DifficultyLevel,
    DifficultyRecommendation,
    EvaluateAnswerRequest,
    FinalReportRequest,
    FinalReportResponse,
    GenerateQuestionRequest,
    GeneratedQuestionResponse,
)
from app.services.evaluation_engine import (
    SCORE_WEIGHTS,
    aggregate_turn_metrics,
    apply_scoring_guardrails,
    clamp_score,
    compute_adaptive_difficulty,
    compute_weighted_score,
    should_select_follow_up,
)
from app.services.knowledge_base import KnowledgeBase, load_knowledge_base
from app.services.vector_store import RetrievedKnowledgeChunk

logger = logging.getLogger(__name__)


class GeminiServiceError(Exception):
    """Base exception for Gemini service errors mapped to clean HTTP errors."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GeminiConfigurationError(GeminiServiceError):
    """Raised when GEMINI_API_KEY is missing or invalid."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


class GeminiRateLimitError(GeminiServiceError):
    """Raised when Gemini API quota or rate limit is reached."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=429)


class _GeminiQuestionSchema(BaseModel):
    topic: str
    question: str
    hint: str
    estimated_minutes: int = Field(ge=1, le=15)
    evaluation_criteria: list[str]
    key_concepts: list[str]
    suggested_follow_up: str
    ideal_answer_reference: str


class _GeminiDifficultyRecSchema(BaseModel):
    current_difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    next_difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    action: Literal["increase", "maintain", "decrease"]
    reason: str


class _GeminiEvaluationSchema(BaseModel):
    question: str
    student_answer: str
    accuracy_score: int
    concept_understanding_score: int
    completeness_score: int
    communication_score: int
    correct_concepts: list[str]
    incorrect_concepts: list[str]
    strengths: list[str]
    weaknesses: list[str]
    missing_concepts: list[str]
    learning_recommendations: list[str]
    constructive_explanation: str
    improved_answer: str
    follow_up_question: str
    difficulty_recommendation: _GeminiDifficultyRecSchema


def _clamp_score(value: int) -> int:
    return clamp_score(value)


def _is_placeholder_key(api_key: str) -> bool:
    lowered = api_key.strip().lower()
    return not lowered or lowered in {
        "your_gemini_api_key_here",
        "your-api-key",
        "changeme",
        "replace_me",
    }


class GeminiInterviewService:
    """Service orchestrating Gemini question generation, evaluation, and final reports."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        knowledge_base: Optional[KnowledgeBase] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.kb = knowledge_base or load_knowledge_base(self.settings)

    def _build_client(self) -> genai.Client:
        if _is_placeholder_key(self.settings.gemini_api_key):
            raise GeminiConfigurationError(
                "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in backend/.env or your environment variables."
            )
        return genai.Client(api_key=self.settings.gemini_api_key)

    def _call_gemini_json(
        self,
        prompt: str,
        response_schema: type[BaseModel],
        temperature: float = 0.4,
    ) -> dict:
        client = self._build_client()
        try:
            response = client.models.generate_content(
                model=self.settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=self.kb.system_instruction,
                    temperature=temperature,
                    response_mime_type="application/json",
                    response_schema=response_schema,
                ),
            )
        except genai_errors.ClientError as exc:
            msg = str(exc)
            logger.warning("Gemini client error: %s", msg)
            if getattr(exc, "code", None) == 429 or "429" in msg or "RESOURCE_EXHAUSTED" in msg:
                raise GeminiRateLimitError(
                    "Gemini API rate limit or quota exceeded. Please wait a moment and try again."
                ) from exc
            if getattr(exc, "code", None) in (401, 403) or "API_KEY_INVALID" in msg:
                raise GeminiConfigurationError(
                    "Gemini API authentication failed. Please verify your GEMINI_API_KEY."
                ) from exc
            raise GeminiServiceError(f"Gemini request failed: {msg}", status_code=502) from exc
        except genai_errors.ServerError as exc:
            logger.warning("Gemini server error: %s", exc)
            raise GeminiServiceError(
                "Gemini AI service is temporarily unavailable. Please retry shortly.",
                status_code=503,
            ) from exc
        except genai_errors.APIError as exc:
            logger.warning("Gemini API error: %s", exc)
            raise GeminiServiceError(f"Gemini API error: {exc}", status_code=502) from exc
        except Exception as exc:
            logger.exception("Unexpected error communicating with Gemini API")
            raise GeminiServiceError(
                f"Failed to communicate with Gemini API: {exc}",
                status_code=502,
            ) from exc

        raw_text = (getattr(response, "text", None) or "").strip()
        if not raw_text:
            raise GeminiServiceError("Gemini returned an empty response.", status_code=502)

        try:
            return json.loads(raw_text)
        except json.JSONDecodeError as exc:
            logger.warning("Malformed JSON from Gemini: %s", raw_text[:300])
            raise GeminiServiceError(
                "Gemini returned malformed JSON. Please retry the request.",
                status_code=502,
            ) from exc

    def check_connectivity(self, verify_live: bool = False) -> tuple[bool, Optional[bool], str]:
        """Check whether Gemini API key is configured and optionally test live model reachability."""
        if _is_placeholder_key(self.settings.gemini_api_key):
            return (
                False,
                False if verify_live else None,
                "GEMINI_API_KEY is missing. Configure it in backend/.env to enable live AI interviews.",
            )

        if not verify_live:
            return (
                True,
                None,
                f"Gemini API key is configured for model '{self.settings.gemini_model}'.",
            )

        try:
            client = self._build_client()
            client.models.generate_content(
                model=self.settings.gemini_model,
                contents="Reply with the word OK.",
                config=types.GenerateContentConfig(max_output_tokens=8, temperature=0.0),
            )
            return True, True, f"Connected to Gemini model '{self.settings.gemini_model}'."
        except GeminiServiceError as exc:
            return True, False, exc.message
        except Exception as exc:
            return True, False, f"Gemini connectivity check failed: {exc}"

    def generate_question(self, req: GenerateQuestionRequest) -> GeneratedQuestionResponse:
        """Generate a single domain- and difficulty-calibrated question grounded in the dataset."""
        if req.question_number > req.total_questions:
            raise GeminiServiceError(
                f"Question number ({req.question_number}) exceeds configured interview limit ({req.total_questions}).",
                status_code=400,
            )

        effective_type, effective_domain = self.kb.resolve_effective_turn(
            req.domain, req.interview_type, req.question_number
        )
        difficulty: DifficultyLevel = req.difficulty  # already normalized by validator

        is_follow_up = (
            req.interview_type != "mixed"
            and should_select_follow_up(
                previous_score=req.previous_score,
                previous_missing_concepts=req.previous_missing_concepts,
                previous_follow_up=req.previous_follow_up,
                asked_questions=req.asked_questions,
                followup_streak=req.followup_streak,
                question_number=req.question_number,
                total_questions=req.total_questions,
            )
        )

        grounding_records = self.kb.find_grounding_records(
            domain=effective_domain,
            difficulty=difficulty,
            asked_questions=req.asked_questions,
            limit=3,
        )
        dataset_grounded = len(grounding_records) > 0

        if grounding_records:
            primary_record = grounding_records[0]
            grounding_block = json.dumps(
                [
                    {
                        "id": r["id"],
                        "topic": r["topic"],
                        "difficulty": r["difficulty"],
                        "question": r["question"],
                        "evaluation_criteria": r["evaluation_criteria"],
                        "key_concepts": r["key_concepts"],
                        "ideal_answer": r["ideal_answer"],
                        "follow_up_question": r["follow_up_question"],
                    }
                    for r in grounding_records
                ],
                indent=2,
            )
            source_id = f"ai_{primary_record['id']}_q{req.question_number}"
        else:
            grounding_block = "No exact dataset records for this domain; align with CareerPilot AI standards for the requested domain and difficulty."
            source_id = f"ai_{effective_domain.lower().replace(' ', '_')}_q{req.question_number}"

        adaptive_note = ""
        if req.previous_score is not None:
            adaptive_note = (
                f"- Previous turn weighted score: {req.previous_score}/100.\n"
                f"- Recent score history: {req.previous_scores}\n"
                f"- Previous missing concepts: {req.previous_missing_concepts}"
            )

        follow_up_directive = ""
        if is_follow_up:
            follow_up_directive = (
                "\nFOLLOW-UP TURN DIRECTIVE:\n"
                f"- The candidate's previous question was: {req.previous_question or 'N/A'}\n"
                f"- Recommended follow-up probe: {req.previous_follow_up}\n"
                f"- Ask a single targeted follow-up question building on or adapting '{req.previous_follow_up}' "
                f"to address their missing concepts ({req.previous_missing_concepts}) at {difficulty} depth.\n"
            )

        asked_block = json.dumps(req.asked_questions) if req.asked_questions else "[]"

        prompt = (
            "TASK: Generate ONE interview question for the candidate's next turn.\n\n"
            "SESSION CONFIGURATION:\n"
            f"- Selected Track Domain: {req.domain}\n"
            f"- Effective Turn Domain: {effective_domain}\n"
            f"- Effective Interview Type: {effective_type} ({'HR & Behavioral using STAR expectations' if effective_type == 'hr' else 'Technical engineering assessment'})\n"
            f"- Target Difficulty: {difficulty}\n"
            f"- Question Progress: {req.question_number} of {req.total_questions}\n"
            f"- Already Asked Questions (DO NOT repeat or paraphrase these): {asked_block}\n"
            f"{adaptive_note}\n"
            f"{follow_up_directive}\n"
            "DATASET GROUNDING RECORDS:\n"
            f"{grounding_block}\n\n"
            "INSTRUCTIONS:\n"
            "1. Output ONLY ONE clear, engaging interview question appropriate for the effective domain, type, and difficulty.\n"
            "2. If FOLLOW-UP TURN DIRECTIVE is present, use or refine that targeted follow-up question; otherwise, if unasked dataset grounding records are provided, closely adapt or select an unasked concept/question from them.\n"
            "3. Provide a helpful interviewer `hint` (what interviewers look for without giving away the answer), 3-4 concrete `evaluation_criteria`, 4-6 `key_concepts`, a `suggested_follow_up`, and a concise educational `ideal_answer_reference`.\n"
            "4. Never reveal multiple questions in `question`."
        )

        raw = self._call_gemini_json(prompt, _GeminiQuestionSchema, temperature=0.45)
        parsed = _GeminiQuestionSchema.model_validate(raw)

        return GeneratedQuestionResponse(
            question_id=source_id,
            domain=req.domain if effective_type == "technical" else "Human Resources (HR)",
            topic=parsed.topic.strip(),
            difficulty=difficulty,
            interview_type=effective_type,
            question=parsed.question.strip(),
            hint=parsed.hint.strip(),
            estimated_minutes=parsed.estimated_minutes,
            evaluation_criteria=[c.strip() for c in parsed.evaluation_criteria if c.strip()],
            key_concepts=[k.strip() for k in parsed.key_concepts if k.strip()],
            suggested_follow_up=parsed.suggested_follow_up.strip(),
            ideal_answer_reference=parsed.ideal_answer_reference.strip(),
            dataset_grounded=dataset_grounded,
            is_follow_up=is_follow_up,
            parent_question=req.previous_question if is_follow_up else None,
        )

    def _build_evaluation_response(
        self,
        *,
        parsed: _GeminiEvaluationSchema,
        question: str,
        student_answer: str,
        difficulty: DifficultyLevel,
        previous_scores: list[int],
        context_status: ContextStatus,
        context_note: str,
        retrieved_question_ids: list[str],
    ) -> AnswerEvaluationResponse:
        correct_concepts = [c.strip() for c in parsed.correct_concepts if c.strip()]
        incorrect_concepts = [c.strip() for c in parsed.incorrect_concepts if c.strip()]
        missing_concepts = [m.strip() for m in parsed.missing_concepts if m.strip()]

        accuracy, concept, completeness, communication = apply_scoring_guardrails(
            student_answer=student_answer,
            accuracy_score=parsed.accuracy_score,
            concept_understanding_score=parsed.concept_understanding_score,
            completeness_score=parsed.completeness_score,
            communication_score=parsed.communication_score,
            correct_concepts=correct_concepts,
            incorrect_concepts=incorrect_concepts,
        )
        overall = compute_weighted_score(accuracy, concept, completeness, communication)

        next_diff, action, adaptive_reason = compute_adaptive_difficulty(
            current_difficulty=difficulty,
            overall_score=overall,
            accuracy_score=accuracy,
            incorrect_concepts=incorrect_concepts,
            previous_scores=previous_scores,
        )

        learning_recs = [r.strip() for r in parsed.learning_recommendations if r.strip()]
        if not learning_recs:
            if missing_concepts:
                learning_recs.append(
                    f"Study and practice explaining: {', '.join(missing_concepts[:3])}."
                )
            if incorrect_concepts:
                learning_recs.append(
                    f"Clarify misconception: {incorrect_concepts[0]}"
                )
            if not learning_recs:
                learning_recs.append(
                    "Practice concise trade-off explanations with concrete production examples."
                )

        return AnswerEvaluationResponse(
            question=question,
            student_answer=student_answer,
            accuracy_score=accuracy,
            concept_understanding_score=concept,
            completeness_score=completeness,
            communication_score=communication,
            overall_score=overall,
            score_weights=SCORE_WEIGHTS,
            correct_concepts=correct_concepts,
            incorrect_concepts=incorrect_concepts,
            strengths=[s.strip() for s in parsed.strengths if s.strip()] or ["Attempted the question directly."],
            weaknesses=[w.strip() for w in parsed.weaknesses if w.strip()],
            missing_concepts=missing_concepts,
            learning_recommendations=learning_recs,
            constructive_explanation=parsed.constructive_explanation.strip(),
            improved_answer=parsed.improved_answer.strip(),
            follow_up_question=parsed.follow_up_question.strip(),
            difficulty_recommendation=DifficultyRecommendation(
                current_difficulty=difficulty,
                next_difficulty=next_diff,
                action=action,
                reason=adaptive_reason,
            ),
            context_status=context_status,
            context_note=context_note,
            retrieved_question_ids=retrieved_question_ids,
        )

    def evaluate_answer(
        self,
        req: EvaluateAnswerRequest,
        retrieved_chunks: Optional[list[RetrievedKnowledgeChunk]] = None,
    ) -> AnswerEvaluationResponse:
        """Evaluate a candidate's submitted answer using Gemini, optional RAG context, and dataset rubrics."""
        if retrieved_chunks:
            return self.evaluate_answer_with_rag(
                question=req.question,
                student_answer=req.student_answer,
                domain=req.domain,
                difficulty=req.difficulty,
                interview_type=req.interview_type,
                retrieved_chunks=retrieved_chunks,
                previous_scores=req.previous_scores,
            )

        record = self.kb.get_record_by_id(req.question_id)
        if not record and req.question_id:
            # Support adapted IDs like ai_py-01_q1
            parts = req.question_id.split("_")
            if len(parts) >= 2:
                record = self.kb.get_record_by_id(parts[1])

        criteria = req.evaluation_criteria or (record.get("evaluation_criteria", []) if record else [])
        key_concepts = req.key_concepts or (record.get("key_concepts", []) if record else [])
        ideal_answer = req.ideal_answer or (record.get("ideal_answer", "") if record else "")
        suggested_follow_up = req.follow_up_question or (record.get("follow_up_question", "") if record else "")
        topic = req.topic or (record.get("topic", req.domain) if record else req.domain)

        has_rubric = bool(record or ideal_answer.strip() or criteria or key_concepts)
        context_status: ContextStatus = "dataset_rubric" if has_rubric else "insufficient_context"
        context_note = (
            f"Evaluated against {'dataset record ' + record['id'] if record else 'question rubric criteria'}."
            if has_rubric
            else "No matching knowledge-base rubric was found for this topic; graded against general domain engineering standards."
        )

        rag_note = (
            "None (direct dataset rubric grounding mode)."
            if has_rubric
            else "INSUFFICIENT CONTEXT: No dataset rubric or RAG snippet matched this question. Evaluate honestly using verified domain engineering knowledge and do not fabricate dataset references."
        )

        anti_verbosity_rule = (
            "\nSCORING RULES:\n"
            "- Weighting: Technical Accuracy (40%), Concept Understanding (30%), Completeness (20%), Communication Clarity (10%).\n"
            "- Do NOT reward long answers simply for being long. Repetitive, padded, or off-topic text must NOT raise completeness_score or accuracy_score, and should lower communication_score.\n"
            "- If the answer is irrelevant or off-topic, score accuracy <= 15, concept_understanding <= 15, completeness <= 15, and explicitly list what was off-topic."
        )

        template = self.kb.prompt_config.get("prompt_templates", {}).get("evaluate_answer_turn", "")
        if template:
            prompt = (
                template.replace("{{domain}}", req.domain)
                .replace("{{current_difficulty}}", req.difficulty)
                .replace("{{record.id}}", req.question_id or "dynamic")
                .replace("{{record.topic}}", topic)
                .replace("{{record.question}}", req.question)
                .replace("{{student_answer}}", req.student_answer)
                .replace("{{record.ideal_answer}}", ideal_answer or "No reference ideal answer in dataset; evaluate using verified domain standards.")
                .replace("{{record.evaluation_criteria}}", json.dumps(criteria))
                .replace("{{record.key_concepts}}", json.dumps(key_concepts))
                .replace("{{record.follow_up_question}}", suggested_follow_up or "Ask a targeted deeper follow-up based on the candidate's response.")
                .replace("{{rag_context}}", rag_note)
            ) + anti_verbosity_rule
        else:
            prompt = (
                f"Domain: {req.domain}\nDifficulty: {req.difficulty}\nQuestion: {req.question}\n"
                f"Candidate Answer: {req.student_answer}\nCriteria: {json.dumps(criteria)}\n"
                f"Key Concepts: {json.dumps(key_concepts)}\nIdeal Answer: {ideal_answer}\n"
                f"Context Note: {rag_note}{anti_verbosity_rule}"
            )

        raw = self._call_gemini_json(prompt, _GeminiEvaluationSchema, temperature=0.25)
        parsed = _GeminiEvaluationSchema.model_validate(raw)

        return self._build_evaluation_response(
            parsed=parsed,
            question=req.question,
            student_answer=req.student_answer,
            difficulty=req.difficulty,
            previous_scores=req.previous_scores,
            context_status=context_status,
            context_note=context_note,
            retrieved_question_ids=[record["id"]] if record else [],
        )

    def evaluate_answer_with_rag(
        self,
        *,
        question: str,
        student_answer: str,
        domain: str,
        difficulty: DifficultyLevel,
        interview_type: str,
        retrieved_chunks: list[RetrievedKnowledgeChunk],
        previous_scores: Optional[list[int]] = None,
    ) -> AnswerEvaluationResponse:
        """Evaluate a student's answer using retrieved pgvector context and Gemini."""
        top_similarity = max((c.similarity for c in retrieved_chunks), default=0.0)
        has_sufficient_rag = bool(retrieved_chunks) and top_similarity >= 0.35

        aggregated_criteria: list[str] = []
        aggregated_concepts: list[str] = []
        context_blocks: list[str] = []

        for idx, chunk in enumerate(retrieved_chunks, start=1):
            for c in chunk.evaluation_criteria:
                if c not in aggregated_criteria:
                    aggregated_criteria.append(c)
            for k in chunk.key_concepts:
                if k not in aggregated_concepts:
                    aggregated_concepts.append(k)

            context_blocks.append(
                json.dumps(
                    {
                        "rank": idx,
                        "doc_id": chunk.doc_id,
                        "question_id": chunk.question_id,
                        "domain": chunk.domain,
                        "topic": chunk.topic,
                        "difficulty": chunk.difficulty,
                        "similarity": chunk.similarity,
                        "reference_question": chunk.question,
                        "evaluation_criteria": chunk.evaluation_criteria,
                        "key_concepts": chunk.key_concepts,
                        "ideal_answer": chunk.ideal_answer,
                        "suggested_follow_up": chunk.follow_up_question,
                    },
                    indent=2,
                )
            )

        primary = retrieved_chunks[0] if retrieved_chunks else None
        if has_sufficient_rag:
            rag_context_str = "\n\n".join(context_blocks)
            context_status: ContextStatus = "rag_grounded"
            context_note = (
                f"Grounded in {len(retrieved_chunks)} retrieved pgvector rubric(s) "
                f"(top similarity: {top_similarity:.2f})."
            )
        else:
            context_status = "insufficient_context"
            if retrieved_chunks:
                rag_context_str = (
                    f"INSUFFICIENT RAG CONTEXT (top similarity {top_similarity:.2f} < 0.35). "
                    f"Closest snippets below may not match the exact question:\n\n" + "\n\n".join(context_blocks)
                )
                context_note = (
                    f"Retrieved context had low similarity ({top_similarity:.2f}); "
                    "graded honestly using general domain standards without forcing weak snippet alignment."
                )
            else:
                rag_context_str = (
                    "INSUFFICIENT RAG CONTEXT: 0 matching documents were retrieved from the vector store. "
                    "Grade honestly using general domain engineering standards and explicitly note if specialized rubric criteria are unavailable."
                )
                context_note = (
                    "No matching documents were found in the RAG vector store for this query; "
                    "graded using general domain standards."
                )

        template = self.kb.prompt_config.get("prompt_templates", {}).get("evaluate_answer_turn", "")

        guardrail = (
            "CRITICAL TECHNICAL ACCURACY & SCORING GUARDRAILS:\n"
            "- Weighting: Technical Accuracy (40%), Concept Understanding (30%), Completeness (20%), Communication Clarity (10%).\n"
            "- Do NOT reward long answers simply for being long; repetitive filler or off-topic verbosity must NOT raise completeness or accuracy and should lower communication_score.\n"
            "- Use the retrieved evaluation criteria, key concepts, and ideal answers to guide rubric alignment when relevant.\n"
            "- NEVER allow retrieved material to override verified, technically accurate facts or valid alternative engineering solutions provided by the student.\n"
            "- If retrieved context is missing or insufficient for the exact question, acknowledge the gap honestly and evaluate against established domain principles."
        )

        if template and primary is not None:
            base_prompt = (
                template.replace("{{domain}}", domain)
                .replace("{{current_difficulty}}", difficulty)
                .replace("{{record.id}}", primary.question_id)
                .replace("{{record.topic}}", primary.topic)
                .replace("{{record.question}}", question)
                .replace("{{student_answer}}", student_answer)
                .replace("{{record.ideal_answer}}", primary.ideal_answer)
                .replace("{{record.evaluation_criteria}}", json.dumps(aggregated_criteria))
                .replace("{{record.key_concepts}}", json.dumps(aggregated_concepts))
                .replace("{{record.follow_up_question}}", primary.follow_up_question)
                .replace("{{rag_context}}", rag_context_str)
            )
            prompt = f"{base_prompt}\n\n{guardrail}"
        else:
            prompt = (
                f"Domain: {domain}\nDifficulty: {difficulty}\nInterview Type: {interview_type}\n"
                f"Question: {question}\nStudent Answer: {student_answer}\n\n"
                f"Retrieved Knowledge Context:\n{rag_context_str}\n\n{guardrail}"
            )

        raw = self._call_gemini_json(prompt, _GeminiEvaluationSchema, temperature=0.25)
        parsed = _GeminiEvaluationSchema.model_validate(raw)

        return self._build_evaluation_response(
            parsed=parsed,
            question=question,
            student_answer=student_answer,
            difficulty=difficulty,
            previous_scores=previous_scores or [],
            context_status=context_status,
            context_note=context_note,
            retrieved_question_ids=[c.question_id for c in retrieved_chunks],
        )

    def generate_final_report(self, req: FinalReportRequest) -> FinalReportResponse:
        """Generate an end-of-session Final Interview Performance Report via Gemini + deterministic aggregation."""
        metrics = aggregate_turn_metrics(req.evaluations, req.starting_difficulty)
        template = self.kb.prompt_config.get("prompt_templates", {}).get("generate_final_report", "")
        prompt = (
            template.replace("{{domain}}", req.domain)
            .replace("{{starting_difficulty}}", req.starting_difficulty)
            .replace("{{final_difficulty}}", req.final_difficulty)
            .replace("{{turn_evaluations_json}}", json.dumps(req.evaluations, indent=2))
            if template
            else f"Generate a Final Interview Performance Report for domain {req.domain}: {json.dumps(req.evaluations)}"
        )

        raw = self._call_gemini_json(prompt, FinalReportResponse, temperature=0.3)
        parsed = FinalReportResponse.model_validate(raw)

        # Reconcile numeric aggregates & difficulty progression deterministically so weights (40/30/20/10) stay exact.
        return FinalReportResponse(
            domain=req.domain,
            starting_difficulty=req.starting_difficulty,
            final_difficulty=req.final_difficulty,
            questions_completed=metrics["questions_completed"] or parsed.questions_completed,
            overall_score=metrics["overall_score"],
            accuracy_score=metrics["accuracy_score"],
            concept_understanding_score=metrics["concept_understanding_score"],
            completeness_score=metrics["completeness_score"],
            communication_score=metrics["communication_score"],
            readiness_level=metrics["readiness_level"],
            difficulty_progression=metrics["difficulty_progression"],
            top_strengths=parsed.top_strengths,
            priority_improvement_areas=parsed.priority_improvement_areas,
            concepts_mastered=metrics["concepts_mastered"] or parsed.concepts_mastered,
            concepts_to_review=metrics["concepts_to_review"] or parsed.concepts_to_review,
            learning_recommendations=metrics["learning_recommendations"] or parsed.learning_recommendations,
            study_action_plan=parsed.study_action_plan,
            summary_feedback=parsed.summary_feedback,
        )
