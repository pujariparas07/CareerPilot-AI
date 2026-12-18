"""Pydantic schemas for the CareerPilot AI Job Finder module."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field

JobType = Literal["Internship", "Full-time", "Part-time"]
ExperienceLevel = Literal["Student / Fresher", "Junior (1-3 yrs)", "Mid-level (3+ yrs)"]
SortOption = Literal["match", "recent", "salary_desc", "salary_asc", "title"]
ApplicationStatus = Literal["saved", "draft", "applied", "interview", "offer", "rejected"]


class CompanySummary(BaseModel):
    name: str
    color: str = "#2563eb"
    industry: str = "Technology"
    size: str = "500+"


class JobListing(BaseModel):
    id: str
    title: str
    company: CompanySummary
    location: str
    remote: bool = False
    job_type: JobType
    experience_level: ExperienceLevel
    experience_years: str
    qualifications: list[str] = Field(default_factory=list)
    required_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    career_interests: list[str] = Field(default_factory=list)
    description: str
    salary_min: Optional[int] = None
    salary_max: Optional[int] = None
    salary_currency: str = "INR"
    salary_period: Optional[str] = None
    application_url: Optional[str] = None
    is_live_verified: bool = False
    listing_source_type: Literal["mock", "live"] = "mock"
    source_label: str = "Sample Catalog (Mock)"
    posted_at: str


class StudentJobProfile(BaseModel):
    user_id: str = "anonymous"
    full_name: str = ""
    skills: list[str] = Field(default_factory=list)
    education: list[dict] = Field(default_factory=list)
    experience_level: str = "fresher"
    experience_summary: str = ""
    preferred_locations: list[str] = Field(default_factory=list)
    job_types: list[str] = Field(default_factory=list)
    target_role: str = ""
    target_domain: str = ""
    career_interests: list[str] = Field(default_factory=list)


class MatchBreakdown(BaseModel):
    skills_score: int = Field(..., ge=0, le=100)
    experience_score: int = Field(..., ge=0, le=100)
    location_type_score: int = Field(..., ge=0, le=100)
    profile_alignment_score: int = Field(..., ge=0, le=100)


class JobMatchResult(BaseModel):
    job_id: str
    compatibility_score: int = Field(..., ge=0, le=100)
    recommendation_score: int = Field(..., ge=0, le=100)
    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    preferred_matches: list[str] = Field(default_factory=list)
    improvement_suggestions: list[str] = Field(default_factory=list)
    suitability_explanation: str
    recommendation_reasons: list[str] = Field(default_factory=list)
    ai_enriched: bool = False
    match_breakdown: MatchBreakdown


class EnrichedJobListing(BaseModel):
    job: JobListing
    match: JobMatchResult


class JobSearchRequest(BaseModel):
    query: str = ""
    location: str = ""
    job_type: str = "all"
    experience_level: str = "all"
    skills: list[str] = Field(default_factory=list)
    sort_by: SortOption = "match"
    profile: Optional[StudentJobProfile] = None


class JobSearchResponse(BaseModel):
    total: int
    live_data_configured: bool
    data_mode_notice: str
    results: list[EnrichedJobListing]


class JobMatchRequest(BaseModel):
    job_id: str
    profile: StudentJobProfile
    use_gemini: bool = False


class JobRecommendationRequest(BaseModel):
    profile: StudentJobProfile
    limit: int = Field(default=6, ge=1, le=20)


class JobRecommendationResponse(BaseModel):
    total: int
    live_data_configured: bool
    data_mode_notice: str
    recommendations: list[EnrichedJobListing]


class SaveJobRequest(BaseModel):
    user_id: str = "anonymous"
    job: JobListing
    status: ApplicationStatus = "saved"
    notes: str = ""


class UpdateSavedJobStatusRequest(BaseModel):
    user_id: str = "anonymous"
    status: ApplicationStatus
    notes: Optional[str] = None


class SavedJobRecord(BaseModel):
    id: str
    user_id: str
    job_id: str
    job: JobListing
    status: ApplicationStatus
    notes: str = ""
    saved_at: str
    updated_at: str


class JobStorageStatusResponse(BaseModel):
    database_configured: bool
    database_connected: bool
    tables_ready: bool
    saved_count: int
    live_jobs_configured: bool
    message: str
