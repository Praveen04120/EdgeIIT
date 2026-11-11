-- ==============================================================================
-- EDGEIIT — RESOURCE FOLDER MEMBERSHIPS (MANY-TO-MANY RELATIONSHIP)
-- Enables study resources (mind maps) to belong to multiple resource folders
-- simultaneously while preserving complete backward compatibility with
-- existing study_resources.folder_id.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.resource_folder_memberships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource_id UUID NOT NULL REFERENCES public.study_resources(id) ON DELETE CASCADE,
    folder_id UUID NOT NULL REFERENCES public.resource_folders(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    UNIQUE(resource_id, folder_id)
);

-- Index for high performance queries
CREATE INDEX IF NOT EXISTS idx_res_folder_memberships_res_id ON public.resource_folder_memberships(resource_id);
CREATE INDEX IF NOT EXISTS idx_res_folder_memberships_folder_id ON public.resource_folder_memberships(folder_id);

-- Enable RLS
ALTER TABLE public.resource_folder_memberships ENABLE ROW LEVEL SECURITY;

-- Service role full access policy
DROP POLICY IF EXISTS "Service role full access on resource_folder_memberships" ON public.resource_folder_memberships;
CREATE POLICY "Service role full access on resource_folder_memberships" 
ON public.resource_folder_memberships FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Safe one-time backfill: populate existing study_resources.folder_id into resource_folder_memberships
INSERT INTO public.resource_folder_memberships (resource_id, folder_id)
SELECT id, folder_id 
FROM public.study_resources 
WHERE folder_id IS NOT NULL
ON CONFLICT (resource_id, folder_id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
