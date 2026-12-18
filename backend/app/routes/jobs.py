"""FastAPI routes for the CareerPilot AI Job Finder module."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.config import Settings, get_settings
from app.models.jobs import (
    JobMatchRequest,
    JobMatchResult,
    JobRecommendationRequest,
    JobRecommendationResponse,
    JobSearchRequest,
    JobSearchResponse,
    JobStorageStatusResponse,
    SaveJobRequest,
    UpdateSavedJobStatusRequest,
)
from app.services.job_catalog import JobCatalogService
from app.services.job_matcher import (
    enrich_match_with_gemini,
    evaluate_job_match,
    filter_and_sort_jobs,
)
from app.services.job_store import JobStorageError, PostgresJobStore

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


def get_catalog(settings: Settings = Depends(get_settings)) -> JobCatalogService:
    return JobCatalogService(settings=settings)


def get_job_store(settings: Settings = Depends(get_settings)) -> PostgresJobStore:
    return PostgresJobStore(settings=settings)


@router.get("/storage/status", response_model=JobStorageStatusResponse)
def job_storage_status(
    catalog: JobCatalogService = Depends(get_catalog),
    store: PostgresJobStore = Depends(get_job_store),
) -> JobStorageStatusResponse:
    return store.get_status(live_jobs_configured=catalog.has_live_integration())


@router.post("/search", response_model=JobSearchResponse)
def search_jobs(
    payload: JobSearchRequest,
    catalog: JobCatalogService = Depends(get_catalog),
) -> JobSearchResponse:
    jobs = catalog.list_jobs()
    results = filter_and_sort_jobs(
        jobs,
        query=payload.query,
        location=payload.location,
        job_type=payload.job_type,
        experience_level=payload.experience_level,
        required_skills=payload.skills,
        sort_by=payload.sort_by,
        profile=payload.profile,
    )
    return JobSearchResponse(
        total=len(results),
        live_data_configured=catalog.has_live_integration(),
        data_mode_notice=catalog.get_data_mode_notice(),
        results=results,
    )


@router.get("/meta")
def get_jobs_metadata(catalog: JobCatalogService = Depends(get_catalog)) -> dict:
    jobs = catalog.list_jobs()
    locations = sorted({j.location for j in jobs})
    skills = sorted({s for j in jobs for s in j.required_skills})
    return {
        "live_data_configured": catalog.has_live_integration(),
        "data_mode_notice": catalog.get_data_mode_notice(),
        "total_listings": len(jobs),
        "job_types": ["Internship", "Full-time", "Part-time"],
        "experience_levels": ["Student / Fresher", "Junior (1-3 yrs)", "Mid-level (3+ yrs)"],
        "locations": locations,
        "skills": skills,
    }


@router.get("/{job_id}")
def get_job_details(
    job_id: str,
    catalog: JobCatalogService = Depends(get_catalog),
) -> dict:
    job = catalog.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found.")
    return {
        "live_data_configured": catalog.has_live_integration(),
        "job": job,
    }


@router.post("/match", response_model=JobMatchResult)
def match_student_to_job(
    payload: JobMatchRequest,
    catalog: JobCatalogService = Depends(get_catalog),
    settings: Settings = Depends(get_settings),
) -> JobMatchResult:
    job = catalog.get_job(payload.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job listing not found.")
    base_match = evaluate_job_match(job, payload.profile)
    if payload.use_gemini:
        return enrich_match_with_gemini(job, payload.profile, base_match, settings=settings)
    return base_match


@router.post("/recommendations", response_model=JobRecommendationResponse)
def recommend_jobs(
    payload: JobRecommendationRequest,
    catalog: JobCatalogService = Depends(get_catalog),
) -> JobRecommendationResponse:
    jobs = catalog.list_jobs()
    enriched = filter_and_sort_jobs(jobs, sort_by="match", profile=payload.profile)
    enriched.sort(key=lambda item: item.match.recommendation_score, reverse=True)
    limited = enriched[: payload.limit]
    return JobRecommendationResponse(
        total=len(limited),
        live_data_configured=catalog.has_live_integration(),
        data_mode_notice=catalog.get_data_mode_notice(),
        recommendations=limited,
    )


@router.get("/saved/list")
def list_saved_jobs(
    user_id: str = Query(default="anonymous"),
    store: PostgresJobStore = Depends(get_job_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "saved_jobs": []}
    try:
        items = store.list_saved(user_id=user_id)
        return {"storage_configured": True, "saved_jobs": items}
    except JobStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/saved")
def save_job_item(
    payload: SaveJobRequest,
    store: PostgresJobStore = Depends(get_job_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "persisted": False, "saved_job": None}
    try:
        record = store.save_job(payload)
        return {"storage_configured": True, "persisted": True, "saved_job": record}
    except JobStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.patch("/saved/{job_id}/status")
def update_saved_job_status(
    job_id: str,
    payload: UpdateSavedJobStatusRequest,
    store: PostgresJobStore = Depends(get_job_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "persisted": False, "saved_job": None}
    try:
        updated = store.update_status(job_id, payload)
        if not updated:
            raise HTTPException(status_code=404, detail="Saved job not found.")
        return {"storage_configured": True, "persisted": True, "saved_job": updated}
    except JobStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.delete("/saved/{job_id}")
def delete_saved_job(
    job_id: str,
    user_id: str = Query(default="anonymous"),
    store: PostgresJobStore = Depends(get_job_store),
) -> dict:
    if not store.is_configured():
        return {"storage_configured": False, "deleted": False}
    try:
        deleted = store.remove_saved(job_id, user_id=user_id)
        return {"storage_configured": True, "deleted": deleted}
    except JobStorageError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
