-- ==============================================================================
-- EdgeIIT Internal Management System & CBT Exam Engine
-- COMPLETE PHASE 2 & PHASE 3 DATABASE MIGRATION SCRIPT
-- ==============================================================================
-- Instructions:
-- 1. Open your Supabase Dashboard: https://supabase.com/dashboard/project/yfephrcxfhvoruhlluqz
-- 2. Navigate to "SQL Editor" on the left menu.
-- 3. Click "New Query", paste this entire script, and click "Run".
-- ==============================================================================

-- 1. RESOURCE FOLDERS TABLE (Mind Maps & Formula Sheets organization)
CREATE TABLE IF NOT EXISTS public.resource_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    exam_category VARCHAR(50) NOT NULL CHECK (exam_category IN ('JEE', 'NEET', 'FOUNDATION', 'GENERAL')),
    subject VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    display_order INT DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. STUDY RESOURCES TABLE (Google Drive linked Mind Maps, Formula Sheets, Notes)
CREATE TABLE IF NOT EXISTS public.study_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    folder_id UUID REFERENCES public.resource_folders(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    resource_type VARCHAR(50) NOT NULL CHECK (resource_type IN ('MIND_MAP', 'FORMULA_SHEET', 'STUDY_NOTE')),
    google_drive_url TEXT NOT NULL,
    exam_category VARCHAR(50) NOT NULL CHECK (exam_category IN ('JEE', 'NEET', 'FOUNDATION', 'GENERAL')),
    subject VARCHAR(100) NOT NULL,
    chapter VARCHAR(255) NOT NULL,
    description TEXT,
    display_order INT DEFAULT 0 NOT NULL,
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. RESOURCE ASSIGNMENTS TABLE (Granting folder or resource access to Batch or Student)
CREATE TABLE IF NOT EXISTS public.resource_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_type VARCHAR(50) NOT NULL CHECK (assignment_type IN ('FOLDER', 'RESOURCE')),
    target_type VARCHAR(50) NOT NULL CHECK (target_type IN ('BATCH', 'STUDENT')),
    folder_id UUID REFERENCES public.resource_folders(id) ON DELETE CASCADE,
    resource_id UUID REFERENCES public.study_resources(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'active' NOT NULL CHECK (status IN ('active', 'revoked')),
    assigned_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    notes TEXT,
    CONSTRAINT chk_res_or_folder CHECK (
        (folder_id IS NOT NULL AND resource_id IS NULL) OR 
        (resource_id IS NOT NULL AND folder_id IS NULL)
    ),
    CONSTRAINT chk_target_batch_or_student CHECK (
        (batch_id IS NOT NULL AND student_id IS NULL) OR 
        (student_id IS NOT NULL AND batch_id IS NULL)
    )
);

-- 4. TEST FOLDERS TABLE (Organising tests by purpose, subject, or academic year)
CREATE TABLE IF NOT EXISTS public.test_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    exam_category VARCHAR(50) NOT NULL CHECK (exam_category IN ('JEE', 'NEET', 'FOUNDATION')),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    display_order INT DEFAULT 0 NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. TESTS TABLE (Test configuration and NTA exam settings)
CREATE TABLE IF NOT EXISTS public.tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    folder_id UUID REFERENCES public.test_folders(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    instructions TEXT,
    exam_type VARCHAR(50) NOT NULL CHECK (exam_type IN ('JEE', 'NEET')),
    duration_minutes INT NOT NULL DEFAULT 180,
    total_marks INT NOT NULL DEFAULT 300,
    default_positive_marks NUMERIC(4,2) DEFAULT 4.0 NOT NULL,
    default_negative_marks NUMERIC(4,2) DEFAULT 1.0 NOT NULL,
    status VARCHAR(50) DEFAULT 'draft' NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
    is_published BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. QUESTIONS TABLE (Question Bank with text, diagrams, solutions, answers)
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject VARCHAR(100) NOT NULL,
    chapter VARCHAR(255) NOT NULL,
    question_type VARCHAR(50) NOT NULL CHECK (question_type IN ('MCQ_SINGLE', 'NUMERICAL')),
    question_text TEXT,
    question_image_url TEXT,
    correct_numerical_value NUMERIC(10,4),
    numerical_tolerance NUMERIC(8,4) DEFAULT 0,
    detailed_solution_text TEXT,
    detailed_solution_image_url TEXT,
    difficulty_level VARCHAR(50) DEFAULT 'medium' CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
    is_active BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. QUESTION OPTIONS TABLE (For Multiple Choice Single Correct Questions)
CREATE TABLE IF NOT EXISTS public.question_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    option_letter CHAR(1) NOT NULL,
    option_text TEXT,
    option_image_url TEXT,
    is_correct BOOLEAN DEFAULT FALSE NOT NULL,
    display_order INT DEFAULT 0 NOT NULL,
    CONSTRAINT unique_question_option UNIQUE (question_id, option_letter)
);

-- 8. TEST QUESTIONS MAPPING TABLE (Ordering & marks within specific test)
CREATE TABLE IF NOT EXISTS public.test_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
    question_order INT NOT NULL,
    section_name VARCHAR(100),
    positive_marks NUMERIC(4,2),
    negative_marks NUMERIC(4,2),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_test_question UNIQUE (test_id, question_id),
    CONSTRAINT unique_test_order UNIQUE (test_id, question_order)
);

-- 9. TEST ASSIGNMENTS TABLE (Assigning tests or folders to batches or students)
CREATE TABLE IF NOT EXISTS public.test_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assignment_type VARCHAR(50) NOT NULL CHECK (assignment_type IN ('FOLDER', 'TEST')),
    target_type VARCHAR(50) NOT NULL CHECK (target_type IN ('BATCH', 'STUDENT')),
    folder_id UUID REFERENCES public.test_folders(id) ON DELETE CASCADE,
    test_id UUID REFERENCES public.tests(id) ON DELETE CASCADE,
    batch_id UUID REFERENCES public.batches(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'active' NOT NULL CHECK (status IN ('active', 'revoked')),
    assigned_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    notes TEXT,
    CONSTRAINT chk_test_or_folder CHECK (
        (folder_id IS NOT NULL AND test_id IS NULL) OR 
        (test_id IS NOT NULL AND folder_id IS NULL)
    ),
    CONSTRAINT chk_test_target_batch_or_student CHECK (
        (batch_id IS NOT NULL AND student_id IS NULL) OR 
        (student_id IS NOT NULL AND batch_id IS NULL)
    )
);

-- 10. EXAM ATTEMPTS TABLE (Phase 3: Active CBT exam session, timer deadline, summary score)
CREATE TABLE IF NOT EXISTS public.exam_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'in_progress' NOT NULL CHECK (status IN ('in_progress', 'completed', 'expired')),
    started_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    submitted_at TIMESTAMPTZ,
    deadline_at TIMESTAMPTZ NOT NULL,
    time_spent_seconds INT DEFAULT 0 NOT NULL,
    total_score NUMERIC(8,2) DEFAULT 0 NOT NULL,
    max_marks NUMERIC(8,2) DEFAULT 0 NOT NULL,
    percentage NUMERIC(5,2) DEFAULT 0 NOT NULL,
    total_questions INT DEFAULT 0 NOT NULL,
    correct_count INT DEFAULT 0 NOT NULL,
    incorrect_count INT DEFAULT 0 NOT NULL,
    unanswered_count INT DEFAULT 0 NOT NULL,
    subject_breakdown JSONB DEFAULT '{}'::jsonb NOT NULL,
    marking_snapshot JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 11. ATTEMPT RESPONSES TABLE (Phase 3: Individual question responses, review status, score)
CREATE TABLE IF NOT EXISTS public.attempt_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    selected_option_id UUID REFERENCES public.question_options(id) ON DELETE SET NULL,
    selected_option_letter VARCHAR(5),
    numerical_value NUMERIC(12,4),
    response_status VARCHAR(50) DEFAULT 'not_visited' NOT NULL CHECK (response_status IN ('not_visited', 'visited', 'not_answered', 'answered', 'marked_for_review', 'answered_marked_for_review', 'answered_and_marked_for_review')),
    is_correct BOOLEAN,
    marks_awarded NUMERIC(6,2) DEFAULT 0 NOT NULL,
    saved_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT uq_attempt_question UNIQUE (attempt_id, question_id)
);

-- ==============================================================================
-- INDEXES FOR QUERY OPTIMIZATION
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_resources_folder ON public.study_resources(folder_id);
CREATE INDEX IF NOT EXISTS idx_resources_type ON public.study_resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_resources_category ON public.study_resources(exam_category);
CREATE INDEX IF NOT EXISTS idx_res_assign_batch ON public.resource_assignments(batch_id);
CREATE INDEX IF NOT EXISTS idx_res_assign_student ON public.resource_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_tests_folder ON public.tests(folder_id);
CREATE INDEX IF NOT EXISTS idx_tests_status ON public.tests(status);
CREATE INDEX IF NOT EXISTS idx_questions_subject ON public.questions(subject);
CREATE INDEX IF NOT EXISTS idx_questions_type ON public.questions(question_type);
CREATE INDEX IF NOT EXISTS idx_test_questions_test ON public.test_questions(test_id);
CREATE INDEX IF NOT EXISTS idx_test_assign_batch ON public.test_assignments(batch_id);
CREATE INDEX IF NOT EXISTS idx_test_assign_student ON public.test_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student ON public.exam_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_test ON public.exam_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_status ON public.exam_attempts(status);
CREATE INDEX IF NOT EXISTS idx_attempt_responses_attempt ON public.attempt_responses(attempt_id);
CREATE INDEX IF NOT EXISTS idx_attempt_responses_question ON public.attempt_responses(question_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.resource_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_responses ENABLE ROW LEVEL SECURITY;

-- Service Role Full Privileges
DO $$
BEGIN
    DROP POLICY IF EXISTS "Service role full access on resource_folders" ON public.resource_folders;
    CREATE POLICY "Service role full access on resource_folders" ON public.resource_folders FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on study_resources" ON public.study_resources;
    CREATE POLICY "Service role full access on study_resources" ON public.study_resources FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on resource_assignments" ON public.resource_assignments;
    CREATE POLICY "Service role full access on resource_assignments" ON public.resource_assignments FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on test_folders" ON public.test_folders;
    CREATE POLICY "Service role full access on test_folders" ON public.test_folders FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on tests" ON public.tests;
    CREATE POLICY "Service role full access on tests" ON public.tests FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on questions" ON public.questions;
    CREATE POLICY "Service role full access on questions" ON public.questions FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on question_options" ON public.question_options;
    CREATE POLICY "Service role full access on question_options" ON public.question_options FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on test_questions" ON public.test_questions;
    CREATE POLICY "Service role full access on test_questions" ON public.test_questions FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on test_assignments" ON public.test_assignments;
    CREATE POLICY "Service role full access on test_assignments" ON public.test_assignments FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on exam_attempts" ON public.exam_attempts;
    CREATE POLICY "Service role full access on exam_attempts" ON public.exam_attempts FOR ALL TO service_role USING (true) WITH CHECK (true);

    DROP POLICY IF EXISTS "Service role full access on attempt_responses" ON public.attempt_responses;
    CREATE POLICY "Service role full access on attempt_responses" ON public.attempt_responses FOR ALL TO service_role USING (true) WITH CHECK (true);
END $$;

-- 12. NOTIFY POSTGREST TO REFRESH SCHEMA CACHE IMMEDIATELY
NOTIFY pgrst, 'reload schema';

