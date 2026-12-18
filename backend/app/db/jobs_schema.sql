-- CareerPilot AI — Optional PostgreSQL Schema for Saved Jobs & Application Status Tracking
-- Only executed when DATABASE_URL is configured.

CREATE TABLE IF NOT EXISTS saved_jobs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'anonymous',
    job_id TEXT NOT NULL,
    job_payload JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'draft', 'applied', 'interview', 'offer', 'rejected')),
    notes TEXT NOT NULL DEFAULT '',
    saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_user_updated
    ON saved_jobs (user_id, updated_at DESC);
