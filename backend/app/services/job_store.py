"""PostgreSQL storage repository for saved jobs and application status tracking."""

from __future__ import annotations

import json
from typing import Optional

import psycopg
from psycopg.rows import dict_row

from app.config import Settings, get_settings
from app.models.jobs import (
    JobListing,
    JobStorageStatusResponse,
    SaveJobRequest,
    SavedJobRecord,
    UpdateSavedJobStatusRequest,
)


class JobStorageError(Exception):
    """Raised on PostgreSQL persistence failures for saved jobs."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class PostgresJobStore:
    """Stores saved jobs and application status in PostgreSQL only when DATABASE_URL is configured."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def is_configured(self) -> bool:
        url = (self.settings.database_url or "").strip()
        return bool(url) and "your_password" not in url.lower()

    def _connect(self) -> psycopg.Connection:
        if not self.is_configured():
            raise JobStorageError("DATABASE_URL is not configured.", status_code=503)
        try:
            return psycopg.connect(self.settings.database_url.strip(), autocommit=False, connect_timeout=5)
        except Exception as exc:
            raise JobStorageError(f"Could not connect to PostgreSQL: {exc}", status_code=503) from exc

    def init_schema(self) -> None:
        schema_sql = self.settings.jobs_schema_sql_path.read_text(encoding="utf-8")
        conn = self._connect()
        try:
            with conn.cursor() as cur:
                cur.execute(schema_sql)
            conn.commit()
        except Exception as exc:
            conn.rollback()
            raise JobStorageError(f"Failed to initialize saved_jobs schema: {exc}") from exc
        finally:
            conn.close()

    def get_status(self, live_jobs_configured: bool = False) -> JobStorageStatusResponse:
        if not self.is_configured():
            return JobStorageStatusResponse(
                database_configured=False,
                database_connected=False,
                tables_ready=False,
                saved_count=0,
                live_jobs_configured=live_jobs_configured,
                message="DATABASE_URL is not configured; saved jobs persist in browser local storage.",
            )
        try:
            conn = psycopg.connect(self.settings.database_url.strip(), autocommit=True, connect_timeout=5)
        except Exception as exc:
            return JobStorageStatusResponse(
                database_configured=True,
                database_connected=False,
                tables_ready=False,
                saved_count=0,
                live_jobs_configured=live_jobs_configured,
                message=f"PostgreSQL connection failed: {exc}",
            )

        try:
            with conn.cursor() as cur:
                cur.execute("SELECT to_regclass('public.saved_jobs') IS NOT NULL;")
                tables_ready = bool(cur.fetchone()[0])
                count = 0
                if tables_ready:
                    cur.execute("SELECT COUNT(*) FROM saved_jobs;")
                    count = int(cur.fetchone()[0])
            return JobStorageStatusResponse(
                database_configured=True,
                database_connected=True,
                tables_ready=tables_ready,
                saved_count=count,
                live_jobs_configured=live_jobs_configured,
                message=(
                    f"PostgreSQL saved_jobs ready ({count} saved jobs)."
                    if tables_ready
                    else "Connected to PostgreSQL; saved_jobs table will initialize on first save."
                ),
            )
        finally:
            conn.close()

    def list_saved(self, user_id: str = "anonymous") -> list[SavedJobRecord]:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    SELECT id, user_id, job_id, job_payload, status, notes, saved_at, updated_at
                    FROM saved_jobs
                    WHERE user_id = %s
                    ORDER BY updated_at DESC;
                    """,
                    (user_id,),
                )
                rows = cur.fetchall()
            return [self._serialize_row(r) for r in rows]
        finally:
            conn.close()

    def save_job(self, req: SaveJobRequest) -> SavedJobRecord:
        self.init_schema()
        rec_id = f"sj_{req.user_id}_{req.job.id}"
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                cur.execute(
                    """
                    INSERT INTO saved_jobs (id, user_id, job_id, job_payload, status, notes)
                    VALUES (%s, %s, %s, %s::jsonb, %s, %s)
                    ON CONFLICT (user_id, job_id) DO UPDATE SET
                        job_payload = EXCLUDED.job_payload,
                        status = EXCLUDED.status,
                        notes = EXCLUDED.notes,
                        updated_at = NOW()
                    RETURNING id, user_id, job_id, job_payload, status, notes, saved_at, updated_at;
                    """,
                    (
                        rec_id,
                        req.user_id,
                        req.job.id,
                        req.job.model_dump_json(),
                        req.status,
                        req.notes,
                    ),
                )
                row = cur.fetchone()
            conn.commit()
            return self._serialize_row(row)
        except Exception as exc:
            conn.rollback()
            raise JobStorageError(f"Failed to save job: {exc}") from exc
        finally:
            conn.close()

    def update_status(self, job_id: str, req: UpdateSavedJobStatusRequest) -> Optional[SavedJobRecord]:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor(row_factory=dict_row) as cur:
                if req.notes is not None:
                    cur.execute(
                        """
                        UPDATE saved_jobs
                        SET status = %s, notes = %s, updated_at = NOW()
                        WHERE user_id = %s AND job_id = %s
                        RETURNING id, user_id, job_id, job_payload, status, notes, saved_at, updated_at;
                        """,
                        (req.status, req.notes, req.user_id, job_id),
                    )
                else:
                    cur.execute(
                        """
                        UPDATE saved_jobs
                        SET status = %s, updated_at = NOW()
                        WHERE user_id = %s AND job_id = %s
                        RETURNING id, user_id, job_id, job_payload, status, notes, saved_at, updated_at;
                        """,
                        (req.status, req.user_id, job_id),
                    )
                row = cur.fetchone()
            conn.commit()
            return self._serialize_row(row) if row else None
        except Exception as exc:
            conn.rollback()
            raise JobStorageError(f"Failed to update saved job status: {exc}") from exc
        finally:
            conn.close()

    def remove_saved(self, job_id: str, user_id: str = "anonymous") -> bool:
        self.init_schema()
        conn = self._connect()
        try:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM saved_jobs WHERE user_id = %s AND job_id = %s;",
                    (user_id, job_id),
                )
                deleted = cur.rowcount > 0
            conn.commit()
            return deleted
        except Exception as exc:
            conn.rollback()
            raise JobStorageError(f"Failed to remove saved job: {exc}") from exc
        finally:
            conn.close()

    @staticmethod
    def _serialize_row(row: dict) -> SavedJobRecord:
        payload = row["job_payload"]
        if isinstance(payload, str):
            payload = json.loads(payload)
        saved_at = row["saved_at"]
        updated_at = row["updated_at"]
        return SavedJobRecord(
            id=row["id"],
            user_id=row["user_id"],
            job_id=row["job_id"],
            job=JobListing.model_validate(payload),
            status=row["status"],
            notes=row.get("notes") or "",
            saved_at=saved_at.isoformat() if hasattr(saved_at, "isoformat") else str(saved_at),
            updated_at=updated_at.isoformat() if hasattr(updated_at, "isoformat") else str(updated_at),
        )
