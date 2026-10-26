-- ==============================================================================
-- EdgeIIT Internal Management System — Phase 3 Database Schema Migration
-- ==============================================================================
-- Extends Phase 1 & Phase 2 with CBT Examination Engine tables:
-- 1. Exam Attempts (Active exam timer, progress, total score, subject breakdown)
-- 2. Attempt Responses (Question responses, marked for review states, marks awarded)
--
-- Security:
-- - Row Level Security (RLS) is ENABLED on both tables.
-- - Public / anonymous writes are strictly blocked.
-- - Server-side authoritative evaluation runs via service_role key.
-- ==============================================================================

-- 1. EXAM ATTEMPTS TABLE (Active exam session, timer deadline, summary score)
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

-- 2. ATTEMPT RESPONSES TABLE (Individual question responses, review status, score)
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

-- 3. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student ON public.exam_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_test ON public.exam_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_status ON public.exam_attempts(status);
CREATE INDEX IF NOT EXISTS idx_attempt_responses_attempt ON public.attempt_responses(attempt_id);
CREATE INDEX IF NOT EXISTS idx_attempt_responses_question ON public.attempt_responses(question_id);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_responses ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
DROP POLICY IF EXISTS "Service role full access on exam_attempts" ON public.exam_attempts;
CREATE POLICY "Service role full access on exam_attempts" 
    ON public.exam_attempts 
    FOR ALL 
    TO service_role 
    USING (true) 
    WITH CHECK (true);

DROP POLICY IF EXISTS "Service role full access on attempt_responses" ON public.attempt_responses;
CREATE POLICY "Service role full access on attempt_responses" 
    ON public.attempt_responses 
    FOR ALL 
    TO service_role 
    USING (true) 
    WITH CHECK (true);
