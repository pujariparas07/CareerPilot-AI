"""PostgreSQL persistence and analytics repository for interview sessions, answers, and evaluations."""

from __future__ import annotations

import json
import logging
import uuid
from collections import Counter
from typing import Optional

import psycopg
from psycopg.rows import dict_row

from app.config import Settings, get_settings
from app.models.interview import (
    CompleteSessionRequest,
    ConceptStat,
    CreateSessionRequest,
    DomainPerformanceMetric,
    InterviewComparisonEntry,
    PerformanceAnalyticsResponse,
    SaveTurnRequest,
    StorageStatusResponse,
    WeakConceptStat,
)
from app.services.evaluation_engine import (
    aggregate_turn_metrics,
    clamp_score,
    compute_weighted_score,
)

logger = logging.getLogger(__name__)


class InterviewStorageError(Exception):
    """Base error for interview persistence operations."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class InterviewStorageConfigurationError(InterviewStorageError):
    """Raised when DATABASE_URL is not configured."""

    def __init__(self, message: str) -> None:
        super().__init__(message, status_code=503)


def compute_analytics_from_sessions(
    sessions: list[dict],
    *,
    storage_configured: bool = True,
) -> PerformanceAnalyticsResponse:
    """Compute domain-wise, concept-level, and comparative analytics across interview sessions."""
    if not sessions:
        return PerformanceAnalyticsResponse(
            storage_configured=storage_configured,
            total_sessions=0,
            total_questions_answered=0,
            overall_interview_score=0,
            best_score=0,
            average_accuracy=0,
            average_concept_understanding=0,
            average_completeness=0,
            average_communication=0,
        )

    total = len(sessions)
    avg = lambda key: clamp_score(sum(s.get(key, 0) for s in sessions) / total)
    overall = avg("overall_score")
    best_score = max(int(s.get("overall_score", 0)) for s in sessions)
    total_answered = sum(int(s.get("questions_completed", 0)) for s in sessions)

    # Domain-wise performance
    domain_buckets: dict[str, list[dict]] = {}
    for s in sessions:
        dom = s.get("domain") or "General"
        domain_buckets.setdefault(dom, []).append(s)

    domain_perf: list[DomainPerformanceMetric] = []
    for dom, items in sorted(domain_buckets.items(), key=lambda kv: len(kv[1]), reverse=True):
        cnt = len(items)
        q_cnt = sum(int(x.get("questions_completed", 0)) for x in items)
        domain_perf.append(
            DomainPerformanceMetric(
                domain=dom,
                sessions_count=cnt,
                questions_count=q_cnt,
                overall_score=clamp_score(sum(x.get("overall_score", 0) for x in items) / cnt),
                accuracy_score=clamp_score(sum(x.get("accuracy_score", 0) for x in items) / cnt),
                concept_understanding_score=clamp_score(
                    sum(x.get("concept_understanding_score", 0) for x in items) / cnt
                ),
                completeness_score=clamp_score(sum(x.get("completeness_score", 0) for x in items) / cnt),
                communication_score=clamp_score(sum(x.get("communication_score", 0) for x in items) / cnt),
            )
        )

    # Strongest / Weakest concepts & improvement suggestions across turns
    strong_counts: Counter[str] = Counter()
    missing_counts: Counter[str] = Counter()
    incorrect_counts: Counter[str] = Counter()
    suggestions: list[str] = []

    for s in sessions:
        for turn in s.get("turns") or []:
            ev = turn.get("evaluation")
            if not ev:
                continue
            for c in ev.get("correct_concepts") or []:
                label = str(c).strip()
                if label:
                    strong_counts[label] += 1
            for m in ev.get("missing_concepts") or []:
                label = str(m).strip()
                if label:
                    missing_counts[label] += 1
            for inc in ev.get("incorrect_concepts") or []:
                label = str(inc).strip()
                if label:
                    incorrect_counts[label] += 1
            for rec in ev.get("learning_recommendations") or []:
                text = str(rec).strip()
                if text and text not in suggestions:
                    suggestions.append(text)

    strongest = [ConceptStat(concept=c, count=n) for c, n in strong_counts.most_common(8)]
    all_weak_keys = set(missing_counts.keys()) | set(incorrect_counts.keys())
    weak_list = [
        WeakConceptStat(
            concept=k,
            missing_count=missing_counts[k],
            incorrect_count=incorrect_counts[k],
            total_issues=missing_counts[k] + incorrect_counts[k] * 2,
        )
        for k in all_weak_keys
    ]
    weak_list.sort(key=lambda w: w.total_issues, reverse=True)

    avg_acc = avg("accuracy_score")
    avg_con = avg("concept_understanding_score")
    avg_comp = avg("completeness_score")
    avg_comm = avg("communication_score")

    # Add targeted dimension-level suggestion if needed
    dim_pairs = [
        ("Technical Accuracy (40% weight)", avg_acc),
        ("Concept Understanding (30% weight)", avg_con),
        ("Completeness (20% weight)", avg_comp),
        ("Communication Clarity (10% weight)", avg_comm),
    ]
    lowest_dim, lowest_val = min(dim_pairs, key=lambda p: p[1])
    if lowest_val < 75:
        dim_tip = f"Prioritize {lowest_dim} (currently {lowest_val}/100) in upcoming mock sessions."
        if dim_tip not in suggestions:
            suggestions.insert(0, dim_tip)

    # Previous interview comparisons (sessions assumed newest-first or sorted by created_at DESC)
    ordered_asc = sorted(sessions, key=lambda x: str(x.get("created_at") or ""))
    prev_overall: Optional[int] = None
    prev_by_domain: dict[str, int] = {}
    comparisons_asc: list[InterviewComparisonEntry] = []

    for s in ordered_asc:
        score = int(s.get("overall_score", 0))
        dom = s.get("domain") or "General"
        delta_prev = score - prev_overall if prev_overall is not None else None
        dom_prev = prev_by_domain.get(dom)
        delta_dom = score - dom_prev if dom_prev is not None else None

        comparisons_asc.append(
            InterviewComparisonEntry(
                session_id=str(s.get("id", "")),
                title=str(s.get("title", "")),
                domain=dom,
                mode=str(s.get("mode", "technical")),
                difficulty=str(s.get("final_difficulty") or s.get("starting_difficulty") or "Intermediate"),
                overall_score=score,
                accuracy_score=int(s.get("accuracy_score", 0)),
                concept_understanding_score=int(s.get("concept_understanding_score", 0)),
                completeness_score=int(s.get("completeness_score", 0)),
                communication_score=int(s.get("communication_score", 0)),
                delta_from_previous=delta_prev,
                domain_delta_from_previous=delta_dom,
                created_at=str(s.get("created_at") or ""),
            )
        )
        prev_overall = score
        prev_by_domain[dom] = score

    comparisons_desc = list(reversed(comparisons_asc))[:10]

    return PerformanceAnalyticsResponse(
        storage_configured=storage_configured,
        total_sessions=total,
        total_questions_answered=total_answered,
        overall_interview_score=overall,
        best_score=best_score,
        average_accuracy=avg_acc,
        average_concept_understanding=avg_con,
        average_completeness=avg_comp,
        average_communication=avg_comm,
        domain_wise_performance=domain_perf,
        strongest_concepts=strongest,
        weakest_concepts=weak_list[:8],
        improvement_suggestions=suggestions[:6],
        previous_interview_comparisons=comparisons_desc,
    )


class PostgresInterviewStore:
    """Stores and retrieves interview sessions, answers, and evaluations in PostgreSQL."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def is_configured(self) -> bool:
        url = (self.settings.database_url or "").strip()
        return bool(url) and "your_password" not in url.lower()

    def _ensure_url(self) -> str:
        if not self.is_configured():
            raise InterviewStorageConfigurationError(
                "DATABASE_URL is not configured. Configure PostgreSQL in backend/.env to enable database persistence."
            )
        return self.settings.database_url.strip()

    def _connect(self) -> psycopg.Connection:
        url = self._ensure_url()
        try:
            return psycopg.connect(url, autocommit=False, connect_timeout=5)
        except Exception as exc:
            raise InterviewStorageError(f"Could not connect to PostgreSQL: {exc}", status_code=503) from exc

    def init_schema(self) -> None:
        schema_sql = self.settings.interview_schema_sql_path.read_text(encoding="utf-8")
        conn = self._connect()
        try:
            with conn.cursor() as cur:
                cur.execute(schema_sql)
            conn.commit()
        except Exception as exc:
            conn.rollback()
            raise InterviewStorageError(f"Failed to initialize interview storage schema: {exc}") from exc
        finally:
            conn.close()

    def get_status(self) -> StorageStatusResponse:
        if not self.is_configured():
            return StorageStatusResponse(
                database_configured=False,
                database_connected=False,
                tables_ready=False,
                session_count=0,
                message="DATABASE_URL is not configured; using browser local storage until PostgreSQL is configured.",
            )
        try:
            conn = psycopg.connect(self.settings.database_url.strip(), autocommit=True, connect_timeout=5)
        except Exception as exc:
            return StorageStatusResponse(
                database_configured=True,
                database_connected=False,
                tables_ready=False,
                session_count=0,
                message=f"PostgreSQL connection failed: {exc}",
            )

        try:
            with conn.cursor() as cur:
                cur.execute("SELECT to_regclass('public.interview_sessions') IS NOT NULL;")
                has_sess = bool(cur.fetchone()[0])
                cur.execute("SELECT to_regclass('public.interview_answers') IS NOT NULL;")
                has_ans = bool(cur.fetchone()[0])
                cur.execute("SELECT to_regclass('public.interview_evaluations') IS NOT NULL;")
                has_eval = bool(cur.fetchone()[0])
                tables_ready = has_sess and has_ans and has_eval
                count = 0
                if tables_ready:
                    cur.execute("SELECT COUNT(*) FROM interview_sessions;")
                    count = int(cur.fetchone()[0])
            return StorageStatusResponse(
                database_configured=True,
                database_connected=True,
                tables_ready=tables_ready,
                session_count=count,
                message=(
                    f"PostgreSQL interview storage ready ({count} saved sessions)."
                    if tables_ready
                    else "Connected to PostgreSQL; interview tables will be initialized on first write."
                ),
            )
        finally:
            conn.close()

    def create_session(self, req: CreateSessionRequest) -> dict:
        self.init_schema()
        session_id = req.session_id or f"int_{uuid.uuid4().hex[:12]}"
        mode_label = "HR & Behavioral" if req.mode == "hr" else "Mixed" if req.mode == "mixed" else "Technical"
        title = req.title or f"{req.domain} · {req.starting_difficulty} {mode_label}"

        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    INSERT INTO interview_sessions (
                        id, user_id, title, mode, domain, starting_difficulty, final_difficulty,
                        question_limit, difficulty_progression, status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, 'in_progress')
                    ON CONFLICT (id) DO UPDATE SET
                        title = EXCLUDED.title
                    RETURNING id, user_id, title, mode, domain, starting_difficulty, final_difficulty,
                              question_limit, questions_completed, duration_seconds, overall_score,
                              accuracy_score, concept_understanding_score, completeness_score,
                              communication_score, readiness_level, difficulty_progression, status, created_at;
                    """,
                    (
                        session_id,
                        req.user_id,
                        title,
                        req.mode,
                        req.domain,
                        req.starting_difficulty,
                        req.starting_difficulty,
                        req.question_limit,
                        json.dumps([req.starting_difficulty]),
                    ),
                )
                row = cur.fetchone()
            conn.commit()
            return self._serialize_session_row(row, turns=[])
        except Exception as exc:
            conn.rollback()
            raise InterviewStorageError(f"Failed to create interview session: {exc}") from exc
        finally:
            conn.close()

    def save_turn(self, session_id: str, req: SaveTurnRequest) -> dict:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                answer_id = f"{session_id}_t{req.turn_number}"
                cur.execute(
                    """
                    INSERT INTO interview_answers (
                        id, session_id, turn_number, question_id, domain, topic, difficulty,
                        interview_type, is_follow_up, question_text, student_answer,
                        time_spent_seconds, skipped
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (session_id, turn_number) DO UPDATE SET
                        question_id = EXCLUDED.question_id,
                        domain = EXCLUDED.domain,
                        topic = EXCLUDED.topic,
                        difficulty = EXCLUDED.difficulty,
                        interview_type = EXCLUDED.interview_type,
                        is_follow_up = EXCLUDED.is_follow_up,
                        question_text = EXCLUDED.question_text,
                        student_answer = EXCLUDED.student_answer,
                        time_spent_seconds = EXCLUDED.time_spent_seconds,
                        skipped = EXCLUDED.skipped
                    RETURNING id;
                    """,
                    (
                        answer_id,
                        session_id,
                        req.turn_number,
                        req.question_id,
                        req.domain,
                        req.topic,
                        req.difficulty,
                        req.interview_type,
                        req.is_follow_up,
                        req.question_text,
                        req.student_answer,
                        req.time_spent_seconds,
                        req.skipped,
                    ),
                )
                stored_answer_id = cur.fetchone()["id"]

                if req.evaluation is not None:
                    ev = req.evaluation
                    eval_id = f"eval_{stored_answer_id}"
                    cur.execute(
                        """
                        INSERT INTO interview_evaluations (
                            id, answer_id, session_id, accuracy_score, concept_understanding_score,
                            completeness_score, communication_score, overall_score,
                            correct_concepts, incorrect_concepts, missing_concepts,
                            strengths, weaknesses, learning_recommendations,
                            constructive_explanation, improved_answer, follow_up_question,
                            difficulty_recommendation, context_status, context_note, retrieved_question_ids
                        )
                        VALUES (
                            %s, %s, %s, %s, %s, %s, %s, %s,
                            %s::jsonb, %s::jsonb, %s::jsonb, %s::jsonb, %s::jsonb, %s::jsonb,
                            %s, %s, %s, %s::jsonb, %s, %s, %s::jsonb
                        )
                        ON CONFLICT (answer_id) DO UPDATE SET
                            accuracy_score = EXCLUDED.accuracy_score,
                            concept_understanding_score = EXCLUDED.concept_understanding_score,
                            completeness_score = EXCLUDED.completeness_score,
                            communication_score = EXCLUDED.communication_score,
                            overall_score = EXCLUDED.overall_score,
                            correct_concepts = EXCLUDED.correct_concepts,
                            incorrect_concepts = EXCLUDED.incorrect_concepts,
                            missing_concepts = EXCLUDED.missing_concepts,
                            strengths = EXCLUDED.strengths,
                            weaknesses = EXCLUDED.weaknesses,
                            learning_recommendations = EXCLUDED.learning_recommendations,
                            constructive_explanation = EXCLUDED.constructive_explanation,
                            improved_answer = EXCLUDED.improved_answer,
                            follow_up_question = EXCLUDED.follow_up_question,
                            difficulty_recommendation = EXCLUDED.difficulty_recommendation,
                            context_status = EXCLUDED.context_status,
                            context_note = EXCLUDED.context_note,
                            retrieved_question_ids = EXCLUDED.retrieved_question_ids;
                        """,
                        (
                            eval_id,
                            stored_answer_id,
                            session_id,
                            ev.accuracy_score,
                            ev.concept_understanding_score,
                            ev.completeness_score,
                            ev.communication_score,
                            ev.overall_score,
                            json.dumps(ev.correct_concepts),
                            json.dumps(ev.incorrect_concepts),
                            json.dumps(ev.missing_concepts),
                            json.dumps(ev.strengths),
                            json.dumps(ev.weaknesses),
                            json.dumps(ev.learning_recommendations),
                            ev.constructive_explanation,
                            ev.improved_answer,
                            ev.follow_up_question,
                            json.dumps(ev.difficulty_recommendation.model_dump()),
                            ev.context_status,
                            ev.context_note,
                            json.dumps(ev.retrieved_question_ids),
                        ),
                    )
            conn.commit()
            return {"status": "ok", "session_id": session_id, "turn_number": req.turn_number}
        except Exception as exc:
            conn.rollback()
            raise InterviewStorageError(f"Failed to save turn evaluation: {exc}") from exc
        finally:
            conn.close()

    def complete_session(self, session_id: str, req: CompleteSessionRequest) -> dict:
        self.init_schema()
        mode_label = "HR & Behavioral" if req.mode == "hr" else "Mixed" if req.mode == "mixed" else "Technical"
        title = req.title or f"{req.domain} · {req.starting_difficulty} {mode_label}"

        eval_dicts = [
            t.evaluation.model_dump() for t in req.turns if not t.skipped and t.evaluation is not None
        ]
        agg = aggregate_turn_metrics(eval_dicts, req.starting_difficulty)

        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    INSERT INTO interview_sessions (
                        id, user_id, title, mode, domain, starting_difficulty, final_difficulty,
                        question_limit, questions_completed, duration_seconds, overall_score,
                        accuracy_score, concept_understanding_score, completeness_score,
                        communication_score, readiness_level, difficulty_progression,
                        final_report, status, completed_at
                    )
                    VALUES (
                        %s, %s, %s, %s, %s, %s, %s,
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s::jsonb, %s::jsonb, 'completed', NOW()
                    )
                    ON CONFLICT (id) DO UPDATE SET
                        title = EXCLUDED.title,
                        final_difficulty = EXCLUDED.final_difficulty,
                        questions_completed = EXCLUDED.questions_completed,
                        duration_seconds = EXCLUDED.duration_seconds,
                        overall_score = EXCLUDED.overall_score,
                        accuracy_score = EXCLUDED.accuracy_score,
                        concept_understanding_score = EXCLUDED.concept_understanding_score,
                        completeness_score = EXCLUDED.completeness_score,
                        communication_score = EXCLUDED.communication_score,
                        readiness_level = EXCLUDED.readiness_level,
                        difficulty_progression = EXCLUDED.difficulty_progression,
                        final_report = EXCLUDED.final_report,
                        status = 'completed',
                        completed_at = NOW();
                    """,
                    (
                        session_id,
                        req.user_id,
                        title,
                        req.mode,
                        req.domain,
                        req.starting_difficulty,
                        req.final_difficulty,
                        req.question_limit,
                        agg["questions_completed"],
                        req.duration_seconds,
                        agg["overall_score"],
                        agg["accuracy_score"],
                        agg["concept_understanding_score"],
                        agg["completeness_score"],
                        agg["communication_score"],
                        agg["readiness_level"],
                        json.dumps(agg["difficulty_progression"]),
                        json.dumps(req.final_report.model_dump()) if req.final_report else None,
                    ),
                )
            conn.commit()
        except Exception as exc:
            conn.rollback()
            raise InterviewStorageError(f"Failed to complete interview session: {exc}") from exc
        finally:
            conn.close()

        for turn in req.turns:
            self.save_turn(
                session_id,
                SaveTurnRequest(
                    turn_number=turn.turn_number,
                    question_id=turn.question_id,
                    domain=turn.domain,
                    topic=turn.topic,
                    difficulty=turn.difficulty,
                    interview_type=turn.interview_type,
                    is_follow_up=turn.is_follow_up,
                    question_text=turn.question_text,
                    student_answer=turn.student_answer,
                    time_spent_seconds=turn.time_spent_seconds,
                    skipped=turn.skipped,
                    evaluation=turn.evaluation,
                ),
            )

        return self.get_session(session_id) or {"id": session_id, "status": "completed"}

    def list_sessions(self, user_id: Optional[str] = None, limit: int = 50) -> list[dict]:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                if user_id:
                    cur.execute(
                        """
                        SELECT * FROM interview_sessions
                        WHERE user_id = %s
                        ORDER BY created_at DESC
                        LIMIT %s;
                        """,
                        (user_id, max(1, min(100, limit))),
                    )
                else:
                    cur.execute(
                        """
                        SELECT * FROM interview_sessions
                        ORDER BY created_at DESC
                        LIMIT %s;
                        """,
                        (max(1, min(100, limit)),),
                    )
                session_rows = cur.fetchall()
                if not session_rows:
                    return []

                session_ids = [r["id"] for r in session_rows]
                cur.execute(
                    """
                    SELECT a.*,
                           e.accuracy_score AS eval_accuracy_score,
                           e.concept_understanding_score AS eval_concept_understanding_score,
                           e.completeness_score AS eval_completeness_score,
                           e.communication_score AS eval_communication_score,
                           e.overall_score AS eval_overall_score,
                           e.correct_concepts, e.incorrect_concepts, e.missing_concepts,
                           e.strengths, e.weaknesses, e.learning_recommendations,
                           e.constructive_explanation, e.improved_answer, e.follow_up_question,
                           e.difficulty_recommendation, e.context_status, e.context_note,
                           e.retrieved_question_ids
                    FROM interview_answers a
                    LEFT JOIN interview_evaluations e ON e.answer_id = a.id
                    WHERE a.session_id = ANY(%s)
                    ORDER BY a.turn_number ASC;
                    """,
                    (session_ids,),
                )
                turn_rows = cur.fetchall()

            turns_by_session: dict[str, list[dict]] = {}
            for tr in turn_rows:
                turns_by_session.setdefault(tr["session_id"], []).append(self._serialize_turn_row(tr))

            return [
                self._serialize_session_row(sr, turns=turns_by_session.get(sr["id"], []))
                for sr in session_rows
            ]
        finally:
            conn.close()

    def get_session(self, session_id: str) -> Optional[dict]:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute("SELECT * FROM interview_sessions WHERE id = %s;", (session_id,))
                sr = cur.fetchone()
                if not sr:
                    return None
                cur.execute(
                    """
                    SELECT a.*,
                           e.accuracy_score AS eval_accuracy_score,
                           e.concept_understanding_score AS eval_concept_understanding_score,
                           e.completeness_score AS eval_completeness_score,
                           e.communication_score AS eval_communication_score,
                           e.overall_score AS eval_overall_score,
                           e.correct_concepts, e.incorrect_concepts, e.missing_concepts,
                           e.strengths, e.weaknesses, e.learning_recommendations,
                           e.constructive_explanation, e.improved_answer, e.follow_up_question,
                           e.difficulty_recommendation, e.context_status, e.context_note,
                           e.retrieved_question_ids
                    FROM interview_answers a
                    LEFT JOIN interview_evaluations e ON e.answer_id = a.id
                    WHERE a.session_id = %s
                    ORDER BY a.turn_number ASC;
                    """,
                    (session_id,),
                )
                turn_rows = cur.fetchall()
            return self._serialize_session_row(
                sr, turns=[self._serialize_turn_row(tr) for tr in turn_rows]
            )
        finally:
            conn.close()

    def delete_session(self, session_id: str) -> bool:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor() as cur:
                cur.execute("DELETE FROM interview_sessions WHERE id = %s;", (session_id,))
                deleted = cur.rowcount > 0
            conn.commit()
            return deleted
        except Exception as exc:
            conn.rollback()
            raise InterviewStorageError(f"Failed to delete session: {exc}") from exc
        finally:
            conn.close()

    def get_analytics(self, user_id: Optional[str] = None) -> PerformanceAnalyticsResponse:
        if not self.is_configured():
            return compute_analytics_from_sessions([], storage_configured=False)
        sessions = self.list_sessions(user_id=user_id, limit=100)
        return compute_analytics_from_sessions(sessions, storage_configured=True)

    @staticmethod
    def _serialize_turn_row(tr: dict) -> dict:
        evaluation = None
        if tr.get("eval_overall_score") is not None:
            evaluation = {
                "question": tr["question_text"],
                "student_answer": tr["student_answer"],
                "accuracy_score": tr["eval_accuracy_score"],
                "concept_understanding_score": tr["eval_concept_understanding_score"],
                "completeness_score": tr["eval_completeness_score"],
                "communication_score": tr["eval_communication_score"],
                "overall_score": tr["eval_overall_score"],
                "correct_concepts": list(tr.get("correct_concepts") or []),
                "incorrect_concepts": list(tr.get("incorrect_concepts") or []),
                "missing_concepts": list(tr.get("missing_concepts") or []),
                "strengths": list(tr.get("strengths") or []),
                "weaknesses": list(tr.get("weaknesses") or []),
                "learning_recommendations": list(tr.get("learning_recommendations") or []),
                "constructive_explanation": tr.get("constructive_explanation") or "",
                "improved_answer": tr.get("improved_answer") or "",
                "follow_up_question": tr.get("follow_up_question") or "",
                "difficulty_recommendation": dict(tr.get("difficulty_recommendation") or {}),
                "context_status": tr.get("context_status") or "dataset_rubric",
                "context_note": tr.get("context_note") or "",
                "retrieved_question_ids": list(tr.get("retrieved_question_ids") or []),
            }
        return {
            "turn_number": tr["turn_number"],
            "question_id": tr["question_id"],
            "domain": tr["domain"],
            "topic": tr.get("topic") or "",
            "difficulty": tr["difficulty"],
            "interview_type": tr["interview_type"],
            "is_follow_up": bool(tr.get("is_follow_up", False)),
            "question_text": tr["question_text"],
            "student_answer": tr["student_answer"],
            "time_spent_seconds": tr["time_spent_seconds"],
            "skipped": bool(tr["skipped"]),
            "evaluation": evaluation,
        }

    @staticmethod
    def _serialize_session_row(sr: dict, turns: list[dict]) -> dict:
        created_at = sr.get("created_at")
        completed_at = sr.get("completed_at")
        return {
            "id": sr["id"],
            "user_id": sr["user_id"],
            "title": sr["title"],
            "mode": sr["mode"],
            "domain": sr["domain"],
            "starting_difficulty": sr["starting_difficulty"],
            "final_difficulty": sr["final_difficulty"],
            "question_limit": sr["question_limit"],
            "questions_completed": sr["questions_completed"],
            "duration_seconds": sr["duration_seconds"],
            "overall_score": sr["overall_score"],
            "accuracy_score": sr["accuracy_score"],
            "concept_understanding_score": sr["concept_understanding_score"],
            "completeness_score": sr["completeness_score"],
            "communication_score": sr["communication_score"],
            "readiness_level": sr["readiness_level"],
            "difficulty_progression": list(sr.get("difficulty_progression") or []),
            "final_report": sr.get("final_report"),
            "status": sr["status"],
            "created_at": created_at.isoformat() if hasattr(created_at, "isoformat") else str(created_at or ""),
            "completed_at": completed_at.isoformat() if hasattr(completed_at, "isoformat") else (str(completed_at) if completed_at else None),
            "turns": turns,
        }
