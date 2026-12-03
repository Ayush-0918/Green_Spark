-- GREEN SPARK 2026 — Production Seed (no fake submissions)
INSERT INTO public.event_settings (
  id,
  event_name,
  submission_open,
  submission_deadline,
  results_published,
  public_showcase_enabled,
  evaluations_locked
) VALUES (
  true,
  'GREEN SPARK 2026',
  true,
  '2026-12-04T23:59:59+05:30',
  false,
  true,
  false
)
ON CONFLICT (id) DO NOTHING;
