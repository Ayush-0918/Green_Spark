-- Extend submission period to 3–4 December 2026, closing 4 December 2026 at 11:59:59 PM IST
ALTER TABLE public.event_settings
  ALTER COLUMN submission_deadline SET DEFAULT '2026-12-04T23:59:59+05:30';

UPDATE public.event_settings
SET submission_deadline = '2026-12-04T23:59:59+05:30'
WHERE id = true;
