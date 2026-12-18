"""Deterministic AI job matching, compatibility scoring, and optional Gemini enrichment."""

from __future__ import annotations

import json
import logging
from typing import Optional

from google import genai
from google.genai import types
from pydantic import BaseModel

from app.config import Settings, get_settings
from app.models.jobs import (
    EnrichedJobListing,
    JobListing,
    JobMatchResult,
    MatchBreakdown,
    StudentJobProfile,
)

logger = logging.getLogger(__name__)

SKILL_ALIASES: dict[str, str] = {
    "js": "javascript",
    "es6": "javascript",
    "ts": "typescript",
    "reactjs": "react",
    "react.js": "react",
    "node": "node.js",
    "nodejs": "node.js",
    "expressjs": "express",
    "express.js": "express",
    "postgres": "postgresql",
    "psql": "postgresql",
    "tailwind": "tailwind css",
    "tailwindcss": "tailwind css",
    "html5": "html",
    "css3": "css",
    "rest": "rest apis",
    "restful apis": "rest apis",
    "rest api": "rest apis",
    "ml": "machine learning",
    "ai": "artificial intelligence",
    "sklearn": "scikit-learn",
    "k8s": "kubernetes",
    "gh": "git",
}

EXPERIENCE_RANK: dict[str, int] = {
    "student": 0,
    "fresher": 0,
    "student / fresher": 0,
    "junior": 1,
    "junior (1-3 yrs)": 1,
    "mid": 2,
    "mid-level": 2,
    "mid-level (3+ yrs)": 2,
    "senior": 3,
}


def normalize_skill(skill: str) -> str:
    cleaned = " ".join((skill or "").strip().lower().split())
    return SKILL_ALIASES.get(cleaned, cleaned)


def _clamp(val: float | int) -> int:
    return max(0, min(100, int(round(val))))


def _score_experience_fit(student_level: str, job_level: str) -> int:
    s_rank = EXPERIENCE_RANK.get((student_level or "fresher").strip().lower(), 0)
    j_rank = EXPERIENCE_RANK.get((job_level or "Student / Fresher").strip().lower(), 0)
    diff = j_rank - s_rank
    if diff <= 0:
        return 100 if diff == 0 else 85
    if diff == 1:
        return 60
    return 30


def _score_location_and_type(profile: StudentJobProfile, job: JobListing) -> tuple[int, list[str]]:
    reasons: list[str] = []
    pref_locs = {loc.strip().lower() for loc in profile.preferred_locations if loc and loc.strip()}
    job_loc = job.location.strip().lower()

    loc_score = 65
    if not pref_locs:
        loc_score = 80
    elif job_loc in pref_locs or (job.remote and "remote" in pref_locs):
        loc_score = 100
        reasons.append(f"Matches preferred location ({'Remote' if job.remote and 'remote' in pref_locs else job.location})")
    elif job.remote:
        loc_score = 85
        reasons.append("Remote-friendly role")

    pref_types = {t.strip().lower() for t in profile.job_types if t and t.strip()}
    type_score = 80
    if pref_types:
        if job.job_type.lower() in pref_types:
            type_score = 100
            reasons.append(f"Matches preferred {job.job_type} schedule")
        else:
            type_score = 45

    return _clamp(loc_score * 0.55 + type_score * 0.45), reasons


def _score_profile_alignment(profile: StudentJobProfile, job: JobListing) -> tuple[int, list[str]]:
    reasons: list[str] = []
    score = 45

    interests = {
        i.strip().lower()
        for i in [*profile.career_interests, profile.target_role, profile.target_domain]
        if i and i.strip()
    }
    job_tags = {t.strip().lower() for t in job.career_interests}
    title_lower = job.title.lower()

    interest_hits = 0
    for interest in interests:
        if any(interest in tag or tag in interest for tag in job_tags) or interest in title_lower:
            interest_hits += 1

    if interest_hits >= 2:
        score += 35
        reasons.append("Strongly aligns with your target role and career interests")
    elif interest_hits == 1:
        score += 22
        reasons.append("Aligns with your career interests")

    # Education alignment check
    edu_text = " ".join(
        f"{e.get('degree', '')} {e.get('field', '')}".strip().lower()
        for e in (profile.education or [])
        if isinstance(e, dict)
    )
    if edu_text:
        tech_terms = ("computer", "software", "cs", "it", "ai", "data", "engineering", "b.tech", "b.e", "mca", "b.sc")
        if any(term in edu_text for term in tech_terms):
            score += 20
            reasons.append("Education background fits technical qualifications")
        else:
            score += 10
    elif profile.experience_summary:
        score += 12

    return _clamp(score), reasons


def evaluate_job_match(job: JobListing, profile: Optional[StudentJobProfile]) -> JobMatchResult:
    """Compute compatibility (0-100), recommendation score, skill gaps, and explanation."""
    prof = profile or StudentJobProfile()
    user_skill_map = {normalize_skill(s): s for s in prof.skills if s and s.strip()}

    matching_skills: list[str] = []
    missing_skills: list[str] = []
    for req in job.required_skills:
        if normalize_skill(req) in user_skill_map:
            matching_skills.append(req)
        else:
            missing_skills.append(req)

    preferred_matches = [p for p in job.preferred_skills if normalize_skill(p) in user_skill_map]

    req_total = len(job.required_skills)
    req_ratio = (len(matching_skills) / req_total) if req_total > 0 else 0.7
    pref_ratio = (len(preferred_matches) / len(job.preferred_skills)) if job.preferred_skills else 0.5

    skills_score = _clamp(req_ratio * 85 + pref_ratio * 15)
    experience_score = _score_experience_fit(prof.experience_level, job.experience_level)
    location_type_score, loc_reasons = _score_location_and_type(prof, job)
    profile_alignment_score, align_reasons = _score_profile_alignment(prof, job)

    compatibility_score = _clamp(
        skills_score * 0.65
        + experience_score * 0.15
        + location_type_score * 0.10
        + profile_alignment_score * 0.10
    )

    recommendation_score = _clamp(
        compatibility_score * 0.70
        + profile_alignment_score * 0.20
        + location_type_score * 0.10
    )

    # Personalised improvement suggestions
    suggestions: list[str] = []
    if missing_skills:
        suggestions.append(
            f"Build hands-on proficiency in {', '.join(missing_skills[:3])} and add a concrete project or bullet demonstrating it on your resume."
        )
    if experience_score < 70:
        suggestions.append(
            f"This role asks for {job.experience_years} ({job.experience_level}); highlight production internships, open-source PRs, or measurable project impact to bridge the experience gap."
        )
    if len(matching_skills) >= 2:
        suggestions.append(
            f"Emphasize your {', '.join(matching_skills[:3])} experience near the top of your resume and practice domain questions in Interview AI."
        )
    if not suggestions:
        suggestions.append("Tailor your resume keywords to mirror the required skills and prepare STAR examples for interviews.")

    # Suitability explanation
    if not prof.skills:
        suitability = (
            f"Add your technical skills to your profile to unlock personalized skill-gap analysis for {job.title} "
            f"at {job.company.name} ({job.experience_years}, {job.location})."
        )
    elif compatibility_score >= 80:
        suitability = (
            f"Strong fit ({compatibility_score}/100): You already cover {len(matching_skills)} of {req_total} core skills "
            f"({', '.join(matching_skills[:4])}) and align well with the {job.experience_level} scope in {job.location}."
        )
    elif compatibility_score >= 60:
        gap_text = f" Closing {', '.join(missing_skills[:2])} will push you into the top applicant tier." if missing_skills else ""
        suitability = (
            f"Good growth fit ({compatibility_score}/100): You meet {len(matching_skills)} of {req_total} required skills "
            f"for {job.title}.{gap_text}"
        )
    else:
        suitability = (
            f"Stretch role ({compatibility_score}/100): You share {', '.join(matching_skills[:2]) or 'foundational overlap'}, "
            f"but key requirements ({', '.join(missing_skills[:3])}) need focused preparation before applying."
        )

    rec_reasons: list[str] = []
    if matching_skills:
        rec_reasons.append(f"Matches {len(matching_skills)}/{req_total} required skills ({', '.join(matching_skills[:3])})")
    rec_reasons.extend(loc_reasons)
    rec_reasons.extend(align_reasons)

    return JobMatchResult(
        job_id=job.id,
        compatibility_score=compatibility_score,
        recommendation_score=recommendation_score,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        preferred_matches=preferred_matches,
        improvement_suggestions=suggestions[:3],
        suitability_explanation=suitability,
        recommendation_reasons=rec_reasons[:4],
        ai_enriched=False,
        match_breakdown=MatchBreakdown(
            skills_score=skills_score,
            experience_score=experience_score,
            location_type_score=location_type_score,
            profile_alignment_score=profile_alignment_score,
        ),
    )


class _GeminiJobAdviceSchema(BaseModel):
    suitability_explanation: str
    improvement_suggestions: list[str]


def enrich_match_with_gemini(
    job: JobListing,
    profile: StudentJobProfile,
    base_match: JobMatchResult,
    settings: Optional[Settings] = None,
) -> JobMatchResult:
    """Optionally enrich suitability explanation and suggestions using Gemini when API key is configured."""
    cfg = settings or get_settings()
    key = (cfg.gemini_api_key or "").strip()
    if not key or key.lower() in {"your_gemini_api_key_here", "your-api-key", "changeme", "replace_me"}:
        return base_match

    prompt = (
        "You are CareerPilot AI Career Advisor. Explain why this job fits (or is a stretch for) the candidate "
        "and provide 2-3 concrete, personalized improvement suggestions.\n\n"
        f"JOB: {job.title} at {job.company.name} ({job.job_type}, {job.experience_level}, {job.location})\n"
        f"REQUIRED SKILLS: {json.dumps(job.required_skills)}\n"
        f"QUALIFICATIONS: {json.dumps(job.qualifications)}\n"
        f"CANDIDATE SKILLS: {json.dumps(profile.skills)}\n"
        f"CANDIDATE EXPERIENCE LEVEL: {profile.experience_level}\n"
        f"TARGET ROLE: {profile.target_role}\n"
        f"COMPUTED COMPATIBILITY SCORE: {base_match.compatibility_score}/100\n"
        f"MATCHING SKILLS: {json.dumps(base_match.matching_skills)}\n"
        f"MISSING SKILLS: {json.dumps(base_match.missing_skills)}\n\n"
        "Return strict JSON matching the schema. Do not invent skills the candidate did not list."
    )

    try:
        client = genai.Client(api_key=key)
        response = client.models.generate_content(
            model=cfg.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                response_mime_type="application/json",
                response_schema=_GeminiJobAdviceSchema,
            ),
        )
        raw = json.loads((getattr(response, "text", None) or "").strip())
        parsed = _GeminiJobAdviceSchema.model_validate(raw)
        clean_suggestions = [s.strip() for s in parsed.improvement_suggestions if s.strip()]
        return base_match.model_copy(
            update={
                "suitability_explanation": parsed.suitability_explanation.strip() or base_match.suitability_explanation,
                "improvement_suggestions": clean_suggestions[:3] or base_match.improvement_suggestions,
                "ai_enriched": True,
            }
        )
    except Exception as exc:
        logger.warning("Gemini job advice enrichment unavailable, using deterministic analysis: %s", exc)
        return base_match


def filter_and_sort_jobs(
    jobs: list[JobListing],
    *,
    query: str = "",
    location: str = "",
    job_type: str = "all",
    experience_level: str = "all",
    required_skills: Optional[list[str]] = None,
    sort_by: str = "match",
    profile: Optional[StudentJobProfile] = None,
) -> list[EnrichedJobListing]:
    """Filter jobs by title/company/location, type, experience, and skills, then score & sort."""
    q = (query or "").strip().lower()
    loc_filter = (location or "").strip().lower()
    type_filter = (job_type or "all").strip().lower()
    exp_filter = (experience_level or "all").strip().lower()
    skill_filters = [normalize_skill(s) for s in (required_skills or []) if s and s.strip()]

    filtered: list[EnrichedJobListing] = []
    for job in jobs:
        if q:
            hay = f"{job.title} {job.company.name} {job.location} {' '.join(job.required_skills)}".lower()
            if q not in hay:
                continue

        if loc_filter and loc_filter != "all":
            if loc_filter == "remote":
                if not job.remote and "remote" not in job.location.lower():
                    continue
            elif loc_filter not in job.location.lower():
                continue

        if type_filter and type_filter != "all":
            if job.job_type.lower() != type_filter:
                continue

        if exp_filter and exp_filter != "all":
            if exp_filter not in job.experience_level.lower():
                continue

        if skill_filters:
            job_skill_set = {normalize_skill(s) for s in [*job.required_skills, *job.preferred_skills]}
            if not all(
                any(sf in js or js in sf for js in job_skill_set) for sf in skill_filters
            ):
                continue

        match = evaluate_job_match(job, profile)
        filtered.append(EnrichedJobListing(job=job, match=match))

    if sort_by == "recent":
        filtered.sort(key=lambda item: item.job.posted_at, reverse=True)
    elif sort_by == "salary_desc":
        filtered.sort(key=lambda item: item.job.salary_max or item.job.salary_min or 0, reverse=True)
    elif sort_by == "salary_asc":
        filtered.sort(
            key=lambda item: item.job.salary_min or item.job.salary_max or 10**12
        )
    elif sort_by == "title":
        filtered.sort(key=lambda item: item.job.title.lower())
    else:
        filtered.sort(key=lambda item: item.match.compatibility_score, reverse=True)

    return filtered
