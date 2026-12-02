-- Extend submission deadline on 3 December 2026 from 6:00 PM IST to 12:00 AM midnight IST (end of 3 Dec / 2026-12-04T00:00:00+05:30)
ALTER TABLE public.event_settings
  ALTER COLUMN submission_deadline SET DEFAULT '2026-12-04T00:00:00+05:30';

UPDATE public.event_settings
SET submission_deadline = '2026-12-04T00:00:00+05:30'
WHERE id = true;
