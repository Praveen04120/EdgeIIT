-- ==============================================================================
-- EdgeIIT Internal Management System — Master Schema
-- ==============================================================================
-- 1. Phase 1 Initial Schema (Core accounts, courses, batches, audits, sessions)
\i migrations/20261025_phase1_initial_schema.sql

-- 2. Phase 2 Management Schema (Resources, assignments, tests, question bank)
\i migrations/20261026_phase2_management_schema.sql
