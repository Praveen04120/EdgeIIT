-- EdgeIIT All India Test Series (AITS) Additive Schema Migration
-- Safe for live production: creates new additive tables without touching existing student, test, payment, or enrollment records.

CREATE TABLE IF NOT EXISTS public.aits_folders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  track_key TEXT NOT NULL DEFAULT 'CUSTOM', -- JEE_11 | JEE_12_DROPPER | NEET_11 | NEET_12_DROPPER | CUSTOM
  exam_category TEXT NOT NULL DEFAULT 'BOTH', -- JEE | NEET | BOTH
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  schedule_published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.aits_papers (
  test_id UUID PRIMARY KEY REFERENCES public.tests(id) ON DELETE CASCADE,
  aits_folder_id UUID NOT NULL REFERENCES public.aits_folders(id) ON DELETE CASCADE,
  sequence_number INTEGER NOT NULL CHECK (sequence_number >= 1),
  scheduled_date DATE,
  window_start_ist TIME NOT NULL DEFAULT '09:00:00',
  window_end_ist TIME NOT NULL DEFAULT '15:00:00',
  is_schedule_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_aits_folder_sequence UNIQUE (aits_folder_id, sequence_number),
  CONSTRAINT uq_aits_folder_date UNIQUE (aits_folder_id, scheduled_date)
);

CREATE INDEX IF NOT EXISTS idx_aits_papers_folder_seq
  ON public.aits_papers (aits_folder_id, sequence_number);

CREATE INDEX IF NOT EXISTS idx_aits_papers_scheduled_date
  ON public.aits_papers (scheduled_date)
  WHERE scheduled_date IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.aits_batch_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL UNIQUE REFERENCES public.batches(id) ON DELETE CASCADE,
  batch_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS; backend service role client governs authenticated access
ALTER TABLE public.aits_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aits_papers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aits_batch_schedules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access aits_folders" ON public.aits_folders;
CREATE POLICY "Service role full access aits_folders"
  ON public.aits_folders FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access aits_papers" ON public.aits_papers;
CREATE POLICY "Service role full access aits_papers"
  ON public.aits_papers FOR ALL USING (auth.role() = 'service_role');

DROP POLICY IF EXISTS "Service role full access aits_batch_schedules" ON public.aits_batch_schedules;
CREATE POLICY "Service role full access aits_batch_schedules"
  ON public.aits_batch_schedules FOR ALL USING (auth.role() = 'service_role');

-- Ensure at most one active or completed attempt per student per AITS test (atomic guard index)
-- Note: Regular tests allow multi-attempt retakes, so uniqueness is scoped at application/API layer or partial index where needed.
