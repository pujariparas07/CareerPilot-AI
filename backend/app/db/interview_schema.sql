-- CareerPilot AI — PostgreSQL Schema for Interview Sessions, Answers, and Evaluations
-- Compatible with PostgreSQL 15+ (with or without pgvector).

CREATE TABLE IF NOT EXISTS interview_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'anonymous',
    title TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('technical', 'hr', 'mixed')),
    domain TEXT NOT NULL,
    starting_difficulty TEXT NOT NULL CHECK (starting_difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    final_difficulty TEXT NOT NULL CHECK (final_difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    question_limit INTEGER NOT NULL DEFAULT 5,
    questions_completed INTEGER NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    overall_score INTEGER NOT NULL DEFAULT 0,
    accuracy_score INTEGER NOT NULL DEFAULT 0,
    concept_understanding_score INTEGER NOT NULL DEFAULT 0,
    completeness_score INTEGER NOT NULL DEFAULT 0,
    communication_score INTEGER NOT NULL DEFAULT 0,
    readiness_level TEXT NOT NULL DEFAULT 'Developing',
    difficulty_progression JSONB NOT NULL DEFAULT '[]'::jsonb,
    final_report JSONB,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_isess_user_created
    ON interview_sessions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_isess_domain
    ON interview_sessions (domain);

CREATE TABLE IF NOT EXISTS interview_answers (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
    turn_number INTEGER NOT NULL,
    question_id TEXT NOT NULL,
    domain TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT '',
    difficulty TEXT NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
    interview_type TEXT NOT NULL DEFAULT 'technical',
    is_follow_up BOOLEAN NOT NULL DEFAULT FALSE,
    question_text TEXT NOT NULL,
    student_answer TEXT NOT NULL DEFAULT '',
    time_spent_seconds INTEGER NOT NULL DEFAULT 0,
    skipped BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, turn_number)
);

CREATE INDEX IF NOT EXISTS idx_ians_session_turn
    ON interview_answers (session_id, turn_number);

CREATE TABLE IF NOT EXISTS interview_evaluations (
    id TEXT PRIMARY KEY,
    answer_id TEXT NOT NULL UNIQUE REFERENCES interview_answers(id) ON DELETE CASCADE,
    session_id TEXT NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
    accuracy_score INTEGER NOT NULL,
    concept_understanding_score INTEGER NOT NULL,
    completeness_score INTEGER NOT NULL,
    communication_score INTEGER NOT NULL,
    overall_score INTEGER NOT NULL,
    correct_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
    incorrect_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_concepts JSONB NOT NULL DEFAULT '[]'::jsonb,
    strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
    weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
    learning_recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
    constructive_explanation TEXT NOT NULL DEFAULT '',
    improved_answer TEXT NOT NULL DEFAULT '',
    follow_up_question TEXT NOT NULL DEFAULT '',
    difficulty_recommendation JSONB NOT NULL DEFAULT '{}'::jsonb,
    context_status TEXT NOT NULL DEFAULT 'dataset_rubric',
    context_note TEXT NOT NULL DEFAULT '',
    retrieved_question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ieval_session
    ON interview_evaluations (session_id);
