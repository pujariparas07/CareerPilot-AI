"""Tests for the Interview Evaluation & Performance Analytics Engine."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from types import SimpleNamespace

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402
from app.models.interview import CreateSessionRequest  # noqa: E402
from app.services import gemini_service  # noqa: E402
from app.services.evaluation_engine import (  # noqa: E402
    SCORE_WEIGHTS,
    apply_scoring_guardrails,
    compute_adaptive_difficulty,
    compute_weighted_score,
)
from app.services.interview_store import (  # noqa: E402
    PostgresInterviewStore,
    compute_analytics_from_sessions,
)

client = TestClient(app)


# ---------------------------------------------------------------------------
# 1. Score Calculations (40% / 30% / 20% / 10%) & Anti-Verbosity Guardrails
# ---------------------------------------------------------------------------
def test_score_weights_and_calculation():
    assert SCORE_WEIGHTS == {
        "technical_accuracy": 0.40,
        "concept_understanding": 0.30,
        "completeness": 0.20,
        "communication_clarity": 0.10,
    }
    assert sum(SCORE_WEIGHTS.values()) == 1.0

    # 90*0.4 + 80*0.3 + 70*0.2 + 60*0.1 = 36 + 24 + 14 + 6 = 80
    assert compute_weighted_score(90, 80, 70, 60) == 80
    # 100*0.4 + 50*0.3 + 50*0.2 + 100*0.1 = 40 + 15 + 10 + 10 = 75
    assert compute_weighted_score(100, 50, 50, 100) == 75
    # Clamping bounds
    assert compute_weighted_score(120, -10, 50, 50) == 55


def test_long_padded_answer_not_rewarded():
    padded_answer = " ".join(["python list mutable tuple immutable"] * 25)
    acc, con, comp, comm = apply_scoring_guardrails(
        student_answer=padded_answer,
        accuracy_score=40,
        concept_understanding_score=35,
        completeness_score=90,
        communication_score=85,
        correct_concepts=["mutability"],
        incorrect_concepts=[],
    )
    assert comp <= 40
    assert comm <= 45


# ---------------------------------------------------------------------------
# 2. Answer Quality Scenarios: Correct, Partially Correct, Incorrect, Irrelevant
# ---------------------------------------------------------------------------
def _install_eval_fake_gemini(monkeypatch):
    def fake_response_for_prompt(prompt: str) -> dict:
        lower = prompt.lower()
        if "i really enjoy eating pizza" in lower:
            return {
                "question": "Explain Python's Global Interpreter Lock (GIL).",
                "student_answer": "I really enjoy eating pizza and watching movies on weekends.",
                "accuracy_score": 5,
                "concept_understanding_score": 5,
                "completeness_score": 5,
                "communication_score": 70,  # Guardrail should cap communication on irrelevant answers
                "correct_concepts": [],
                "incorrect_concepts": ["Off-topic response unrelated to Python concurrency or the GIL"],
                "strengths": ["Submitted a readable sentence."],
                "weaknesses": ["Completely irrelevant to the question asked."],
                "missing_concepts": ["CPython mutex", "CPU-bound vs I/O-bound", "multiprocessing"],
                "learning_recommendations": ["Review CPython GIL basics and thread synchronization."],
                "constructive_explanation": "Your answer did not address Python's GIL.",
                "improved_answer": "The GIL is a mutex in CPython protecting object reference counts...",
                "follow_up_question": "How does multiprocessing bypass the GIL for CPU-bound work?",
                "difficulty_recommendation": {
                    "current_difficulty": "Intermediate",
                    "next_difficulty": "Beginner",
                    "action": "decrease",
                    "reason": "Off-topic response.",
                },
            }
        if "sets preserve insertion order" in lower:
            return {
                "question": "What are the differences between lists, tuples, and sets?",
                "student_answer": "Lists are mutable and sets preserve insertion order like lists.",
                "accuracy_score": 38,
                "concept_understanding_score": 35,
                "completeness_score": 30,
                "communication_score": 62,
                "correct_concepts": ["list mutability"],
                "incorrect_concepts": ["Sets do not preserve insertion order; they are unordered hash tables."],
                "strengths": ["Correctly noted that lists are mutable."],
                "weaknesses": ["Confused set ordering with list/dict ordering and omitted tuples/hashability."],
                "missing_concepts": ["tuple immutability", "hashability", "O(1) lookup"],
                "learning_recommendations": ["Review Python set internals and hashability rules."],
                "constructive_explanation": "Sets are unordered hash tables, unlike lists.",
                "improved_answer": "Lists are mutable sequences, tuples are immutable, and sets store unique hashable items.",
                "follow_up_question": "Why must set elements be hashable?",
                "difficulty_recommendation": {
                    "current_difficulty": "Beginner",
                    "next_difficulty": "Beginner",
                    "action": "maintain",
                    "reason": "Core misconception present.",
                },
            }
        if "partial_answer_marker" in lower:
            return {
                "question": "What are the differences between lists, tuples, and sets?",
                "student_answer": "partial_answer_marker: Lists are mutable and tuples are immutable.",
                "accuracy_score": 78,
                "concept_understanding_score": 68,
                "completeness_score": 55,
                "communication_score": 80,
                "correct_concepts": ["list mutability", "tuple immutability"],
                "incorrect_concepts": [],
                "strengths": ["Accurately contrasted list mutability and tuple immutability."],
                "weaknesses": ["Did not discuss sets, hashability, or lookup complexity."],
                "missing_concepts": ["hashability", "set uniqueness", "time complexity"],
                "learning_recommendations": ["Practice explaining O(1) hash-table lookup for sets."],
                "constructive_explanation": "Good start on mutability; add sets and complexity for full coverage.",
                "improved_answer": "Lists are mutable, tuples are immutable and hashable, and sets provide O(1) lookup.",
                "follow_up_question": "When would a tuple fail to work as a dictionary key?",
                "difficulty_recommendation": {
                    "current_difficulty": "Beginner",
                    "next_difficulty": "Beginner",
                    "action": "maintain",
                    "reason": "Partial coverage.",
                },
            }
        return {
            "question": "What are the differences between lists, tuples, and sets?",
            "student_answer": "Lists are mutable sequences, tuples are immutable and hashable when elements are immutable, and sets offer O(1) average lookup for unique hashable items.",
            "accuracy_score": 94,
            "concept_understanding_score": 90,
            "completeness_score": 92,
            "communication_score": 90,
            "correct_concepts": ["mutability", "immutability", "hashability", "time complexity"],
            "incorrect_concepts": [],
            "strengths": ["Accurate, complete, and concise explanation covering complexity and hashability."],
            "weaknesses": [],
            "missing_concepts": [],
            "learning_recommendations": ["Move on to Intermediate topics such as generators and decorators."],
            "constructive_explanation": "Excellent mastery of Python's core collection trade-offs.",
            "improved_answer": "Lists are mutable sequences, tuples are immutable and hashable...",
            "follow_up_question": "How does Python resize dynamic arrays for lists under the hood?",
            "difficulty_recommendation": {
                "current_difficulty": "Beginner",
                "next_difficulty": "Intermediate",
                "action": "increase",
                "reason": "Strong mastery.",
            },
        }

    class FakeModels:
        def generate_content(self, **kwargs):
            prompt = kwargs["contents"]
            if "Generate ONE interview question" in prompt:
                return SimpleNamespace(
                    text=json.dumps(
                        {
                            "topic": "Built-in Data Structures",
                            "question": "What are the differences between lists, tuples, and sets in Python?",
                            "hint": "Mention mutability, hashability, and complexity.",
                            "estimated_minutes": 3,
                            "evaluation_criteria": ["Contrasts mutability", "Covers hashability"],
                            "key_concepts": ["mutability", "immutability", "hashability"],
                            "suggested_follow_up": "Can a tuple containing a list be hashed?",
                            "ideal_answer_reference": "Lists are mutable, tuples immutable, sets unique O(1) lookup.",
                        }
                    )
                )
            if "Final Interview Performance Report" in prompt:
                return SimpleNamespace(
                    text=json.dumps(
                        {
                            "domain": "Python",
                            "starting_difficulty": "Beginner",
                            "final_difficulty": "Intermediate",
                            "questions_completed": 2,
                            "overall_score": 70,
                            "accuracy_score": 70,
                            "concept_understanding_score": 70,
                            "completeness_score": 70,
                            "communication_score": 70,
                            "readiness_level": "Developing",
                            "difficulty_progression": ["Beginner", "Intermediate"],
                            "top_strengths": ["Clear explanation of mutability"],
                            "priority_improvement_areas": ["Deepen hashability and complexity analysis"],
                            "concepts_mastered": ["mutability"],
                            "concepts_to_review": ["hashability"],
                            "learning_recommendations": ["Review hashability rules"],
                            "study_action_plan": ["Practice complexity comparisons"],
                            "summary_feedback": "Good progression across the session.",
                        }
                    )
                )
            return SimpleNamespace(text=json.dumps(fake_response_for_prompt(prompt)))

    class FakeClient:
        def __init__(self, api_key=None):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_service.genai, "Client", FakeClient)


def test_evaluate_correct_partial_incorrect_and_irrelevant_answers(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-xyz")
    _install_eval_fake_gemini(monkeypatch)

    # 1. Correct answer
    r_correct = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-01",
            "question": "What are the differences between lists, tuples, and sets?",
            "student_answer": "Lists are mutable sequences, tuples are immutable and hashable, sets provide O(1) lookup.",
            "domain": "Python",
            "difficulty": "Beginner",
        },
    ).json()
    # 94*0.4 + 90*0.3 + 92*0.2 + 90*0.1 = 37.6 + 27 + 18.4 + 9 = 92
    assert r_correct["overall_score"] == 92
    assert r_correct["context_status"] == "dataset_rubric"
    assert len(r_correct["learning_recommendations"]) >= 1
    assert r_correct["difficulty_recommendation"]["action"] == "increase"
    assert r_correct["difficulty_recommendation"]["next_difficulty"] == "Intermediate"

    # 2. Partially correct answer
    r_partial = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-01",
            "question": "What are the differences between lists, tuples, and sets?",
            "student_answer": "partial_answer_marker: Lists are mutable and tuples are immutable.",
            "domain": "Python",
            "difficulty": "Beginner",
        },
    ).json()
    # 78*0.4 + 68*0.3 + 55*0.2 + 80*0.1 = 31.2 + 20.4 + 11 + 8 = 70.6 -> 71
    assert r_partial["overall_score"] == 71
    assert "hashability" in r_partial["missing_concepts"]
    assert r_partial["difficulty_recommendation"]["action"] == "maintain"

    # 3. Incorrect answer
    r_incorrect = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-01",
            "question": "What are the differences between lists, tuples, and sets?",
            "student_answer": "Lists are mutable and sets preserve insertion order like lists.",
            "domain": "Python",
            "difficulty": "Beginner",
        },
    ).json()
    # 38*0.4 + 35*0.3 + 30*0.2 + 62*0.1 = 15.2 + 10.5 + 6 + 6.2 = 37.9 -> 38
    assert r_incorrect["overall_score"] == 38
    assert len(r_incorrect["incorrect_concepts"]) == 1

    # 4. Irrelevant answer (guardrails cap completeness & communication)
    r_irrelevant = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-08",
            "question": "Explain Python's Global Interpreter Lock (GIL).",
            "student_answer": "I really enjoy eating pizza and watching movies on weekends.",
            "domain": "Python",
            "difficulty": "Intermediate",
        },
    ).json()
    assert r_irrelevant["overall_score"] <= 15
    assert r_irrelevant["communication_score"] <= 40
    assert r_irrelevant["difficulty_recommendation"]["action"] == "decrease"
    assert r_irrelevant["difficulty_recommendation"]["next_difficulty"] == "Beginner"


def test_insufficient_context_honest_reporting(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-xyz")
    _install_eval_fake_gemini(monkeypatch)

    res = client.post(
        "/api/interview/evaluate",
        json={
            "question": "Explain Raft leader election term numbers.",
            "student_answer": "Raft uses monotonic term numbers to detect stale leaders.",
            "domain": "System Design",
            "difficulty": "Advanced",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["context_status"] == "insufficient_context"
    assert "no matching knowledge-base rubric" in body["context_note"].lower()


# ---------------------------------------------------------------------------
# 3. Adaptive Difficulty & Question Limit Enforcement
# ---------------------------------------------------------------------------
def test_adaptive_difficulty_progression():
    # Single moderately strong turn (79) does NOT immediately jump; two consecutive strong turns DO jump
    next_d, action, _ = compute_adaptive_difficulty(
        current_difficulty="Beginner",
        overall_score=79,
        accuracy_score=80,
        incorrect_concepts=[],
        previous_scores=[],
    )
    assert (next_d, action) == ("Beginner", "maintain")

    next_d, action, _ = compute_adaptive_difficulty(
        current_difficulty="Beginner",
        overall_score=80,
        accuracy_score=82,
        incorrect_concepts=[],
        previous_scores=[79],
    )
    assert (next_d, action) == ("Intermediate", "increase")

    # Struggling drops from Intermediate -> Beginner
    next_d, action, _ = compute_adaptive_difficulty(
        current_difficulty="Intermediate",
        overall_score=48,
        accuracy_score=42,
        incorrect_concepts=["misconception"],
        previous_scores=[72],
    )
    assert (next_d, action) == ("Beginner", "decrease")


def test_question_limit_and_follow_up_selection(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-xyz")
    _install_eval_fake_gemini(monkeypatch)

    # Reject question_number > total_questions
    over_limit = client.post(
        "/api/interview/question",
        json={
            "domain": "Python",
            "difficulty": "Beginner",
            "interview_type": "technical",
            "question_number": 4,
            "total_questions": 3,
        },
    )
    assert over_limit.status_code == 400
    assert "limit" in over_limit.json()["detail"].lower()

    # Select follow-up when previous score < 82 and missing concepts exist (within limit)
    follow_up_turn = client.post(
        "/api/interview/question",
        json={
            "domain": "Python",
            "difficulty": "Beginner",
            "interview_type": "technical",
            "question_number": 2,
            "total_questions": 3,
            "asked_questions": ["What are the differences between lists, tuples, and sets in Python?"],
            "previous_score": 68,
            "previous_scores": [68],
            "previous_missing_concepts": ["hashability"],
            "previous_question": "What are the differences between lists, tuples, and sets in Python?",
            "previous_follow_up": "Can a tuple containing a list be hashed?",
            "followup_streak": 0,
        },
    )
    assert follow_up_turn.status_code == 200
    assert follow_up_turn.json()["is_follow_up"] is True


# ---------------------------------------------------------------------------
# 4. Complete Interview Flow + Final Report + Analytics
# ---------------------------------------------------------------------------
def test_complete_interview_flow_and_analytics(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-xyz")
    _install_eval_fake_gemini(monkeypatch)

    q1 = client.post(
        "/api/interview/question",
        json={"domain": "Python", "difficulty": "Beginner", "question_number": 1, "total_questions": 2},
    ).json()

    ev1 = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": q1["question_id"],
            "question": q1["question"],
            "student_answer": "partial_answer_marker: Lists are mutable and tuples are immutable.",
            "domain": "Python",
            "difficulty": "Beginner",
        },
    ).json()

    ev2 = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-01",
            "question": q1["question"],
            "student_answer": "Lists are mutable sequences, tuples are immutable and hashable, sets provide O(1) lookup.",
            "domain": "Python",
            "difficulty": "Intermediate",
        },
    ).json()

    report = client.post(
        "/api/interview/report",
        json={
            "domain": "Python",
            "starting_difficulty": "Beginner",
            "final_difficulty": ev2["difficulty_recommendation"]["next_difficulty"],
            "evaluations": [ev1, ev2],
        },
    )
    assert report.status_code == 200
    rep = report.json()
    assert rep["questions_completed"] == 2
    assert rep["accuracy_score"] == round((ev1["accuracy_score"] + ev2["accuracy_score"]) / 2)
    assert rep["completeness_score"] == round((ev1["completeness_score"] + ev2["completeness_score"]) / 2)

    # Verify analytics computation across multiple sessions
    sessions = [
        {
            "id": "s1",
            "title": "Python · Beginner Technical",
            "domain": "Python",
            "mode": "technical",
            "starting_difficulty": "Beginner",
            "final_difficulty": "Beginner",
            "questions_completed": 2,
            "overall_score": 68,
            "accuracy_score": 70,
            "concept_understanding_score": 65,
            "completeness_score": 65,
            "communication_score": 75,
            "created_at": "2026-12-01T10:00:00Z",
            "turns": [{"evaluation": ev1}],
        },
        {
            "id": "s2",
            "title": "Python · Intermediate Technical",
            "domain": "Python",
            "mode": "technical",
            "starting_difficulty": "Beginner",
            "final_difficulty": "Intermediate",
            "questions_completed": 2,
            "overall_score": 84,
            "accuracy_score": 86,
            "concept_understanding_score": 84,
            "completeness_score": 80,
            "communication_score": 85,
            "created_at": "2026-12-10T10:00:00Z",
            "turns": [{"evaluation": ev2}],
        },
    ]
    analytics = compute_analytics_from_sessions(sessions, storage_configured=True)
    assert analytics.total_sessions == 2
    assert analytics.overall_interview_score == 76
    assert analytics.domain_wise_performance[0].domain == "Python"
    assert len(analytics.strongest_concepts) > 0
    assert len(analytics.weakest_concepts) > 0
    assert analytics.previous_interview_comparisons[0].delta_from_previous == 16


def test_storage_endpoints_unconfigured_and_analytics(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)

    status = client.get("/api/interview/storage/status")
    assert status.status_code == 200
    assert status.json()["database_configured"] is False

    sessions = client.get("/api/interview/sessions")
    assert sessions.status_code == 200
    assert sessions.json()["storage_configured"] is False
    assert sessions.json()["sessions"] == []

    analytics = client.get("/api/interview/analytics")
    assert analytics.status_code == 200
    assert analytics.json()["storage_configured"] is False
    assert analytics.json()["total_sessions"] == 0


def test_postgres_interview_store_sql_params_and_roundtrip(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://postgres:secret@127.0.0.1:5432/careerpilot_ai")
    executed: list[tuple[str, object]] = []

    sample_session_row = {
        "id": "int_test_1",
        "user_id": "u_1",
        "title": "Python · Beginner Technical",
        "mode": "technical",
        "domain": "Python",
        "starting_difficulty": "Beginner",
        "final_difficulty": "Intermediate",
        "question_limit": 3,
        "questions_completed": 1,
        "duration_seconds": 90,
        "overall_score": 88,
        "accuracy_score": 90,
        "concept_understanding_score": 88,
        "completeness_score": 85,
        "communication_score": 85,
        "readiness_level": "Strong Hire",
        "difficulty_progression": ["Beginner"],
        "final_report": None,
        "status": "completed",
        "created_at": "2026-12-18T10:00:00Z",
        "completed_at": "2026-12-18T10:01:30Z",
    }

    class FakeCursor:
        def __init__(self):
            self.last_sql = ""

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql, params=None):
            if params is not None:
                assert isinstance(params, (tuple, list, dict)), f"Invalid psycopg params type: {type(params)}"
            self.last_sql = str(sql)
            executed.append((self.last_sql, params))

        def fetchone(self):
            if "RETURNING id" in self.last_sql and "interview_answers" in self.last_sql:
                return {"id": "int_test_1_t1"}
            return sample_session_row

        def fetchall(self):
            if "FROM interview_sessions" in self.last_sql:
                return [sample_session_row]
            return []

    class FakeConn:
        def cursor(self, **kwargs):
            return FakeCursor()

        def commit(self):
            pass

        def rollback(self):
            pass

        def close(self):
            pass

    monkeypatch.setattr("app.services.interview_store.psycopg.connect", lambda *a, **kw: FakeConn())

    store = PostgresInterviewStore()
    created = store.create_session(
        CreateSessionRequest(session_id="int_test_1", user_id="u_1", domain="Python", starting_difficulty="Beginner")
    )
    assert created["id"] == "int_test_1"

    sessions = store.list_sessions(user_id=None, limit=20)
    assert len(sessions) == 1
    assert sessions[0]["overall_score"] == 88
    assert any("LIMIT %s" in sql and isinstance(params, tuple) and params == (20,) for sql, params in executed)
