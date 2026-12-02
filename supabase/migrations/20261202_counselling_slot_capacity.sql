-- ==============================================================================
-- EdgeIIT Counselling Slot Capacity Management Schema (Additive, Safe)
-- ==============================================================================
-- Adds configurable per-date, per-slot booking capacity (default = 1)
-- and updates unique active slot index behavior safely without disturbing existing data.

CREATE TABLE IF NOT EXISTS public.counselling_slot_capacities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_date DATE NOT NULL,
    slot_time VARCHAR(50) NOT NULL,
    capacity INT NOT NULL DEFAULT 1 CHECK (capacity >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_counselling_slot_capacity UNIQUE (booking_date, slot_time)
);

-- Drop legacy single-booking unique index if present so configured capacity >= 1 is enforced atomically
DROP INDEX IF EXISTS public.idx_counselling_active_slot_unique;

CREATE INDEX IF NOT EXISTS idx_counselling_slot_cap_date
ON public.counselling_slot_capacities (booking_date);

ALTER TABLE public.counselling_slot_capacities ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access on counselling_slot_capacities" ON public.counselling_slot_capacities;
CREATE POLICY "Service role full access on counselling_slot_capacities"
    ON public.counselling_slot_capacities
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
