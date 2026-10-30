-- ==============================================================================
-- EdgeIIT — Razorpay Payments & Automated Enrollment Migration
-- ==============================================================================
-- Ensures high-integrity relational constraints for the payment-to-enrollment workflow:
-- 1. Unique constraint and index on student_id (EDGE-YYYY-XXXX)
-- 2. Index on student mobile numbers for rapid deduplication
-- 3. Composite unique constraint on student_enrollments (student_id, batch_id)
-- 4. Audit logging table constraints for verified payments & impersonation events
-- 5. Strict Row Level Security (RLS) enforcement
-- ==============================================================================

-- 1. Ensure students table constraints
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'students_student_id_key'
    ) THEN
        ALTER TABLE public.students ADD CONSTRAINT students_student_id_key UNIQUE (student_id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_students_phone ON public.students(phone);
CREATE INDEX IF NOT EXISTS idx_students_email ON public.students(email);
CREATE INDEX IF NOT EXISTS idx_students_student_id ON public.students(student_id);

-- 2. Ensure student_enrollments constraints
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'unique_student_batch'
    ) THEN
        ALTER TABLE public.student_enrollments ADD CONSTRAINT unique_student_batch UNIQUE (student_id, batch_id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON public.student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_batch_id ON public.student_enrollments(batch_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_payment_status ON public.student_enrollments(payment_status);

-- 3. Ensure admin_audit_logs indexes for payment & impersonation tracking
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.admin_audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.admin_audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.admin_audit_logs(created_at DESC);

-- 4. Strict Row Level Security Policies
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- Block public direct access to students (privileged access via server-side service_role)
DROP POLICY IF EXISTS "Deny public direct access to students" ON public.students;
CREATE POLICY "Deny public direct access to students" ON public.students
    FOR ALL TO anon USING (false);

-- Block public direct access to audit logs
DROP POLICY IF EXISTS "Deny public direct access to audit logs" ON public.admin_audit_logs;
CREATE POLICY "Deny public direct access to audit logs" ON public.admin_audit_logs
    FOR ALL TO anon USING (false);
