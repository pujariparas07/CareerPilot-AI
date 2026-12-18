"""FastAPI application entrypoint for CareerPilot AI."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes import interview_router, jobs_router, rag_router


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Gemini-powered Technical and HR Interview Coach backend for CareerPilot AI.",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(interview_router)
    app.include_router(jobs_router)
    app.include_router(rag_router)
    return app


app = create_app()
