-- EdgeIIT Additive Schema Migration (2026-12-27)
-- Covers: Manual Payment Amount, Reason for Buying, Student Session Revocation,
--         Mentor Credentials/Portal, and System Auth Config (Password Rotation).
-- Strictly additive & backward-compatible; does NOT alter or drop existing records.
-- Note: Live runtime uses these dedicated tables when applied, and transparently
-- persists via admin_audit_logs when deployed prior to SQL execution.

-- 1. Optional additive columns on public.students
ALTER TABLE IF EXISTS public.students
  ADD COLUMN IF NOT EXISTS manual_amount_paid NUMERIC(12, 2) CHECK (manual_amount_paid IS NULL OR manual_amount_paid >= 0),
  ADD COLUMN IF NOT EXISTS reason_for_buying TEXT,
  ADD COLUMN IF NOT EXISTS session_version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS suspension_reason TEXT CHECK (suspension_reason IS NULL OR suspension_reason IN ('pending_payment', 'refund', 'admin_suspended'));

-- 2. Dedicated Mentors Table (if not already present)
CREATE TABLE IF NOT EXISTS public.mentors (
  id TEXT PRIMARY KEY,
  mentor_code TEXT UNIQUE,
  name TEXT NOT NULL,
  college TEXT,
  email TEXT,
  phone TEXT,
  password_hash TEXT,
  session_version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  substitute_mentor_id TEXT REFERENCES public.mentors(id) ON DELETE SET NULL,
  substitution_notes TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mentors_mentor_code_unique
  ON public.mentors (mentor_code)
  WHERE mentor_code IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mentors_is_active ON public.mentors (is_active);

-- 3. Student-to-Mentor Assignments Table
CREATE TABLE IF NOT EXISTS public.student_mentor_assignments (
  student_id UUID PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  mentor_id TEXT REFERENCES public.mentors(id) ON DELETE SET NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_student_mentor_assignments_mentor_id
  ON public.student_mentor_assignments (mentor_id);

-- 4. System Auth Config (scrypt password hashes + session_version invalidation)
CREATE TABLE IF NOT EXISTS public.system_auth_config (
  key TEXT PRIMARY KEY CHECK (key IN ('super_admin', 'test_manager', 'mentor_portal_gate')),
  password_hash TEXT,
  gate_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  session_version INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Enable Row Level Security (strict service-role server enforcement)
ALTER TABLE IF EXISTS public.mentors ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.student_mentor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.system_auth_config ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'mentors' AND policyname = 'service_role_full_mentors'
  ) THEN
    CREATE POLICY service_role_full_mentors ON public.mentors FOR ALL USING (auth.role() = 'service_role');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'student_mentor_assignments' AND policyname = 'service_role_full_sma'
  ) THEN
    CREATE POLICY service_role_full_sma ON public.student_mentor_assignments FOR ALL USING (auth.role() = 'service_role');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'system_auth_config' AND policyname = 'service_role_full_auth_cfg'
  ) THEN
    CREATE POLICY service_role_full_auth_cfg ON public.system_auth_config FOR ALL USING (auth.role() = 'service_role');
  END IF;
END $$;
