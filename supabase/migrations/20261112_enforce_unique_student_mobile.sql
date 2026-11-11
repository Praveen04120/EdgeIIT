-- ============================================================================
-- Enforce Globally Unique Student Mobile Numbers (Canonical Normalized Format)
-- ============================================================================
-- Permanent rule: ONE MOBILE NUMBER = ONE STUDENT ACCOUNT = ONE STUDENT ID
--
-- 1. Adds `normalized_phone VARCHAR(20)` to `public.students`
-- 2. Installs deterministic SQL normalization matching `src/lib/phone.ts`
-- 3. Installs BEFORE INSERT / UPDATE OF phone, normalized_phone trigger so
--    every database write (app or direct SQL) populates `normalized_phone`
-- 4. Verifies existing production records are clean before applying NOT NULL
--    and UNIQUE constraint `students_normalized_phone_unique`
-- 5. Preserves all existing RLS policies, student IDs, password hashes, and audit data
-- ============================================================================

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS normalized_phone VARCHAR(20);

CREATE OR REPLACE FUNCTION public.normalize_student_phone(raw_phone TEXT)
RETURNS VARCHAR(20)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  trimmed TEXT;
  plus_pos INTEGER;
  plus_count INTEGER;
  before_plus TEXT;
  digits TEXT;
  canonical TEXT;
BEGIN
  IF raw_phone IS NULL THEN
    RETURN NULL;
  END IF;

  trimmed := btrim(raw_phone);
  IF trimmed = '' THEN
    RETURN NULL;
  END IF;

  -- Reject any unexpected characters (letters, punctuation outside standard phone symbols)
  IF trimmed !~ '^[+0-9 \t().-]+$' THEN
    RETURN NULL;
  END IF;

  plus_count := char_length(trimmed) - char_length(replace(trimmed, '+', ''));
  IF plus_count > 1 THEN
    RETURN NULL;
  END IF;

  plus_pos := position('+' IN trimmed);
  IF plus_pos > 1 THEN
    before_plus := substring(trimmed FROM 1 FOR plus_pos - 1);
    IF before_plus !~ '^[ \t(]+$' THEN
      RETURN NULL;
    END IF;
  END IF;

  digits := regexp_replace(trimmed, '[^0-9]', '', 'g');

  IF plus_pos > 0 THEN
    -- Explicit international prefix must be +91 followed by 10 digits
    IF char_length(digits) = 12 AND left(digits, 2) = '91' THEN
      canonical := substring(digits FROM 3);
    ELSE
      RETURN NULL;
    END IF;
  ELSIF char_length(digits) = 10 THEN
    canonical := digits;
  ELSIF char_length(digits) = 11 AND left(digits, 1) = '0' THEN
    canonical := substring(digits FROM 2);
  ELSIF char_length(digits) = 12 AND left(digits, 2) = '91' THEN
    canonical := substring(digits FROM 3);
  ELSE
    RETURN NULL;
  END IF;

  IF canonical !~ '^[1-9][0-9]{9}$' THEN
    RETURN NULL;
  END IF;

  RETURN canonical;
END;
$$;

-- Abort safely if any invalid or duplicate phone numbers remain before locking constraint
DO $$
DECLARE
  invalid_rows TEXT;
  duplicate_rows TEXT;
BEGIN
  SELECT string_agg(student_id || ' (' || coalesce(phone, '<NULL>') || ')', ', ')
    INTO invalid_rows
    FROM public.students
   WHERE public.normalize_student_phone(phone) IS NULL;

  IF invalid_rows IS NOT NULL THEN
    RAISE EXCEPTION 'Migration halted: invalid student phone format found for: %', invalid_rows;
  END IF;

  SELECT string_agg(norm || ' -> [' || ids || ']', '; ')
    INTO duplicate_rows
    FROM (
      SELECT public.normalize_student_phone(phone) AS norm,
             string_agg(student_id, ', ' ORDER BY created_at ASC) AS ids
        FROM public.students
       GROUP BY public.normalize_student_phone(phone)
      HAVING count(*) > 1
    ) dups;

  IF duplicate_rows IS NOT NULL THEN
    RAISE EXCEPTION 'Migration halted: duplicate normalized student mobile numbers exist: %', duplicate_rows;
  END IF;
END;
$$;

-- Backfill canonical normalized_phone cleanly on existing rows
UPDATE public.students
   SET normalized_phone = public.normalize_student_phone(phone)
 WHERE normalized_phone IS DISTINCT FROM public.normalize_student_phone(phone);

-- Trigger ensures normalized_phone stays in strict sync on every write
CREATE OR REPLACE FUNCTION public.trg_students_sync_normalized_phone()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_normalized VARCHAR(20);
BEGIN
  v_normalized := public.normalize_student_phone(NEW.phone);
  IF v_normalized IS NULL THEN
    RAISE EXCEPTION 'Invalid student mobile number format.'
      USING ERRCODE = '22023';
  END IF;

  NEW.normalized_phone := v_normalized;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_normalize_phone ON public.students;

CREATE TRIGGER trg_students_normalize_phone
  BEFORE INSERT OR UPDATE OF phone, normalized_phone
  ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_students_sync_normalized_phone();

-- Lock column as NOT NULL and enforce DB-level UNIQUE constraint
ALTER TABLE public.students
  ALTER COLUMN normalized_phone SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
      FROM pg_constraint
     WHERE conname = 'students_normalized_phone_unique'
       AND conrelid = 'public.students'::regclass
  ) THEN
    ALTER TABLE public.students
      ADD CONSTRAINT students_normalized_phone_unique UNIQUE (normalized_phone);
  END IF;
END;
$$;

-- Refresh PostgREST schema cache so API routes immediately see `normalized_phone`
NOTIFY pgrst, 'reload schema';

