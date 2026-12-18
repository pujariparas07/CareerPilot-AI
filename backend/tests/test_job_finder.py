"""Automated tests for the CareerPilot AI Job Finder backend module."""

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
from app.models.jobs import StudentJobProfile  # noqa: E402
from app.services import job_matcher  # noqa: E402
from app.services.job_catalog import JobCatalogService  # noqa: E402

client = TestClient(app)

SAMPLE_PROFILE = {
    "user_id": "u_demo",
    "full_name": "Aarav Sharma",
    "skills": ["JavaScript", "React", "HTML", "CSS", "Tailwind CSS", "Node.js", "Git", "SQL"],
    "education": [{"degree": "B.Tech", "field": "Computer Science"}],
    "experience_level": "fresher",
    "preferred_locations": ["Bengaluru", "Remote"],
    "job_types": ["Internship", "Full-time"],
    "target_role": "Frontend Developer",
    "target_domain": "Web Development",
    "career_interests": ["Frontend Development", "Web Development"],
}


def test_job_catalog_honestly_marks_mock_listings():
    res = client.get("/api/jobs/meta")
    assert res.status_code == 200
    meta = res.json()
    assert meta["live_data_configured"] is False
    assert meta["total_listings"] >= 10
    assert "Internship" in meta["job_types"]
    assert "Full-time" in meta["job_types"]
    assert "Part-time" in meta["job_types"]

    catalog = JobCatalogService().list_jobs()
    for job in catalog:
        assert job.is_live_verified is False
        assert job.listing_source_type == "mock"
        assert job.application_url is None


def test_search_filters_and_sorting():
    # 1. Search by title/company + filter by Internship
    res = client.post(
        "/api/jobs/search",
        json={
            "query": "Frontend",
            "job_type": "Internship",
            "profile": SAMPLE_PROFILE,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] >= 1
    assert all(item["job"]["job_type"] == "Internship" for item in body["results"])

    # 2. Filter by Part-time
    pt = client.post(
        "/api/jobs/search",
        json={"job_type": "Part-time", "profile": SAMPLE_PROFILE},
    ).json()
    assert pt["total"] >= 2
    assert all(item["job"]["job_type"] == "Part-time" for item in pt["results"])

    # 3. Filter by location + experience level + required skills
    filtered = client.post(
        "/api/jobs/search",
        json={
            "location": "Bengaluru",
            "experience_level": "Student / Fresher",
            "skills": ["React", "JavaScript"],
            "sort_by": "salary_desc",
            "profile": SAMPLE_PROFILE,
        },
    ).json()
    assert filtered["total"] >= 1
    for item in filtered["results"]:
        assert "bengaluru" in item["job"]["location"].lower()
        assert "Student / Fresher" in item["job"]["experience_level"]

    # Verify salary_desc sorting order
    salaries = [item["job"]["salary_max"] or item["job"]["salary_min"] or 0 for item in filtered["results"]]
    assert salaries == sorted(salaries, reverse=True)


def test_job_matching_calculations_and_gemini_enrichment(monkeypatch):
    # Deterministic match without Gemini
    res = client.post(
        "/api/jobs/match",
        json={"job_id": "j_1", "profile": SAMPLE_PROFILE, "use_gemini": False},
    )
    assert res.status_code == 200
    m = res.json()
    assert 0 <= m["compatibility_score"] <= 100
    assert "React" in m["matching_skills"]
    assert "JavaScript" in m["matching_skills"]
    assert "TypeScript" in m["missing_skills"]
    assert len(m["improvement_suggestions"]) >= 1
    assert m["suitability_explanation"]
    assert m["ai_enriched"] is False

    # Higher skill profile yields higher score than empty-skill profile
    empty_res = client.post(
        "/api/jobs/match",
        json={
            "job_id": "j_1",
            "profile": {"skills": [], "experience_level": "fresher"},
            "use_gemini": False,
        },
    ).json()
    assert m["compatibility_score"] > empty_res["compatibility_score"]

    # Optional Gemini enrichment when API key configured
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key")

    class FakeModels:
        def generate_content(self, **kwargs):
            return SimpleNamespace(
                text=json.dumps(
                    {
                        "suitability_explanation": "Strong frontend alignment with React and JavaScript.",
                        "improvement_suggestions": ["Build a TypeScript checkout widget to close the gap."],
                    }
                )
            )

    class FakeClient:
        def __init__(self, api_key=None):
            self.models = FakeModels()

    monkeypatch.setattr(job_matcher.genai, "Client", FakeClient)

    enriched = client.post(
        "/api/jobs/match",
        json={"job_id": "j_1", "profile": SAMPLE_PROFILE, "use_gemini": True},
    )
    assert enriched.status_code == 200
    e_body = enriched.json()
    assert e_body["ai_enriched"] is True
    assert "Strong frontend alignment" in e_body["suitability_explanation"]


def test_recommendations_ranking():
    res = client.post(
        "/api/jobs/recommendations",
        json={"profile": SAMPLE_PROFILE, "limit": 5},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["total"] == 5
    recs = body["recommendations"]
    scores = [r["match"]["recommendation_score"] for r in recs]
    assert scores == sorted(scores, reverse=True)
    # Top pick for React/Bengaluru fresher should be Frontend/Web role
    assert any(k in recs[0]["job"]["title"].lower() for k in ("frontend", "web", "react"))


def test_saved_jobs_and_status_updates_with_and_without_db(monkeypatch):
    # 1. Unconfigured DB reports honestly
    monkeypatch.delenv("DATABASE_URL", raising=False)
    st = client.get("/api/jobs/storage/status")
    assert st.status_code == 200
    assert st.json()["database_configured"] is False

    lst = client.get("/api/jobs/saved/list?user_id=u_demo")
    assert lst.status_code == 200
    assert lst.json()["storage_configured"] is False

    # 2. Mocked PostgreSQL roundtrip for save, status update, list, delete
    monkeypatch.setenv("DATABASE_URL", "postgresql://postgres:secret@127.0.0.1:5432/careerpilot_ai")
    job_obj = JobCatalogService().get_job("j_1")
    saved_row = {
        "id": "sj_u_demo_j_1",
        "user_id": "u_demo",
        "job_id": "j_1",
        "job_payload": job_obj.model_dump(),
        "status": "saved",
        "notes": "Great fit",
        "saved_at": "2026-12-18T10:00:00Z",
        "updated_at": "2026-12-18T10:00:00Z",
    }

    class FakeCursor:
        def __init__(self):
            self.sql = ""
            self.rowcount = 1

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def execute(self, sql, params=None):
            self.sql = str(sql)
            if "UPDATE saved_jobs" in self.sql and params:
                saved_row["status"] = params[0]

        def fetchone(self):
            return saved_row

        def fetchall(self):
            return [saved_row]

    class FakeConn:
        def cursor(self, **kwargs):
            return FakeCursor()

        def commit(self):
            pass

        def rollback(self):
            pass

        def close(self):
            pass

    monkeypatch.setattr("app.services.job_store.psycopg.connect", lambda *a, **kw: FakeConn())

    save_res = client.post(
        "/api/jobs/saved",
        json={"user_id": "u_demo", "job": job_obj.model_dump(), "status": "saved", "notes": "Great fit"},
    )
    assert save_res.status_code == 200
    assert save_res.json()["persisted"] is True
    assert save_res.json()["saved_job"]["status"] == "saved"

    patch_res = client.patch(
        "/api/jobs/saved/j_1/status",
        json={"user_id": "u_demo", "status": "applied", "notes": "Submitted resume"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["saved_job"]["status"] == "applied"

    del_res = client.delete("/api/jobs/saved/j_1?user_id=u_demo")
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True
