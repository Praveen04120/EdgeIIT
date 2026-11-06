-- ==============================================================================
-- EDGEIIT — TEST FOLDER MEMBERSHIPS (MANY-TO-MANY RELATIONSHIP)
-- Enables tests to belong to multiple test folders simultaneously while
-- preserving complete backward compatibility with existing tests.folder_id.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.test_folder_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
    folder_id UUID NOT NULL REFERENCES public.test_folders(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(test_id, folder_id)
);

-- Index for high performance queries
CREATE INDEX IF NOT EXISTS idx_test_folder_memberships_test_id ON public.test_folder_memberships(test_id);
CREATE INDEX IF NOT EXISTS idx_test_folder_memberships_folder_id ON public.test_folder_memberships(folder_id);

-- Enable RLS
ALTER TABLE public.test_folder_memberships ENABLE ROW LEVEL SECURITY;

-- Service role full access policy
DROP POLICY IF EXISTS "Service role full access on test_folder_memberships" ON public.test_folder_memberships;
CREATE POLICY "Service role full access on test_folder_memberships" 
ON public.test_folder_memberships FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Safe one-time backfill: populate existing tests.folder_id into test_folder_memberships
INSERT INTO public.test_folder_memberships (test_id, folder_id)
SELECT id, folder_id 
FROM public.tests 
WHERE folder_id IS NOT NULL
ON CONFLICT (test_id, folder_id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
