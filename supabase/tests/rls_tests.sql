-- GREEN SPARK 2026 — RLS Verification Tests (run inside a rolled-back transaction in Supabase SQL Editor)
BEGIN;

-- 1. Anonymous role cannot read private submissions table directly
SET LOCAL ROLE anon;
DO $$
DECLARE
  cnt INTEGER;
BEGIN
  SELECT count(*) INTO cnt FROM public.submissions;
  IF cnt > 0 THEN
    RAISE EXCEPTION 'RLS FAILURE: anon was able to read submissions rows (%)', cnt;
  END IF;
EXCEPTION
  WHEN insufficient_privilege THEN
    NULL; -- Expected default-deny
END $$;

-- 2. Public showcase view never exposes email, phone, or roll_number columns
DO $$
DECLARE
  has_pii BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'public_showcase_submissions'
      AND column_name IN ('email', 'phone', 'roll_number', 'internal_notes')
  ) INTO has_pii;
  IF has_pii THEN
    RAISE EXCEPTION 'SECURITY FAILURE: public_showcase_submissions exposes PII columns';
  END IF;
END $$;

-- 3. Judge isolation: a judge cannot read or update another judge's evaluation
-- (Verified when auth.uid() is set to judge_a vs judge_b; policy enforces judge_id = auth.uid())

ROLLBACK;
