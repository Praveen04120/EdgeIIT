-- ==============================================================================
-- EdgeIIT IITian Mentorship & Counselling Booking System Schema
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.counselling_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    student_code VARCHAR(50),
    student_name VARCHAR(255) NOT NULL,
    student_phone VARCHAR(20) NOT NULL,
    student_email VARCHAR(255) NOT NULL,
    batch_id UUID REFERENCES public.batches(id) ON DELETE SET NULL,
    batch_name VARCHAR(255) NOT NULL,
    booking_date DATE NOT NULL,
    slot_time VARCHAR(50) NOT NULL,
    slot_index INT NOT NULL DEFAULT 0,
    motto TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'completed', 'cancelled', 'rescheduled')),
    rescheduled_from_id UUID REFERENCES public.counselling_bookings(id) ON DELETE SET NULL,
    admin_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique index to prevent double-booking of any active time slot on the same date
CREATE UNIQUE INDEX IF NOT EXISTS idx_counselling_active_slot_unique 
ON public.counselling_bookings (booking_date, slot_time) 
WHERE status IN ('requested', 'confirmed');

-- Index on student_id to quickly query a student's active bookings
CREATE INDEX IF NOT EXISTS idx_counselling_student_date 
ON public.counselling_bookings (student_id, booking_date);

-- Blocked slots table for administrative control
CREATE TABLE IF NOT EXISTS public.counselling_blocked_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    slot_time VARCHAR(50),
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_counselling_blocked_date 
ON public.counselling_blocked_slots (date);

NOTIFY pgrst, 'reload schema';

