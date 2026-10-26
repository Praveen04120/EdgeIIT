-- ==============================================================================
-- EdgeIIT — Standard Batches Refinement Migration
-- Description: Maps existing 'JEE Class 11 Alpha 2026' batch to standard 'JEE 11'
--              and ensures all six standard cohorts (JEE 11, JEE 12, JEE Dropper,
--              NEET 11, NEET 12, NEET Dropper) exist and remain active.
-- ==============================================================================

-- 1. Map existing batch without modifying IDs or student enrollments
UPDATE public.batches
SET name = 'JEE 11', updated_at = NOW()
WHERE name ILIKE '%Alpha 2026%' OR name = 'JEE Class 11 Alpha 2026';

-- 2. Insert standard batches if not already present
-- JEE 12
INSERT INTO public.batches (course_id, name, academic_year, calendly_link, is_active)
SELECT id, 'JEE 12', '2026-2027', 'https://calendly.com/edgeiit/iitian-couselling-edgeiit', TRUE
FROM public.courses
WHERE code = 'JEE_12'
AND NOT EXISTS (SELECT 1 FROM public.batches WHERE name = 'JEE 12');

-- JEE Dropper
INSERT INTO public.batches (course_id, name, academic_year, calendly_link, is_active)
SELECT id, 'JEE Dropper', '2026-2027', 'https://calendly.com/edgeiit/iitian-couselling-edgeiit', TRUE
FROM public.courses
WHERE code = 'JEE_DROPPER'
AND NOT EXISTS (SELECT 1 FROM public.batches WHERE name = 'JEE Dropper');

-- NEET 11
INSERT INTO public.batches (course_id, name, academic_year, calendly_link, is_active)
SELECT id, 'NEET 11', '2026-2027', 'https://calendly.com/edgeiit/iitian-couselling-edgeiit', TRUE
FROM public.courses
WHERE code = 'NEET_11'
AND NOT EXISTS (SELECT 1 FROM public.batches WHERE name = 'NEET 11');

-- NEET 12
INSERT INTO public.batches (course_id, name, academic_year, calendly_link, is_active)
SELECT id, 'NEET 12', '2026-2027', 'https://calendly.com/edgeiit/iitian-couselling-edgeiit', TRUE
FROM public.courses
WHERE code = 'NEET_12'
AND NOT EXISTS (SELECT 1 FROM public.batches WHERE name = 'NEET 12');

-- NEET Dropper
INSERT INTO public.batches (course_id, name, academic_year, calendly_link, is_active)
SELECT id, 'NEET Dropper', '2026-2027', 'https://calendly.com/edgeiit/iitian-couselling-edgeiit', TRUE
FROM public.courses
WHERE code = 'NEET_DROPPER'
AND NOT EXISTS (SELECT 1 FROM public.batches WHERE name = 'NEET Dropper');
