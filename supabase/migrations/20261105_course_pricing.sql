-- Migration: Add actual_price and discounted_price to courses table
ALTER TABLE public.courses
ADD COLUMN IF NOT EXISTS actual_price INT DEFAULT 750,
ADD COLUMN IF NOT EXISTS discounted_price INT DEFAULT 750;

-- Ensure constraint that discounted_price <= actual_price when discounted_price is not null
ALTER TABLE public.courses
DROP CONSTRAINT IF EXISTS chk_course_prices;

ALTER TABLE public.courses
ADD CONSTRAINT chk_course_prices CHECK (
  actual_price >= 0 AND (discounted_price IS NULL OR (discounted_price >= 0 AND discounted_price <= actual_price))
);

NOTIFY pgrst, 'reload schema';
