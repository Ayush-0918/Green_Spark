-- GREEN SPARK 2026 — Core PostgreSQL Schema
-- Ordered, idempotent where possible.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Enums
DO $$ BEGIN
  CREATE TYPE submission_status AS ENUM ('pending', 'approved', 'rejected', 'shortlisted', 'winner');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE file_kind AS ENUM ('image', 'pdf', 'ppt');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE upload_status AS ENUM ('pending', 'complete');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'judge');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE result_rank AS ENUM ('winner', 'first_runner_up', 'second_runner_up');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Helper: count whitespace-separated words in SQL for DB-level enforcement
CREATE OR REPLACE FUNCTION count_words(input_text TEXT)
RETURNS INTEGER
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(array_length(regexp_split_to_array(btrim(input_text), '\s+'), 1), 0);
$$;

-- 1. Submissions
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_code TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  participant_name TEXT NOT NULL CHECK (char_length(btrim(participant_name)) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 180),
  phone TEXT NOT NULL DEFAULT '',
  institution TEXT NOT NULL CHECK (char_length(btrim(institution)) BETWEEN 2 AND 180),
  department TEXT NOT NULL CHECK (char_length(btrim(department)) BETWEEN 2 AND 120),
  course TEXT NOT NULL CHECK (char_length(btrim(course)) BETWEEN 2 AND 120),
  academic_year TEXT NOT NULL CHECK (char_length(btrim(academic_year)) BETWEEN 1 AND 40),
  roll_number TEXT NOT NULL DEFAULT '',
  idea_title TEXT NOT NULL CHECK (char_length(btrim(idea_title)) BETWEEN 4 AND 140),
  category TEXT NOT NULL CHECK (category IN (
    'Air Pollution',
    'Water Pollution',
    'Soil Pollution',
    'Noise Pollution',
    'Green Electronics and E-Waste',
    'Renewable Energy',
    'Waste Management',
    'Sustainable Agriculture',
    'Climate and Environmental Innovation',
    'Other Environmental Solutions'
  )),
  description TEXT NOT NULL CHECK (count_words(description) <= 100 AND char_length(btrim(description)) >= 10),
  problem_statement TEXT NOT NULL CHECK (char_length(btrim(problem_statement)) BETWEEN 20 AND 2000),
  proposed_solution TEXT NOT NULL CHECK (char_length(btrim(proposed_solution)) BETWEEN 20 AND 2000),
  environmental_impact TEXT NOT NULL CHECK (char_length(btrim(environmental_impact)) BETWEEN 20 AND 2000),
  prototype_status TEXT NOT NULL CHECK (prototype_status IN (
    'Concept / Ideation',
    'Wireframe / Design',
    'Working Prototype',
    'Pilot / Field Tested'
  )),
  project_url TEXT CHECK (project_url IS NULL OR project_url = '' OR project_url ~ '^https://'),
  originality_declaration BOOLEAN NOT NULL CHECK (originality_declaration = true),
  institutional_evaluation_consent BOOLEAN NOT NULL CHECK (institutional_evaluation_consent = true),
  public_showcase_consent BOOLEAN NOT NULL DEFAULT false,
  status submission_status NOT NULL DEFAULT 'pending',
  featured BOOLEAN NOT NULL DEFAULT false,
  internal_notes TEXT NOT NULL DEFAULT '',
  upload_completed BOOLEAN NOT NULL DEFAULT false,
  duplicate_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_submissions_duplicate_hash
  ON public.submissions (duplicate_hash)
  WHERE upload_completed = true;

CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.submissions (status);
CREATE INDEX IF NOT EXISTS idx_submissions_category ON public.submissions (category);
CREATE INDEX IF NOT EXISTS idx_submissions_featured ON public.submissions (featured);
CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON public.submissions (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_submissions_email_lower ON public.submissions (lower(email));
CREATE INDEX IF NOT EXISTS idx_submissions_fts
  ON public.submissions USING GIN (to_tsvector('english', idea_title || ' ' || description));

DROP TRIGGER IF EXISTS trg_submissions_updated_at ON public.submissions;
CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 2. Submission Files
CREATE TABLE IF NOT EXISTS public.submission_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  original_filename TEXT NOT NULL,
  storage_path TEXT NOT NULL UNIQUE,
  file_type file_kind NOT NULL,
  mime_type TEXT NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size > 0),
  is_public BOOLEAN NOT NULL DEFAULT false,
  upload_status upload_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submission_files_submission_id
  ON public.submission_files (submission_id);

-- 3. Staff Profiles (Admin & Judge)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 4. Judge Evaluations
CREATE TABLE IF NOT EXISTS public.evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  judge_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  practicality_score INTEGER NOT NULL CHECK (practicality_score BETWEEN 0 AND 30),
  environmental_impact_score INTEGER NOT NULL CHECK (environmental_impact_score BETWEEN 0 AND 30),
  creativity_score INTEGER NOT NULL CHECK (creativity_score BETWEEN 0 AND 25),
  presentation_score INTEGER NOT NULL CHECK (presentation_score BETWEEN 0 AND 15),
  total_score INTEGER GENERATED ALWAYS AS (
    practicality_score + environmental_impact_score + creativity_score + presentation_score
  ) STORED,
  remarks TEXT NOT NULL DEFAULT '',
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (submission_id, judge_id)
);

CREATE INDEX IF NOT EXISTS idx_evaluations_submission_id ON public.evaluations (submission_id);
CREATE INDEX IF NOT EXISTS idx_evaluations_judge_id ON public.evaluations (judge_id);

-- 5. Single-row Event Settings
CREATE TABLE IF NOT EXISTS public.event_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id = true),
  event_name TEXT NOT NULL DEFAULT 'GREEN SPARK 2026',
  submission_open BOOLEAN NOT NULL DEFAULT true,
  submission_deadline TIMESTAMPTZ NOT NULL DEFAULT '2026-12-04T00:00:00+05:30',
  results_published BOOLEAN NOT NULL DEFAULT false,
  public_showcase_enabled BOOLEAN NOT NULL DEFAULT true,
  evaluations_locked BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_event_settings_updated_at ON public.event_settings;
CREATE TRIGGER trg_event_settings_updated_at
  BEFORE UPDATE ON public.event_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- 6. Official Results
CREATE TABLE IF NOT EXISTS public.results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rank result_rank NOT NULL UNIQUE,
  submission_id UUID NOT NULL UNIQUE REFERENCES public.submissions(id) ON DELETE RESTRICT,
  confirmed_by UUID NOT NULL REFERENCES public.profiles(id),
  confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Audit Log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log (created_at DESC);

-- 8. Postgres Rate Limit Fallback Table
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL
);
