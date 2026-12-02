-- GREEN SPARK 2026 — Private Storage Bucket & Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submission-files',
  'submission-files',
  false,
  15728640, -- 15 MB per-object ceiling
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Only staff (admins/judges) can read storage objects directly;
-- uploads and public downloads go through server-issued signed URLs only.
DROP POLICY IF EXISTS "Staff read submission-files" ON storage.objects;
CREATE POLICY "Staff read submission-files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'submission-files'
    AND public.is_staff()
  );
