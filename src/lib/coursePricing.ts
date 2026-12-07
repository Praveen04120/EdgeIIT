import { unstable_cache } from "next/cache";
import { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "./supabaseServer";

export interface CoursePricingInfo {
  courseId: string;
  courseCode: string;
  courseName: string;
  actualPrice: number;      // e.g. 1000
  discountedPrice: number;  // e.g. 800
  hasDiscount: boolean;     // discountedPrice < actualPrice
  courseDiscount: number;   // actualPrice - discountedPrice (e.g. 200)
  sellingPrice: number;     // effective price before coupon (e.g. 800)
}

export interface StackedPricingBreakdown {
  actualPrice: number;
  discountedPrice: number;
  courseDiscount: number;
  couponDiscount: number;
  finalPrice: number;
  totalDiscount: number;
  hasDiscount: boolean;
}

const DEFAULT_COURSE_PRICE = 750;
const PRICING_MEMORY_TTL_MS = 3000;

// Process-level capability & short-lived pricing memoization to eliminate repeated 42703 schema-probe roundtrips
let coursesHasPricingColumns: boolean | null = null;
let memoryPricingSnapshot: { data: Record<string, CoursePricingInfo>; expiresAt: number } | null = null;

export function invalidateCoursePricingCache(): void {
  memoryPricingSnapshot = null;
}

/**
 * Normalizes program string (e.g. "jee-11", "JEE_11", "JEE 11") to standard uppercase code
 */
export function normalizeCourseCode(identifier: string): string {
  const clean = (identifier || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (clean.includes("JEE") && clean.includes("11")) return "JEE_11";
  if (clean.includes("JEE") && clean.includes("12")) return "JEE_12";
  if (clean.includes("JEE") && clean.includes("DROPPER")) return "JEE_DROPPER";
  if (clean.includes("NEET") && clean.includes("11")) return "NEET_11";
  if (clean.includes("NEET") && clean.includes("12")) return "NEET_12";
  if (clean.includes("NEET") && clean.includes("DROPPER")) return "NEET_DROPPER";
  return clean || "JEE_11";
}

/**
 * Calculates stacked pricing according to EdgeIIT Module 4 specification:
 * - Actual Price: e.g. ₹1,000
 * - Discounted Price: e.g. ₹800
 * - Course Discount: ₹200
 * - Coupon Discount: applies ON TOP of discounted course price (e.g. ₹500)
 * - Final Payable Amount: ₹300
 * - Total Discount: ₹700 (cannot exceed Actual Price, payable cannot be negative)
 */
export function calculateStackedPricing(
  actualPriceInput: number,
  discountedPriceInput?: number | null,
  couponDiscountInput: number = 0
): StackedPricingBreakdown {
  const actualPrice = Math.max(0, Math.round(Number(actualPriceInput) || DEFAULT_COURSE_PRICE));

  const hasConfiguredDiscount =
    discountedPriceInput !== null &&
    discountedPriceInput !== undefined &&
    !isNaN(Number(discountedPriceInput)) &&
    Number(discountedPriceInput) >= 0 &&
    Number(discountedPriceInput) < actualPrice;

  const discountedPrice = hasConfiguredDiscount
    ? Math.max(0, Math.round(Number(discountedPriceInput)))
    : actualPrice;

  const courseDiscount = Math.max(0, actualPrice - discountedPrice);
  const couponDiscount = Math.max(
    0,
    Math.min(discountedPrice, Math.round(Number(couponDiscountInput) || 0))
  );

  const finalPrice = Math.max(0, discountedPrice - couponDiscount);
  const totalDiscount = courseDiscount + couponDiscount;

  return {
    actualPrice,
    discountedPrice,
    courseDiscount,
    couponDiscount,
    finalPrice,
    totalDiscount,
    hasDiscount: hasConfiguredDiscount,
  };
}

/**
 * Fetches pricing for all active courses from Supabase.
 * Dual-storage support: checks public.courses table columns and admin_audit_logs fallback.
 */
export async function getAllCoursePricing(
  supabaseClient?: SupabaseClient
): Promise<Record<string, CoursePricingInfo>> {
  if (!supabaseClient && memoryPricingSnapshot && Date.now() < memoryPricingSnapshot.expiresAt) {
    return memoryPricingSnapshot.data;
  }

  const supabase = supabaseClient || getSupabaseServerClient();
  const pricingMap: Record<string, CoursePricingInfo> = {};

  const defaultCodes = ["JEE_11", "JEE_12", "JEE_DROPPER", "NEET_11", "NEET_12", "NEET_DROPPER"];
  defaultCodes.forEach((code) => {
    pricingMap[code] = {
      courseId: code,
      courseCode: code,
      courseName: code.replace("_", " "),
      actualPrice: DEFAULT_COURSE_PRICE,
      discountedPrice: DEFAULT_COURSE_PRICE,
      hasDiscount: false,
      courseDiscount: 0,
      sellingPrice: DEFAULT_COURSE_PRICE,
    };
  });

  if (!supabase) return pricingMap;

  try {
    const courseSelectCols =
      coursesHasPricingColumns === false
        ? "id, code, name"
        : "id, code, name, actual_price, discounted_price";

    // Run course metadata query & latest pricing audit logs concurrently
    const [coursesRes, auditRes] = await Promise.all([
      supabase.from("courses").select(courseSelectCols).eq("is_active", true),
      supabase
        .from("admin_audit_logs")
        .select("details, created_at")
        .eq("action", "UPDATE_COURSE_PRICING")
        .order("created_at", { ascending: false })
        .limit(60),
    ]);

    let courses: any[] | null = coursesRes.data as any[] | null;
    if (coursesRes.error && (coursesRes.error.code === "42703" || coursesRes.error.message?.includes("does not exist"))) {
      coursesHasPricingColumns = false;
      const fallbackCourses = await supabase
        .from("courses")
        .select("id, code, name")
        .eq("is_active", true);
      courses = fallbackCourses.data;
    } else if (!coursesRes.error && courseSelectCols.includes("actual_price")) {
      coursesHasPricingColumns = true;
    }

    if (courses && courses.length > 0) {
      courses.forEach((c) => {
        const normCode = normalizeCourseCode(c.code);
        const actual =
          typeof c.actual_price === "number" && c.actual_price >= 0
            ? c.actual_price
            : DEFAULT_COURSE_PRICE;
        const discounted =
          typeof c.discounted_price === "number" &&
            c.discounted_price >= 0 &&
            c.discounted_price <= actual
            ? c.discounted_price
            : actual;
        const hasDiscount = discounted < actual;

        pricingMap[normCode] = {
          courseId: c.id,
          courseCode: c.code,
          courseName: c.name,
          actualPrice: actual,
          discountedPrice: discounted,
          hasDiscount,
          courseDiscount: actual - discounted,
          sellingPrice: discounted,
        };
      });
    }

    const auditLogs = auditRes.data;
    if (auditLogs && auditLogs.length > 0) {
      const seenCourses = new Set<string>();
      for (const log of auditLogs) {
        const d = (log.details as Record<string, any>) || {};
        const code = d.course_code ? normalizeCourseCode(d.course_code) : "";
        if (code && !seenCourses.has(code)) {
          seenCourses.add(code);
          const actual =
            typeof d.actual_price === "number" && d.actual_price >= 0
              ? d.actual_price
              : DEFAULT_COURSE_PRICE;
          const discounted =
            typeof d.discounted_price === "number" &&
              d.discounted_price >= 0 &&
              d.discounted_price <= actual
              ? d.discounted_price
              : actual;
          const hasDiscount = discounted < actual;

          pricingMap[code] = {
            courseId: d.course_id || pricingMap[code]?.courseId || code,
            courseCode: code,
            courseName: pricingMap[code]?.courseName || code.replace("_", " "),
            actualPrice: actual,
            discountedPrice: discounted,
            hasDiscount,
            courseDiscount: actual - discounted,
            sellingPrice: discounted,
          };
        }
      }
    }

    if (!supabaseClient) {
      memoryPricingSnapshot = {
        data: pricingMap,
        expiresAt: Date.now() + PRICING_MEMORY_TTL_MS,
      };
    }
  } catch (err) {
    console.warn("[Course Pricing Query Warning]:", err);
  }

  return pricingMap;
}

/**
 * Cached server-side course pricing loader tagged with "course-pricing"
 * so Admin pricing updates immediately invalidate SSR/ISR cache via revalidateTag.
 */
export async function getCachedCoursePricing(): Promise<Record<string, CoursePricingInfo>> {
  try {
    const cachedLoader = unstable_cache(
      async () => getAllCoursePricing(),
      ["course-pricing"],
      { tags: ["course-pricing"], revalidate: 60 }
    );
    return await cachedLoader();
  } catch {
    // Fallback cleanly outside Next.js incremental cache context (e.g., unit tests / CLI scripts)
    return getAllCoursePricing();
  }
}

/**
 * Formats pricing info from getAllCoursePricing/getCachedCoursePricing for PublicBatchCard.
 */
export function toBatchCardPricing(
  pricingMap: Record<string, CoursePricingInfo>,
  courseKey: string
): { actualPrice: number; discountedPrice: number; discountPercent: number } | null {
  const norm = normalizeCourseCode(courseKey);
  const info = pricingMap[norm];
  if (!info) return null;
  const discountPercent =
    info.hasDiscount && info.actualPrice > 0
      ? Math.round(((info.actualPrice - info.discountedPrice) / info.actualPrice) * 100)
      : 0;
  return {
    actualPrice: info.actualPrice,
    discountedPrice: info.discountedPrice,
    discountPercent,
  };
}

/**
 * Resolves pricing for a specific course or program identifier.
 */
export async function getCoursePricingForProgram(
  programIdentifier: string,
  supabaseClient?: SupabaseClient
): Promise<CoursePricingInfo> {
  const normCode = normalizeCourseCode(programIdentifier);
  const allPricing = await getAllCoursePricing(supabaseClient);
  return (
    allPricing[normCode] || {
      courseId: normCode,
      courseCode: normCode,
      courseName: normCode.replace("_", " "),
      actualPrice: DEFAULT_COURSE_PRICE,
      discountedPrice: DEFAULT_COURSE_PRICE,
      hasDiscount: false,
      courseDiscount: 0,
      sellingPrice: DEFAULT_COURSE_PRICE,
    }
  );
}

/**
 * Updates course pricing in Supabase.
 * Enforces server-side validations:
 * - actualPrice >= 0
 * - discountedPrice >= 0
 * - discountedPrice <= actualPrice
 */
export async function updateCoursePricing(
  courseId: string,
  actualPriceInput: number,
  discountedPriceInput: number | null,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; pricing?: CoursePricingInfo; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database not configured." };
  }

  const actualPrice = Math.round(Number(actualPriceInput));
  if (isNaN(actualPrice) || actualPrice < 0) {
    return { success: false, error: "Actual price must be a valid non-negative number." };
  }

  let discountedPrice = actualPrice;
  if (discountedPriceInput !== null && discountedPriceInput !== undefined && !isNaN(Number(discountedPriceInput))) {
    const parsedDisc = Math.round(Number(discountedPriceInput));
    if (parsedDisc < 0) {
      return { success: false, error: "Discounted price cannot be negative." };
    }
    if (parsedDisc > actualPrice) {
      return { success: false, error: "Discounted price cannot exceed the actual price." };
    }
    discountedPrice = parsedDisc;
  }

  // 1. Fetch course details
  const { data: course, error: cErr } = await supabase
    .from("courses")
    .select("id, code, name")
    .eq("id", courseId)
    .single();

  if (cErr || !course) {
    return { success: false, error: "Course record not found." };
  }

  const now = new Date().toISOString();

  // 2. Try updating columns on courses table only when supported by schema
  if (coursesHasPricingColumns !== false) {
    try {
      const { error: updateErr } = await supabase
        .from("courses")
        .update({
          actual_price: actualPrice,
          discounted_price: discountedPrice,
          updated_at: now,
        })
        .eq("id", courseId);
      if (updateErr && updateErr.code === "42703") {
        coursesHasPricingColumns = false;
      }
    } catch (err) {
      console.warn("[Course Pricing Update Table Warning]:", err);
    }
  }

  // 3. Record in admin_audit_logs for permanent traceability
  await supabase.from("admin_audit_logs").insert({
    action: "UPDATE_COURSE_PRICING",
    entity_type: "courses",
    entity_id: courseId,
    details: {
      course_id: courseId,
      course_code: course.code,
      course_name: course.name,
      actual_price: actualPrice,
      discounted_price: discountedPrice,
      has_discount: discountedPrice < actualPrice,
      updated_at: now,
    },
  });

  invalidateCoursePricingCache();

  const hasDiscount = discountedPrice < actualPrice;
  const pricing: CoursePricingInfo = {
    courseId: course.id,
    courseCode: course.code,
    courseName: course.name,
    actualPrice,
    discountedPrice,
    hasDiscount,
    courseDiscount: actualPrice - discountedPrice,
    sellingPrice: discountedPrice,
  };

  return { success: true, pricing };
}
