-- ==============================================================================
-- EdgeIIT Internal Management System — Phase 1 Initial Database Schema
-- ==============================================================================
-- This migration establishes the core relational foundation for EdgeIIT:
-- 1. Courses (JEE, NEET, Foundation)
-- 2. Batches (Academic years, mentors, batch-specific Calendly links)
-- 3. Students (Unique student IDs, contacts, target exam tracking)
-- 4. Student Enrollments (Linking students to batches with status & payment tracking)
-- 5. Admin Audit Logs (Traceable server-side admin operations)
-- 6. Counselling Sessions (Tracking 1-on-1 IITian mentorship meetings)
--
-- Security:
-- - Row Level Security (RLS) is ENABLED on every table.
-- - Public / anon access is strictly blocked by default.
-- - Privileged server-side mutations use the Supabase service_role key.
-- ==============================================================================

-- 1. COURSES TABLE
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    exam_category VARCHAR(50) NOT NULL CHECK (exam_category IN ('JEE', 'NEET', 'FOUNDATION')),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. BATCHES TABLE
CREATE TABLE IF NOT EXISTS public.batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    start_date DATE,
    calendly_link TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. STUDENTS TABLE
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(50) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(25) NOT NULL,
    parent_phone VARCHAR(25),
    target_exam VARCHAR(50) NOT NULL CHECK (target_exam IN ('JEE', 'NEET', 'BOTH')),
    target_year INT NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    password_hash TEXT, -- Stored hashed credentials for Phase 3 Student Portal
    enrollment_date TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. STUDENT ENROLLMENTS TABLE
CREATE TABLE IF NOT EXISTS public.student_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    batch_id UUID NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'active' NOT NULL CHECK (status IN ('active', 'suspended', 'completed', 'cancelled')),
    payment_status VARCHAR(50) DEFAULT 'verified' NOT NULL CHECK (payment_status IN ('pending', 'verified', 'partial', 'refunded')),
    valid_until DATE,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_student_batch UNIQUE (student_id, batch_id)
);

-- 5. ADMIN AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    details JSONB DEFAULT '{}'::jsonb NOT NULL,
    ip_address VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. COUNSELLING SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.counselling_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_name VARCHAR(255) NOT NULL,
    student_phone VARCHAR(25),
    mentor_name VARCHAR(255) NOT NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled' NOT NULL CHECK (status IN ('scheduled', 'completed', 'cancelled', 'rescheduled')),
    calendly_event_id TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ==============================================================================
-- INDEXES FOR HIGH-PERFORMANCE QUERYING
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_courses_category ON public.courses(exam_category);
CREATE INDEX IF NOT EXISTS idx_batches_course ON public.batches(course_id);
CREATE INDEX IF NOT EXISTS idx_students_exam ON public.students(target_exam);
CREATE INDEX IF NOT EXISTS idx_enrollments_student ON public.student_enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_batch ON public.student_enrollments(batch_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_counselling_scheduled ON public.counselling_sessions(scheduled_at);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.counselling_sessions ENABLE ROW LEVEL SECURITY;

-- Allow public read access only to active courses and batches (useful for public listings if needed)
CREATE POLICY "Public read active courses" ON public.courses
    FOR SELECT TO anon, authenticated
    USING (is_active = TRUE);

CREATE POLICY "Public read active batches" ON public.batches
    FOR SELECT TO anon, authenticated
    USING (is_active = TRUE);

-- Block public/anon access to student records, enrollments, audit logs, and sessions
-- Only the service_role key (trusted backend operations) has full bypass rights
CREATE POLICY "Service role full access on courses" ON public.courses
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on batches" ON public.batches
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on students" ON public.students
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on student_enrollments" ON public.student_enrollments
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on admin_audit_logs" ON public.admin_audit_logs
    FOR ALL TO service_role USING (true) WITH CHECK (true);

CREATE POLICY "Service role full access on counselling_sessions" ON public.counselling_sessions
    FOR ALL TO service_role USING (true) WITH CHECK (true);

-- ==============================================================================
-- INITIAL SEED DATA (CORE EDGEIIT ACADEMIC PROGRAMS)
-- ==============================================================================
INSERT INTO public.courses (code, name, exam_category, description)
VALUES 
    ('JEE_11', 'JEE — Class 11 Two-Year Integrated Foundation', 'JEE', 'Complete syllabus coverage, advanced problem solving, and IITian mentorship for Class 11.'),
    ('JEE_12', 'JEE — Class 12 One-Year Intensive Program', 'JEE', 'Rigorous preparation, backlog clearance, and full mock test series for Class 12.'),
    ('JEE_DROPPER', 'JEE — Dropper / Repeater Rank Booster', 'JEE', 'Intensive test series, high-yield revision, and daily doubt clearance with top rankers.'),
    ('NEET_11', 'NEET — Class 11 Two-Year Integrated Program', 'NEET', 'NCERT-aligned mastery in Biology, Physics, and Chemistry with regular mock diagnostics.'),
    ('NEET_12', 'NEET — Class 12 One-Year Intensive Program', 'NEET', 'Comprehensive NEET preparation and full mock exam series with timed simulations.'),
    ('NEET_DROPPER', 'NEET — Dropper / Repeater Dedicated Batch', 'NEET', 'Focused speed enhancement, error reduction, and 100+ hours with medical mentors.')
ON CONFLICT (code) DO NOTHING;
