ALTER TABLE public.members
  ADD COLUMN IF NOT EXISTS matriculation_number TEXT,
  ADD COLUMN IF NOT EXISTS constitution_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS student_id_document_path TEXT,
  ADD COLUMN IF NOT EXISTS student_id_document_name TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'membership-documents',
  'membership-documents',
  FALSE,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET public = FALSE,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Admins read membership documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'membership-documents'
    AND public.has_admin_role(ARRAY['content_admin', 'editor'])
  );
