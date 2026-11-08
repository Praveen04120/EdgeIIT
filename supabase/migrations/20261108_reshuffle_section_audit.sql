-- ==============================================================================
-- EDGEIIT — TEST SECTION RESHUFFLE & AUDIT INTEGRITY
-- Enables atomic section exchange between two subject sections in a test.
-- Preserves all question content, diagrams, options, solutions, marks, and historical student attempts.
-- ==============================================================================

-- 1. Ensure admin_audit_logs index for entity_type 'tests' and action 'RESHUFFLE_SECTION'
CREATE INDEX IF NOT EXISTS idx_audit_logs_tests_action ON public.admin_audit_logs(entity_type, action);

-- 2. Verify unique order constraint on test_questions exists
-- CONSTRAINT unique_test_order UNIQUE (test_id, question_order)

COMMENT ON COLUMN public.test_questions.question_order IS 'Order of question within the CBT exam session (1-indexed). Unique per test.';
COMMENT ON COLUMN public.test_questions.section_name IS 'Display section label for the test question (e.g., Physics Section A).';

