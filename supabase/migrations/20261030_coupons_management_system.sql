-- ==============================================================================
-- EdgeIIT — Complete Coupon Code Management System Migration
-- ==============================================================================
-- Defines:
-- 1. coupons table (fixed rupee discount, applicable batches, capacity limits, validity)
-- 2. coupon_redemptions table (payment linkage, snapshot amounts, audit history)
-- 3. Atomic redemption RPC (FOR UPDATE row lock, concurrency guard, idempotency)
-- 4. Strict Row Level Security (RLS) policies
-- ==============================================================================

-- 1. Create coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL,
    discount_amount INTEGER NOT NULL CHECK (discount_amount > 0 AND discount_amount <= 750),
    applicable_batch_ids TEXT[] NOT NULL DEFAULT '{}',
    max_redemptions INTEGER CHECK (max_redemptions IS NULL OR max_redemptions > 0),
    successful_redemptions INTEGER NOT NULL DEFAULT 0 CHECK (successful_redemptions >= 0),
    starts_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_coupon_validity CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at >= starts_at)
);

-- Case-insensitive unique index on coupon code
CREATE UNIQUE INDEX IF NOT EXISTS idx_coupons_code_unique ON public.coupons (UPPER(code));
CREATE INDEX IF NOT EXISTS idx_coupons_is_active ON public.coupons (is_active);
CREATE INDEX IF NOT EXISTS idx_coupons_expires_at ON public.coupons (expires_at);

-- 2. Create coupon_redemptions table
CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
    coupon_code_snapshot VARCHAR(50) NOT NULL,
    student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
    batch_id UUID REFERENCES public.batches(id) ON DELETE RESTRICT,
    razorpay_order_id VARCHAR(100) NOT NULL,
    razorpay_payment_id VARCHAR(100) NOT NULL,
    original_amount INTEGER NOT NULL DEFAULT 750,
    discount_amount INTEGER NOT NULL,
    final_amount INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'verified',
    redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unique index ensuring a Razorpay Payment ID can only redeem a coupon ONCE
CREATE UNIQUE INDEX IF NOT EXISTS idx_coupon_redemptions_payment_unique 
    ON public.coupon_redemptions (razorpay_payment_id);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon_id 
    ON public.coupon_redemptions (coupon_id);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_order_id 
    ON public.coupon_redemptions (razorpay_order_id);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_student_id 
    ON public.coupon_redemptions (student_id);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_redeemed_at 
    ON public.coupon_redemptions (redeemed_at DESC);

-- 3. Concurrency-Safe Atomic Redemption Function
CREATE OR REPLACE FUNCTION public.redeem_coupon_atomic(
    p_coupon_id UUID,
    p_coupon_code_snapshot VARCHAR,
    p_batch_id UUID,
    p_razorpay_order_id VARCHAR,
    p_razorpay_payment_id VARCHAR,
    p_original_amount INTEGER,
    p_discount_amount INTEGER,
    p_final_amount INTEGER,
    p_student_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_coupon RECORD;
    v_existing_redemption UUID;
    v_new_redemption_id UUID;
BEGIN
    -- 1. Idempotency Check: Check if this payment ID has already redeemed
    SELECT id INTO v_existing_redemption
    FROM public.coupon_redemptions
    WHERE razorpay_payment_id = p_razorpay_payment_id;

    IF v_existing_redemption IS NOT NULL THEN
        RETURN jsonb_build_object(
            'success', TRUE,
            'already_redeemed', TRUE,
            'redemption_id', v_existing_redemption
        );
    END IF;

    -- 2. Lock coupon row for update to eliminate race conditions
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE id = p_coupon_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Coupon not found in database');
    END IF;

    -- 3. Check active state
    IF NOT v_coupon.is_active THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Coupon is currently inactive');
    END IF;

    -- 4. Check validity dates against server time
    IF v_coupon.starts_at IS NOT NULL AND NOW() < v_coupon.starts_at THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Coupon validity has not started yet');
    END IF;

    IF v_coupon.expires_at IS NOT NULL AND NOW() > v_coupon.expires_at THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Coupon has expired');
    END IF;

    -- 5. Enforce strict capacity limit
    IF v_coupon.max_redemptions IS NOT NULL AND v_coupon.successful_redemptions >= v_coupon.max_redemptions THEN
        RETURN jsonb_build_object('success', FALSE, 'error', 'Coupon redemption limit has been exhausted');
    END IF;

    -- 6. Insert verified redemption record
    INSERT INTO public.coupon_redemptions (
        coupon_id,
        coupon_code_snapshot,
        student_id,
        batch_id,
        razorpay_order_id,
        razorpay_payment_id,
        original_amount,
        discount_amount,
        final_amount,
        status,
        redeemed_at
    ) VALUES (
        p_coupon_id,
        p_coupon_code_snapshot,
        p_student_id,
        p_batch_id,
        p_razorpay_order_id,
        p_razorpay_payment_id,
        p_original_amount,
        p_discount_amount,
        p_final_amount,
        'verified',
        NOW()
    )
    RETURNING id INTO v_new_redemption_id;

    -- 7. Atomically increment successful redemptions counter
    UPDATE public.coupons
    SET successful_redemptions = successful_redemptions + 1,
        updated_at = NOW()
    WHERE id = p_coupon_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'already_redeemed', FALSE,
        'redemption_id', v_new_redemption_id
    );
END;
$$;

-- 4. Strict Row Level Security Policies
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;

-- Block anonymous public access (all coupon CRUD must be done via authenticated server routes)
DROP POLICY IF EXISTS "Deny public direct access to coupons" ON public.coupons;
CREATE POLICY "Deny public direct access to coupons" ON public.coupons
    FOR ALL TO anon USING (FALSE);

DROP POLICY IF EXISTS "Deny public direct access to coupon_redemptions" ON public.coupon_redemptions;
CREATE POLICY "Deny public direct access to coupon_redemptions" ON public.coupon_redemptions
    FOR ALL TO anon USING (FALSE);
