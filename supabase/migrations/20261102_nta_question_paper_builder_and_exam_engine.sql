-- ==============================================================================
-- EdgeIIT CBT Exam Engine & Visual Question Paper Builder Migration
-- Schema enhancements for NTA-Style Question Paper Builder & Exam Integrity
-- ==============================================================================

-- 1. Support Multiple Correct MCQs (in addition to MCQ_SINGLE and NUMERICAL)
DO $$
BEGIN
    ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
    ALTER TABLE public.questions ADD CONSTRAINT questions_question_type_check 
        CHECK (question_type IN ('MCQ_SINGLE', 'MCQ_MULTIPLE', 'NUMERICAL'));
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Constraint update skipped or not applicable: %', SQLERRM;
END $$;

-- 2. Add Exam Integrity & Violation Tracking Columns to Exam Attempts
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS violation_count INT DEFAULT 0 NOT NULL;
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS termination_reason TEXT;

-- 3. Support 'terminated' status in exam_attempts
DO $$
BEGIN
    ALTER TABLE public.exam_attempts DROP CONSTRAINT IF EXISTS exam_attempts_status_check;
    ALTER TABLE public.exam_attempts ADD CONSTRAINT exam_attempts_status_check 
        CHECK (status IN ('in_progress', 'completed', 'expired', 'terminated'));
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'exam_attempts status check update skipped: %', SQLERRM;
END $$;

-- 4. Widen selected_option_letter to support multi-option selections (e.g., 'A,B,C')
DO $$
BEGIN
    ALTER TABLE public.attempt_responses ALTER COLUMN selected_option_letter TYPE VARCHAR(50);
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'selected_option_letter alteration skipped: %', SQLERRM;
END $$;

-- 5. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_test_questions_test_order ON public.test_questions(test_id, question_order);
CREATE INDEX IF NOT EXISTS idx_attempt_responses_attempt_q ON public.attempt_responses(attempt_id, question_id);
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student_test ON public.exam_attempts(student_id, test_id);

-- 6. Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';

