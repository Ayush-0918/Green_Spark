-- GREEN SPARK 2026 — Row Level Security & Public-Safe Views

-- Enable RLS on every table (default deny)
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- SECURITY DEFINER role helpers with fixed search_path
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_judge()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'judge'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'judge')
  );
$$;

-- Submissions policies
DROP POLICY IF EXISTS "Admins full access submissions" ON public.submissions;
CREATE POLICY "Admins full access submissions"
  ON public.submissions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Judges read completed submissions" ON public.submissions;
CREATE POLICY "Judges read completed submissions"
  ON public.submissions FOR SELECT
  USING (public.is_judge() AND upload_completed = true);

-- Submission files policies
DROP POLICY IF EXISTS "Admins full access submission_files" ON public.submission_files;
CREATE POLICY "Admins full access submission_files"
  ON public.submission_files FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Judges read completed submission_files" ON public.submission_files;
CREATE POLICY "Judges read completed submission_files"
  ON public.submission_files FOR SELECT
  USING (public.is_judge() AND upload_status = 'complete');

-- Profiles policies
DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage profiles" ON public.profiles;
CREATE POLICY "Admins manage profiles"
  ON public.profiles FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Evaluations policies (Judges ONLY read/insert/update THEIR OWN evaluations)
DROP POLICY IF EXISTS "Admins read all evaluations" ON public.evaluations;
CREATE POLICY "Admins read all evaluations"
  ON public.evaluations FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "Judges read own evaluations" ON public.evaluations;
CREATE POLICY "Judges read own evaluations"
  ON public.evaluations FOR SELECT
  USING (public.is_judge() AND judge_id = auth.uid());

DROP POLICY IF EXISTS "Judges insert own evaluations" ON public.evaluations;
CREATE POLICY "Judges insert own evaluations"
  ON public.evaluations FOR INSERT
  WITH CHECK (
    public.is_judge()
    AND judge_id = auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.event_settings WHERE id = true AND evaluations_locked = true)
  );

DROP POLICY IF EXISTS "Judges update own evaluations" ON public.evaluations;
CREATE POLICY "Judges update own evaluations"
  ON public.evaluations FOR UPDATE
  USING (public.is_judge() AND judge_id = auth.uid())
  WITH CHECK (
    public.is_judge()
    AND judge_id = auth.uid()
    AND NOT EXISTS (SELECT 1 FROM public.event_settings WHERE id = true AND evaluations_locked = true)
  );

-- Event settings policies
DROP POLICY IF EXISTS "Admins manage event_settings" ON public.event_settings;
CREATE POLICY "Admins manage event_settings"
  ON public.event_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read event_settings" ON public.event_settings;
CREATE POLICY "Public read event_settings"
  ON public.event_settings FOR SELECT
  USING (true);

-- Results policies
DROP POLICY IF EXISTS "Admins manage results" ON public.results;
CREATE POLICY "Admins manage results"
  ON public.results FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public read published results" ON public.results;
CREATE POLICY "Public read published results"
  ON public.results FOR SELECT
  USING (
    EXISTS (SELECT 1 FROM public.event_settings WHERE id = true AND results_published = true)
  );

-- Audit log policies (admin read-only via client; writes via service-role)
DROP POLICY IF EXISTS "Admins read audit_log" ON public.audit_log;
CREATE POLICY "Admins read audit_log"
  ON public.audit_log FOR SELECT
  USING (public.is_admin());

-- Restricted Public-Safe Showcase View (NEVER exposes email, phone, roll_number, internal_notes)
CREATE OR REPLACE VIEW public.public_showcase_submissions
WITH (security_invoker = false)
AS
SELECT
  s.id,
  lower(s.submission_code) AS slug,
  s.submission_code,
  s.idea_title,
  s.category,
  s.description,
  s.problem_statement,
  s.proposed_solution,
  s.environmental_impact,
  s.prototype_status,
  s.project_url,
  s.participant_name,
  s.institution,
  s.featured,
  s.status,
  s.created_at
FROM public.submissions s
CROSS JOIN public.event_settings es
WHERE es.id = true
  AND es.public_showcase_enabled = true
  AND s.upload_completed = true
  AND s.public_showcase_consent = true
  AND s.status IN ('approved', 'shortlisted', 'winner');

GRANT SELECT ON public.public_showcase_submissions TO anon, authenticated;
