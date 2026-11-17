-- ==============================================================================
-- EDGEIIT MIGRATION: BATCH POSTERS MANAGEMENT
-- Safe nullable column additions to batches table for custom poster storage.
-- All columns are nullable with safe defaults, ensuring 100% backward compatibility.
-- ==============================================================================

DO $$
BEGIN
  -- 1. Add poster_url
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'batches' 
    AND column_name = 'poster_url'
  ) THEN
    ALTER TABLE public.batches ADD COLUMN poster_url TEXT DEFAULT NULL;
  END IF;

  -- 2. Add poster_storage_path
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'batches' 
    AND column_name = 'poster_storage_path'
  ) THEN
    ALTER TABLE public.batches ADD COLUMN poster_storage_path TEXT DEFAULT NULL;
  END IF;

  -- 3. Add poster_fit ('cover' or 'contain')
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'batches' 
    AND column_name = 'poster_fit'
  ) THEN
    ALTER TABLE public.batches ADD COLUMN poster_fit VARCHAR(20) DEFAULT 'cover';
  END IF;

  -- 4. Add poster_position
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'batches' 
    AND column_name = 'poster_position'
  ) THEN
    ALTER TABLE public.batches ADD COLUMN poster_position VARCHAR(50) DEFAULT 'center';
  END IF;

  -- 5. Add poster_updated_at
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'batches' 
    AND column_name = 'poster_updated_at'
  ) THEN
    ALTER TABLE public.batches ADD COLUMN poster_updated_at TIMESTAMPTZ DEFAULT NOW();
  END IF;
END $$;
