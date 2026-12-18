"""Automated tests for the CareerPilot AI Interview Coach FastAPI backend."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402
from app.services import gemini_service  # noqa: E402


client = TestClient(app)


def test_health_and_metadata_loaded(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)

    health = client.get("/api/health")
    assert health.status_code == 200
    body = health.json()
    assert body["dataset_loaded"] is True
    assert body["dataset_question_count"] == 50
    assert body["prompt_config_loaded"] is True
    assert body["gemini_configured"] is False
    assert body["status"] == "degraded"

    meta = client.get("/api/interview/meta")
    assert meta.status_code == 200
    assert meta.json()["total_questions"] == 50
    assert len(meta.json()["domains"]) == 5


def test_missing_api_key_returns_503(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)

    res = client.post(
        "/api/interview/question",
        json={
            "domain": "Python",
            "difficulty": "Beginner",
            "interview_type": "technical",
        },
    )
    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


def test_generate_question_success(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-123")

    fake_payload = {
        "topic": "Built-in Data Structures",
        "question": "Explain the difference between a list and a tuple in Python and when each is preferred.",
        "hint": "Contrast mutability, hashability, and memory allocation.",
        "estimated_minutes": 3,
        "evaluation_criteria": [
            "Contrasts mutability vs immutability",
            "Explains hashability for dictionary keys",
        ],
        "key_concepts": ["mutability", "immutability", "hashability"],
        "suggested_follow_up": "Can a tuple containing a list be hashed?",
        "ideal_answer_reference": "Lists are mutable sequences while tuples are immutable and hashable when elements are immutable.",
    }

    class FakeModels:
        def generate_content(self, **kwargs):
            return SimpleNamespace(text=json.dumps(fake_payload))

    class FakeClient:
        def __init__(self, api_key=None):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_service.genai, "Client", FakeClient)

    res = client.post(
        "/api/interview/question",
        json={
            "domain": "Python",
            "difficulty": "Beginner",
            "interview_type": "technical",
            "question_number": 1,
            "total_questions": 5,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["domain"] == "Python"
    assert data["difficulty"] == "Beginner"
    assert data["interview_type"] == "technical"
    assert data["dataset_grounded"] is True
    assert data["question"] == fake_payload["question"]
    assert len(data["evaluation_criteria"]) == 2


def test_evaluate_answer_structured_response(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-123")

    fake_eval = {
        "question": "What are the key differences between lists, tuples, and sets in Python, and when would you choose each in practice?",
        "student_answer": "Lists are mutable, tuples are immutable, and sets store unique values.",
        "accuracy_score": 76,
        "concept_understanding_score": 70,
        "completeness_score": 65,
        "communication_score": 82,
        "correct_concepts": ["mutability", "immutability", "uniqueness"],
        "incorrect_concepts": [],
        "strengths": ["Clear and concise distinction between the three structures."],
        "weaknesses": ["Omitted O(1) hash lookup complexity for sets and hashability rules."],
        "missing_concepts": ["hashability", "time complexity"],
        "learning_recommendations": [
            "Review Python hashability rules and why mutable types cannot be hashed.",
            "Compare O(1) set lookup vs O(n) list scan complexity.",
        ],
        "constructive_explanation": "You covered the core semantics well; adding hashability and O(1) lookup time strengthens technical depth.",
        "improved_answer": "Lists are mutable ordered sequences, tuples are immutable and hashable when elements are immutable, and sets store unique hashable items with O(1) average lookup.",
        "follow_up_question": "If a tuple contains a list, can it be used as a dictionary key?",
        "difficulty_recommendation": {
            "current_difficulty": "Beginner",
            "next_difficulty": "Beginner",
            "action": "maintain",
            "reason": "Weighted score is 76/100; reinforce complexity analysis before stepping up.",
        },
    }

    class FakeModels:
        def generate_content(self, **kwargs):
            return SimpleNamespace(text=json.dumps(fake_eval))

    class FakeClient:
        def __init__(self, api_key=None):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_service.genai, "Client", FakeClient)

    res = client.post(
        "/api/interview/evaluate",
        json={
            "question_id": "py-01",
            "question": fake_eval["question"],
            "student_answer": fake_eval["student_answer"],
            "domain": "Python",
            "difficulty": "Beginner",
            "interview_type": "technical",
        },
    )
    assert res.status_code == 200
    data = res.json()
    required_keys = [
        "question",
        "student_answer",
        "accuracy_score",
        "concept_understanding_score",
        "completeness_score",
        "communication_score",
        "overall_score",
        "strengths",
        "weaknesses",
        "missing_concepts",
        "incorrect_concepts",
        "learning_recommendations",
        "improved_answer",
        "follow_up_question",
    ]
    for key in required_keys:
        assert key in data
    assert data["accuracy_score"] == 76
    assert data["concept_understanding_score"] == 70
    assert data["completeness_score"] == 65
    assert data["communication_score"] == 82
    # 76*0.40 + 70*0.30 + 65*0.20 + 82*0.10 = 30.4 + 21.0 + 13.0 + 8.2 = 72.6 -> 73
    assert data["overall_score"] == 73
    assert data["difficulty_recommendation"]["action"] == "maintain"


def test_malformed_gemini_json_returns_502(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-123")

    class FakeModels:
        def generate_content(self, **kwargs):
            return SimpleNamespace(text="not-valid-json")

    class FakeClient:
        def __init__(self, api_key=None):
            self.models = FakeModels()

    monkeypatch.setattr(gemini_service.genai, "Client", FakeClient)

    res = client.post(
        "/api/interview/question",
        json={"domain": "Java", "difficulty": "Intermediate", "interview_type": "technical"},
    )
    assert res.status_code == 502
    assert "malformed JSON" in res.json()["detail"]
