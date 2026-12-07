import { getSupabaseServerClient } from "./supabaseServer";
import { COURSE_PRICE_INR, resolveCourseCatalogItem, CourseCatalogItem } from "./razorpay";
import {
  getCoursePricingForProgram,
  calculateStackedPricing,
  getAllCoursePricing,
  normalizeCourseCode,
} from "./coursePricing";
import { SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { NextRequest } from "next/server";

export interface Coupon {
  id: string;
  code: string;
  discount_amount: number; // in INR rupees, e.g. 500
  applicable_batch_ids: string[]; // UUIDs of batches
  max_redemptions: number | null; // null = unlimited
  successful_redemptions: number;
  starts_at: string | null; // ISO timestamp
  expires_at: string | null; // ISO timestamp
  is_active: boolean;
  is_archived?: boolean;
  archived_at?: string | null;
  description?: string | null;
  created_at: string;
  updated_at: string;
  // Referral Portal Extension Fields
  referral_portal_enabled?: boolean;
  referral_password_hash?: string | null;
  partner_name?: string | null;
  referral_status?: "CONFIGURED" | "DISABLED" | "NOT_CONFIGURED";
}

export interface CouponRedemption {
  id: string;
  coupon_id: string;
  coupon_code_snapshot: string;
  student_id: string | null;
  student_name?: string | null;
  student_email?: string | null;
  student_phone?: string | null;
  batch_id: string;
  batch_name?: string | null;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  original_amount: number;
  discount_amount: number;
  final_amount: number;
  status: string;
  redeemed_at: string;
  created_at: string;
}

export interface CouponValidationResult {
  valid: boolean;
  error?: string;
  coupon?: Coupon;
  originalPrice: number;
  discountedPrice?: number;
  courseDiscount?: number;
  discountAmount: number;
  discountPercentage: number;
  finalPrice: number;
  totalDiscount?: number;
  hasCourseDiscount?: boolean;
  batchId?: string;
  batchName?: string;
  message?: string;
}

export const STANDARD_BATCH_MAP: Record<string, string> = {
  "JEE 11": "de27e341-a767-4dd3-bc04-2777871e8f72",
  "JEE 12": "7eb7d835-5621-4080-952a-91f7d437df72",
  "JEE Dropper": "9888dccd-356b-44af-b5ea-1c01bfa40797",
  "NEET 11": "c5adffd4-3d3e-49ae-b46f-7eb81e743def",
  "NEET 12": "4b07ba3f-31a7-4114-8584-241bd27c00c1",
  "NEET Dropper": "3361f37f-8957-450b-a9ab-a4be654bcb50",
};

/**
 * Calculates discount amount, percentage, and final price accurately
 */
export function calculateDiscount(
  originalPrice: number,
  discountAmount: number
): {
  discountAmount: number;
  discountPercentage: number;
  finalPrice: number;
  finalPricePaise: number;
} {
  const safeDiscount = Math.max(0, Math.min(originalPrice, Math.floor(discountAmount)));
  const percentage = Math.round(((safeDiscount / originalPrice) * 100) * 100) / 100;
  const finalPrice = Math.max(0, originalPrice - safeDiscount);
  const finalPricePaise = finalPrice * 100;

  return {
    discountAmount: safeDiscount,
    discountPercentage: percentage,
    finalPrice,
    finalPricePaise,
  };
}

/**
 * Hashes a referral portal password securely using Node.js crypto.scryptSync
 */
export function hashReferralPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Verifies a candidate password against the stored salt:hash using crypto.timingSafeEqual
 */
export function verifyReferralPassword(candidate: string, storedHash?: string | null): boolean {
  if (!storedHash || typeof storedHash !== "string" || !candidate) {
    return false;
  }
  try {
    const [salt, key] = storedHash.split(":");
    if (!salt || !key) return false;
    const keyBuffer = Buffer.from(key, "hex");
    const derivedBuffer = crypto.scryptSync(candidate, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
  } catch {
    return false;
  }
}

export const REFERRAL_COOKIE_NAME = "edgeiit_referral_session";
export const REFERRAL_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface ReferralSessionPayload {
  role: "referral_partner";
  couponId: string;
  couponCode: string;
  partnerName?: string | null;
  iat: number;
  exp: number;
  nonce?: string;
}

export function createReferralSessionToken(data: {
  couponId: string;
  couponCode: string;
  partnerName?: string | null;
}): string {
  const secret = process.env.STUDENT_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "edgeiit_referral_secret_fallback_key";
  const now = Math.floor(Date.now() / 1000);
  const payload: ReferralSessionPayload = {
    role: "referral_partner",
    couponId: data.couponId,
    couponCode: data.couponCode.trim().toUpperCase(),
    partnerName: data.partnerName || null,
    iat: now,
    exp: now + REFERRAL_SESSION_MAX_AGE_SECONDS,
    nonce: crypto.randomBytes(8).toString("hex"),
  };
  const payloadJson = JSON.stringify(payload);
  const payloadB64 = Buffer.from(payloadJson).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");
  return `${payloadB64}.${signature}`;
}

export function verifyReferralSessionToken(token?: string | null): {
  isValid: boolean;
  payload?: ReferralSessionPayload;
  error?: string;
} {
  if (!token || typeof token !== "string") {
    return { isValid: false, error: "Missing session token." };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { isValid: false, error: "Invalid token structure." };
  }
  const [payloadB64, signature] = parts;
  const secret = process.env.STUDENT_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "edgeiit_referral_secret_fallback_key";
  const expectedSignature = crypto.createHmac("sha256", secret).update(payloadB64).digest("base64url");

  const sigBuf = Buffer.from(signature);
  const expSigBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expSigBuf.length || !crypto.timingSafeEqual(sigBuf, expSigBuf)) {
    return { isValid: false, error: "Invalid session signature." };
  }

  try {
    const jsonStr = Buffer.from(payloadB64, "base64url").toString("utf8");
    const payload = JSON.parse(jsonStr) as ReferralSessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) {
      return { isValid: false, error: "Session has expired." };
    }
    if (payload.role !== "referral_partner" || !payload.couponCode) {
      return { isValid: false, error: "Invalid session identity." };
    }
    return { isValid: true, payload };
  } catch {
    return { isValid: false, error: "Failed to parse session token." };
  }
}

// In-memory rate limiter for referral login
interface ReferralRateLimitRecord {
  attempts: number;
  lastAttempt: number;
  lockedUntil: number;
}

const referralRateLimitMap = new Map<string, ReferralRateLimitRecord>();
const MAX_REFERRAL_ATTEMPTS = 5;
const REFERRAL_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export function checkReferralRateLimit(ip: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const record = referralRateLimitMap.get(ip);
  if (!record) return { allowed: true };

  if (record.lockedUntil && now < record.lockedUntil) {
    const waitSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, waitSeconds };
  }

  if (record.lockedUntil && now >= record.lockedUntil) {
    referralRateLimitMap.delete(ip);
    return { allowed: true };
  }

  return { allowed: true };
}

export function recordReferralFailedAttempt(ip: string): void {
  const now = Date.now();
  const record = referralRateLimitMap.get(ip) || { attempts: 0, lastAttempt: now, lockedUntil: 0 };
  record.attempts += 1;
  record.lastAttempt = now;

  if (record.attempts >= MAX_REFERRAL_ATTEMPTS) {
    record.lockedUntil = now + REFERRAL_LOCKOUT_MS;
  }

  referralRateLimitMap.set(ip, record);
}

export function resetReferralRateLimit(ip: string): void {
  referralRateLimitMap.delete(ip);
}

/**
 * Server-side session verification helper for referral endpoints
 */
export async function getAuthenticatedReferralSession(request: NextRequest): Promise<{
  authenticated: boolean;
  coupon?: Coupon;
  couponCode?: string;
  partnerName?: string | null;
  error?: string;
}> {
  const token = request.cookies.get(REFERRAL_COOKIE_NAME)?.value;
  const verified = verifyReferralSessionToken(token);
  if (!verified.isValid || !verified.payload) {
    return { authenticated: false, error: verified.error || "Unauthenticated session." };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { authenticated: false, error: "Database offline. Please try again." };
  }

  const allCoupons = await fetchCouponsFromDb(supabase);
  const targetCode = verified.payload.couponCode.toUpperCase();
  const coupon = allCoupons.find((c) => c.code.toUpperCase() === targetCode);

  if (!coupon) {
    return { authenticated: false, error: "Referral account no longer exists." };
  }

  if (!coupon.referral_portal_enabled) {
    return { authenticated: false, error: "Referral Code Tracking Portal access is disabled for this account." };
  }

  return {
    authenticated: true,
    coupon,
    couponCode: coupon.code,
    partnerName: coupon.partner_name || verified.payload.partnerName || null,
  };
}

const storageModeCache = new WeakMap<
  SupabaseClient,
  { mode: "coupons_table" | "audit_table"; expiresAt: number }
>();

/**
 * Detects whether the dedicated `public.coupons` table exists in Supabase schema cache
 * or whether `public.admin_audit_logs` is used as the persistent Supabase storage table.
 * Memoized per client instance for 5 minutes to eliminate repeated PGRST205 probe latency.
 */
async function getStorageMode(supabase: SupabaseClient): Promise<"coupons_table" | "audit_table"> {
  const cached = storageModeCache.get(supabase);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.mode;
  }

  let detected: "coupons_table" | "audit_table" = "audit_table";
  try {
    const { error } = await supabase.from("coupons").select("id").limit(1);
    if (!error) {
      detected = "coupons_table";
    }
  } catch {
    // Schema cache lookup returned PGRST205 or table does not exist
  }

  storageModeCache.set(supabase, {
    mode: detected,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  return detected;
}

/**
 * Fetches all coupons directly from the real Supabase database
 */
async function fetchCouponsFromDb(
  supabase: SupabaseClient,
  includeArchived = false
): Promise<Coupon[]> {
  const mode = await getStorageMode(supabase);
  if (mode === "coupons_table") {
    const { data, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("[Supabase coupons select error]:", error);
      throw new Error(error.message);
    }
    return ((data as Coupon[]) || [])
      .filter((c) => includeArchived || !c.is_archived)
      .map((c) => {
        const isPortalEnabled = Boolean(c.referral_portal_enabled);
        const hasPassword = Boolean(c.referral_password_hash);
        const referralStatus: "CONFIGURED" | "DISABLED" | "NOT_CONFIGURED" =
          hasPassword && isPortalEnabled
            ? "CONFIGURED"
            : hasPassword && !isPortalEnabled
            ? "DISABLED"
            : "NOT_CONFIGURED";

        return {
          ...c,
          is_archived: Boolean(c.is_archived),
          archived_at: c.archived_at || null,
          referral_portal_enabled: isPortalEnabled,
          referral_password_hash: c.referral_password_hash || null,
          partner_name: c.partner_name || null,
          referral_status: referralStatus,
        };
      });
  }

  // audit_table mode in Supabase
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select("action, entity_id, details, created_at")
    .eq("entity_type", "coupons")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[Supabase admin_audit_logs coupons select error]:", error);
    throw new Error(error.message);
  }

  const couponMap = new Map<string, Coupon>();
  const seenCodes = new Set<string>();
  for (const row of data || []) {
    let raw = row.details;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        continue;
      }
    }
    if (!raw || typeof raw !== "object") continue;
    const c = raw as Coupon;
    if (!c.code || !c.id) continue;
    const normalizedCode = c.code.trim().toUpperCase();
    if (seenCodes.has(normalizedCode)) continue;
    seenCodes.add(normalizedCode);

    const isArchived = row.action === "COUPON_ARCHIVED" || Boolean(c.is_archived);
    if (!includeArchived && isArchived) {
      continue;
    }

    const isPortalEnabled = Boolean(c.referral_portal_enabled);
    const hasPassword = Boolean(c.referral_password_hash);
    const referralStatus: "CONFIGURED" | "DISABLED" | "NOT_CONFIGURED" =
      hasPassword && isPortalEnabled
        ? "CONFIGURED"
        : hasPassword && !isPortalEnabled
        ? "DISABLED"
        : "NOT_CONFIGURED";

    couponMap.set(normalizedCode, {
      id: c.id,
      code: normalizedCode,
      discount_amount: Number(c.discount_amount) || 0,
      applicable_batch_ids: Array.isArray(c.applicable_batch_ids) ? c.applicable_batch_ids : [],
      max_redemptions:
        c.max_redemptions !== undefined && c.max_redemptions !== null && (c.max_redemptions as any) !== ""
          ? Number(c.max_redemptions)
          : null,
      successful_redemptions: Number(c.successful_redemptions || 0),
      starts_at: c.starts_at || null,
      expires_at: c.expires_at || null,
      is_active: isArchived ? false : Boolean(c.is_active),
      is_archived: isArchived,
      archived_at: c.archived_at || null,
      description: c.description || null,
      created_at: c.created_at || row.created_at || new Date().toISOString(),
      updated_at: c.updated_at || row.created_at || new Date().toISOString(),
      referral_portal_enabled: isPortalEnabled,
      referral_password_hash: c.referral_password_hash || null,
      partner_name: c.partner_name || null,
      referral_status: referralStatus,
    });
  }

  return Array.from(couponMap.values());
}

/**
 * Fetches all coupon redemptions directly from the real Supabase database
 */
async function fetchRedemptionsFromDb(
  supabase: SupabaseClient,
  couponIdOrCode?: string
): Promise<CouponRedemption[]> {
  const mode = await getStorageMode(supabase);
  if (mode === "coupons_table") {
    let query = supabase.from("coupon_redemptions").select("*");
    if (couponIdOrCode) {
      const clean = couponIdOrCode.toUpperCase();
      query = query.or(`coupon_id.eq.${couponIdOrCode},coupon_code_snapshot.eq.${clean}`);
    }
    const { data, error } = await query.order("redeemed_at", { ascending: false });
    if (error) {
      console.error("[Supabase coupon_redemptions select error]:", error);
      throw new Error(error.message);
    }
    return (data as CouponRedemption[]) || [];
  }

  // audit_table mode in Supabase
  let query = supabase
    .from("admin_audit_logs")
    .select("entity_id, details, created_at")
    .eq("entity_type", "coupon_redemptions");

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) {
    console.error("[Supabase admin_audit_logs redemptions select error]:", error);
    throw new Error(error.message);
  }

  let list = (data || []).map((row) => row.details as CouponRedemption);
  if (couponIdOrCode) {
    const clean = couponIdOrCode.trim().toUpperCase();
    list = list.filter(
      (r) =>
        r &&
        (r.coupon_id === couponIdOrCode ||
          (r.coupon_code_snapshot && r.coupon_code_snapshot.trim().toUpperCase() === clean))
    );
  }
  return list;
}

/**
 * Validates a coupon code against a specific program/batch on the backend
 */
export async function validateCoupon(
  code: string,
  programIdentifier: string
): Promise<CouponValidationResult> {
  const cleanCode = (code || "").trim().toUpperCase();

  if (!cleanCode) {
    return {
      valid: false,
      error: "Please enter a coupon code.",
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  const courseItem = resolveCourseCatalogItem(programIdentifier);
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return {
      valid: false,
      error: "Database configuration error. Please contact EdgeIIT support.",
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  const now = new Date();

  // Resolve target batch, live course pricing, and coupon catalog in parallel
  let targetBatchId = STANDARD_BATCH_MAP[courseItem.batchName] || "";
  let targetBatchName = courseItem.batchName;

  let coursePricing = {
    actualPrice: COURSE_PRICE_INR,
    discountedPrice: COURSE_PRICE_INR,
    hasDiscount: false,
    courseDiscount: 0,
    sellingPrice: COURSE_PRICE_INR,
  };

  let coupon: Coupon | null = null;
  let couponFetchErr: Error | null = null;

  const [pricingRes, batchRes, couponsRes] = await Promise.all([
    getCoursePricingForProgram(programIdentifier, supabase).catch((pricingErr) => {
      console.warn("[Course Pricing Resolution Warning]:", pricingErr);
      return null;
    }),
    supabase
      .from("batches")
      .select("id, name")
      .eq("name", courseItem.batchName)
      .eq("is_active", true)
      .maybeSingle()
      .then(
        (res) => res,
        (err) => {
          console.warn("[Coupon Batch Lookup Warning]:", err);
          return { data: null, error: err };
        }
      ),
    fetchCouponsFromDb(supabase).catch((err) => {
      couponFetchErr = err instanceof Error ? err : new Error("Unknown error");
      return null;
    }),
  ]);

  if (pricingRes) {
    coursePricing = pricingRes;
  }

  if (batchRes?.data?.id) {
    targetBatchId = batchRes.data.id;
    targetBatchName = batchRes.data.name;
  }

  if (couponFetchErr || !couponsRes) {
    return {
      valid: false,
      error: "Database query failed: " + ((couponFetchErr as Error | null)?.message || "Unknown error"),
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  coupon = couponsRes.find((c) => c.code.trim().toUpperCase() === cleanCode) || null;

  // 3. Validation checks
  if (!coupon) {
    return {
      valid: false,
      error: `Coupon '${cleanCode}' is invalid or does not exist.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  if (!coupon.is_active) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' is currently disabled.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  if (coupon.starts_at && now < new Date(coupon.starts_at)) {
    const startDate = new Date(coupon.starts_at).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    return {
      valid: false,
      error: `Coupon '${coupon.code}' will become active on ${startDate}.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  if (coupon.expires_at && now > new Date(coupon.expires_at)) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' has expired.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  // Enforce usage capacity limit
  if (
    coupon.max_redemptions !== null &&
    coupon.successful_redemptions >= coupon.max_redemptions
  ) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' usage limit has been reached.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  // Enforce batch applicability
  if (
    coupon.applicable_batch_ids &&
    coupon.applicable_batch_ids.length > 0 &&
    targetBatchId &&
    !coupon.applicable_batch_ids.includes(targetBatchId)
  ) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' is not applicable to ${courseItem.name}.`,
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  // 7. Verify that the fixed coupon discount is strictly less than the current selling price
  // Per Module 1.6: The discount must be strictly lower than the current selling price.
  // Zero or negative payable amounts are strictly forbidden under this rule.
  if (coupon.discount_amount >= coursePricing.sellingPrice) {
    return {
      valid: false,
      error: "Coupon discount is not lower than the current course price.",
      originalPrice: coursePricing.actualPrice,
      discountedPrice: coursePricing.discountedPrice,
      courseDiscount: coursePricing.courseDiscount,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: coursePricing.sellingPrice,
      totalDiscount: coursePricing.courseDiscount,
      hasCourseDiscount: coursePricing.hasDiscount,
    };
  }

  // Calculate pricing breakdown with stacking
  const stacked = calculateStackedPricing(
    coursePricing.actualPrice,
    coursePricing.discountedPrice,
    coupon.discount_amount
  );

  return {
    valid: true,
    coupon,
    originalPrice: stacked.actualPrice,
    discountedPrice: stacked.discountedPrice,
    courseDiscount: stacked.courseDiscount,
    discountAmount: stacked.couponDiscount,
    discountPercentage: Math.round(((stacked.totalDiscount / stacked.actualPrice) * 100) * 100) / 100,
    finalPrice: stacked.finalPrice,
    totalDiscount: stacked.totalDiscount,
    hasCourseDiscount: stacked.hasDiscount,
    batchId: targetBatchId,
    batchName: targetBatchName,
    message: `Coupon applied successfully! You saved ₹${stacked.couponDiscount}. Total savings: ₹${stacked.totalDiscount}.`,
  };
}

/**
 * Atomically records a successful coupon redemption upon verified payment.
 * Ensures strict idempotency: duplicate deliveries of the same payment ID
 * will never increment redemptions twice.
 */
export async function recordCouponRedemption(params: {
  couponId?: string;
  couponCode?: string;
  batchId?: string;
  orderId?: string;
  razorpayOrderId?: string;
  paymentId?: string;
  razorpayPaymentId?: string;
  originalAmount?: number;
  originalAmountPaise?: number;
  discountAmount?: number;
  discountAmountPaise?: number;
  finalAmount?: number;
  finalAmountPaise?: number;
  studentId?: string;
  studentName?: string;
  studentEmail?: string;
}): Promise<{ success: boolean; alreadyRedeemed: boolean; error?: string }> {
  const couponId = params.couponId || "";
  const couponCode = (params.couponCode || "").trim().toUpperCase();
  const batchId = params.batchId || "00000000-0000-0000-0000-000000000000";
  const orderId = params.razorpayOrderId || params.orderId || "";
  const paymentId = params.razorpayPaymentId || params.paymentId || "";
  const originalAmount = typeof params.originalAmountPaise === "number" ? Math.round(params.originalAmountPaise / 100) : (params.originalAmount ?? ((params.finalAmount ?? 0) + (params.discountAmount ?? 0)));
  const discountAmount = typeof params.discountAmountPaise === "number" ? Math.round(params.discountAmountPaise / 100) : (params.discountAmount ?? 0);
  const finalAmount = typeof params.finalAmountPaise === "number" ? Math.round(params.finalAmountPaise / 100) : (params.finalAmount ?? (originalAmount - discountAmount));
  const studentId = params.studentId || null;
  const studentName = params.studentName || null;
  const studentEmail = params.studentEmail || null;

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { success: false, alreadyRedeemed: false, error: "Database client unavailable." };
  }

  const mode = await getStorageMode(supabase);

  if (mode === "coupons_table") {
    try {
      // 1. Try atomic PostgreSQL RPC if available
      const { data: rpcData, error: rpcError } = await supabase.rpc("redeem_coupon_atomic", {
        p_coupon_id: couponId,
        p_coupon_code_snapshot: couponCode,
        p_batch_id: batchId,
        p_razorpay_order_id: orderId,
        p_razorpay_payment_id: paymentId,
        p_original_amount: originalAmount,
        p_discount_amount: discountAmount,
        p_final_amount: finalAmount,
        p_student_id: studentId,
      });

      if (!rpcError && rpcData) {
        return {
          success: Boolean(rpcData.success),
          alreadyRedeemed: Boolean(rpcData.already_redeemed),
          error: rpcData.error,
        };
      }

      // 2. Direct Supabase tables fallback
      const { data: existing } = await supabase
        .from("coupon_redemptions")
        .select("id")
        .eq("razorpay_payment_id", paymentId)
        .maybeSingle();

      if (existing) {
        return { success: true, alreadyRedeemed: true };
      }

      const { error: insErr } = await supabase.from("coupon_redemptions").insert({
        coupon_id: couponId,
        coupon_code_snapshot: couponCode,
        student_id: studentId,
        batch_id: batchId,
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        original_amount: originalAmount,
        discount_amount: discountAmount,
        final_amount: finalAmount,
        status: "verified",
        redeemed_at: new Date().toISOString(),
      });

      if (insErr) {
        return { success: false, alreadyRedeemed: false, error: insErr.message };
      }

      // Increment successful_redemptions
      const { data: cData } = await supabase
        .from("coupons")
        .select("successful_redemptions")
        .eq("id", couponId)
        .single();

      const currentCount = cData?.successful_redemptions || 0;
      await supabase
        .from("coupons")
        .update({
          successful_redemptions: currentCount + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", couponId);

      return { success: true, alreadyRedeemed: false };
    } catch (err: any) {
      return { success: false, alreadyRedeemed: false, error: err.message };
    }
  }

  // audit_table mode in Supabase (race-safe & filtered directly by payment ID)
  try {
    const { data: existingLogs } = await supabase
      .from("admin_audit_logs")
      .select("id, entity_id, details, created_at")
      .eq("entity_type", "coupon_redemptions")
      .filter("details->>razorpay_payment_id", "eq", paymentId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (existingLogs && existingLogs.length > 0) {
      return { success: true, alreadyRedeemed: true };
    }

    const redemptionId = "red_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const newRedemption: CouponRedemption = {
      id: redemptionId,
      coupon_id: couponId,
      coupon_code_snapshot: couponCode,
      student_id: studentId,
      student_name: studentName,
      student_email: studentEmail,
      batch_id: batchId,
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      original_amount: originalAmount,
      discount_amount: discountAmount,
      final_amount: finalAmount,
      status: "verified",
      redeemed_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    const { error: insErr } = await supabase.from("admin_audit_logs").insert({
      action: "COUPON_REDEEMED",
      entity_type: "coupon_redemptions",
      entity_id: redemptionId,
      details: newRedemption,
    });

    if (insErr) {
      return { success: false, alreadyRedeemed: false, error: insErr.message };
    }

    // Deterministic tie-breaker: if verify-payment & webhook raced concurrently, only the earliest row wins & increments
    const { data: postInsertRows } = await supabase
      .from("admin_audit_logs")
      .select("id, entity_id")
      .eq("entity_type", "coupon_redemptions")
      .filter("details->>razorpay_payment_id", "eq", paymentId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (postInsertRows && postInsertRows.length > 1 && postInsertRows[0].entity_id !== redemptionId) {
      // Lost concurrent race: clean up duplicate row and exit cleanly as already redeemed
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "coupon_redemptions")
        .eq("entity_id", redemptionId);
      return { success: true, alreadyRedeemed: true };
    }

    // Increment count on coupon record in Supabase
    let couponEntityId = couponId;
    if (!couponEntityId && couponCode) {
      const allCoupons = await fetchCouponsFromDb(supabase);
      const matched = allCoupons.find((c) => c.code.toUpperCase() === couponCode);
      if (matched) couponEntityId = matched.id;
    }

    const { data: cLog } = await supabase
      .from("admin_audit_logs")
      .select("id, entity_id, details")
      .eq("entity_type", "coupons")
      .or(`entity_id.eq.${couponEntityId || "none"},details->>code.eq.${couponCode || "none"}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (cLog?.details) {
      const cDetails = cLog.details as Coupon;
      const updatedDetails: Coupon = {
        ...cDetails,
        successful_redemptions: (Number(cDetails.successful_redemptions) || 0) + 1,
        updated_at: new Date().toISOString(),
      };

      await supabase
        .from("admin_audit_logs")
        .update({ details: updatedDetails })
        .eq("id", cLog.id);
    }

    return { success: true, alreadyRedeemed: false };
  } catch (err: any) {
    return { success: false, alreadyRedeemed: false, error: err.message };
  }
}

/**
 * Admin: Get all coupons with computed aggregate metrics and batch labels
 */
export async function getAdminCoupons(
  search = "",
  status = "all"
): Promise<{
  coupons: (Coupon & {
    applicableBatches: { id: string; name: string }[];
    statusLabel: "Active" | "Inactive" | "Expired";
    discountPercentage: number;
  })[];
  stats: {
    totalCoupons: number;
    activeCoupons: number;
    inactiveCoupons: number;
    expiredCoupons: number;
    totalRedemptions: number;
    totalDiscountGiven: number;
  };
  batches: {
    id: string;
    name: string;
    selling_price: number;
    actual_price: number;
    discounted_price: number;
  }[];
}> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase database client is not configured.");
  }

  // 1. Fetch batches and authentic dynamic course pricing from Supabase
  const allPricing = await getAllCoursePricing(supabase);
  let batchesList: {
    id: string;
    name: string;
    selling_price: number;
    actual_price: number;
    discounted_price: number;
  }[] = [];

  try {
    const { data: bData, error: bErr } = await supabase
      .from("batches")
      .select("id, name, course_id, courses(id, code, name, exam_category)")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (!bErr && bData && bData.length > 0) {
      batchesList = bData.map((b: any) => {
        const code = normalizeCourseCode(b.courses?.code || b.name);
        const priceInfo = allPricing[code];
        return {
          id: b.id,
          name: b.name,
          selling_price: priceInfo?.sellingPrice ?? 999,
          actual_price: priceInfo?.actualPrice ?? 1499,
          discounted_price: priceInfo?.discountedPrice ?? 999,
        };
      });
    }
  } catch (err) {
    console.warn("[Admin Batches Fetch Warning]:", err);
  }

  // 2. Fetch coupons directly from Supabase
  const rawCoupons = await fetchCouponsFromDb(supabase);

  const now = new Date();
  const batchMap = new Map(batchesList.map((b) => [b.id, b.name]));
  const batchPriceMap = new Map(batchesList.map((b) => [b.id, b.selling_price]));

  // Aggregate stats
  let totalCoupons = rawCoupons.length;
  let activeCoupons = 0;
  let inactiveCoupons = 0;
  let expiredCoupons = 0;
  let totalRedemptions = 0;
  let totalDiscountGiven = 0;

  const decorated = rawCoupons.map((c) => {
    const isExpired = c.expires_at ? now > new Date(c.expires_at) : false;
    let statusLabel: "Active" | "Inactive" | "Expired" = "Active";

    if (isExpired) {
      statusLabel = "Expired";
      expiredCoupons++;
    } else if (!c.is_active) {
      statusLabel = "Inactive";
      inactiveCoupons++;
    } else {
      statusLabel = "Active";
      activeCoupons++;
    }

    totalRedemptions += c.successful_redemptions || 0;
    totalDiscountGiven += (c.discount_amount || 0) * (c.successful_redemptions || 0);

    // Calculate percentage against minimum selling price of eligible batches
    const applicablePrices = (c.applicable_batch_ids || [])
      .map((id) => batchPriceMap.get(id))
      .filter((p): p is number => typeof p === "number" && p > 0);
    const refBatchPrice = applicablePrices.length > 0 ? Math.min(...applicablePrices) : 999;
    const discountPercentage = Math.round(((c.discount_amount / refBatchPrice) * 100) * 100) / 100;

    const applicableBatches = (c.applicable_batch_ids || []).map((id) => ({
      id,
      name: batchMap.get(id) || "Batch (" + id.substring(0, 6) + "…)",
    }));

    const sanitized: any = {
      ...c,
      applicableBatches,
      statusLabel,
      discountPercentage,
    };
    delete sanitized.referral_password_hash;
    return sanitized;
  });

  // Apply search & status filter
  let filtered = decorated;
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }

  if (status !== "all") {
    filtered = filtered.filter(
      (c) => c.statusLabel.toLowerCase() === status.toLowerCase()
    );
  }

  return {
    coupons: filtered,
    stats: {
      totalCoupons,
      activeCoupons,
      inactiveCoupons,
      expiredCoupons,
      totalRedemptions,
      totalDiscountGiven,
    },
    batches: batchesList,
  };
}

/**
 * Helper to fetch and calculate the minimum actual current selling price
 * across a list of selected batch IDs directly from the database.
 */
export async function getMinBatchSellingPrice(
  batchIds: string[],
  supabaseClient?: SupabaseClient
): Promise<{ minPrice: number | null; error?: string; prices: Record<string, number> }> {
  if (!batchIds || !Array.isArray(batchIds) || batchIds.length === 0) {
    return { minPrice: null, error: "Please select at least one applicable batch.", prices: {} };
  }

  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) {
    return { minPrice: null, error: "Database client is not configured.", prices: {} };
  }

  const allPricing = await getAllCoursePricing(supabase);
  const { data: batchesData, error: bErr } = await supabase
    .from("batches")
    .select("id, name, course_id, courses(id, code, name, exam_category)")
    .in("id", batchIds);

  if (bErr) {
    return { minPrice: null, error: "Failed to query batches from database: " + bErr.message, prices: {} };
  }

  const prices: Record<string, number> = {};
  const priceList: number[] = [];

  if (batchesData && batchesData.length > 0) {
    for (const b of batchesData as any[]) {
      const code = normalizeCourseCode(b.courses?.code || b.name);
      const priceInfo = allPricing[code];
      const sellingPrice = priceInfo?.sellingPrice ?? 999;
      prices[b.id] = sellingPrice;
      priceList.push(sellingPrice);
    }
  }

  // Also check if any batchId was not found in database batches (e.g. standard batch UUID fallback)
  for (const batchId of batchIds) {
    if (!prices[batchId]) {
      const stdName = Object.keys(STANDARD_BATCH_MAP).find((k) => STANDARD_BATCH_MAP[k] === batchId);
      if (stdName) {
        const code = normalizeCourseCode(stdName);
        const priceInfo = allPricing[code];
        const sellingPrice = priceInfo?.sellingPrice ?? 999;
        prices[batchId] = sellingPrice;
        priceList.push(sellingPrice);
      }
    }
  }

  if (priceList.length === 0) {
    return { minPrice: null, error: "Unable to resolve pricing for selected batches.", prices: {} };
  }

  const minPrice = Math.min(...priceList);
  return { minPrice, prices };
}

/**
 * Admin: Create a new coupon in Supabase
 */
export async function createCoupon(params: {
  code: string;
  discount_amount: number;
  applicable_batch_ids: string[];
  max_redemptions?: number | null;
  starts_at?: string | null;
  expires_at?: string | null;
  is_active?: boolean;
  description?: string | null;
  referral_portal_enabled?: boolean;
  referral_password_hash?: string | null;
  partner_name?: string | null;
}): Promise<{ success: boolean; coupon?: Coupon; error?: string }> {
  const code = (params.code || "").trim().toUpperCase();

  if (!code || code.length < 2) {
    return { success: false, error: "Coupon code must be at least 2 characters long." };
  }

  if (!/^[A-Z0-9_-]+$/.test(code)) {
    return {
      success: false,
      error: "Coupon code may only contain letters, numbers, hyphens, and underscores.",
    };
  }

  const discountAmount = Math.floor(params.discount_amount);
  if (isNaN(discountAmount) || discountAmount <= 0) {
    return { success: false, error: "Discount amount must be greater than ₹0." };
  }

  if (
    !params.applicable_batch_ids ||
    !Array.isArray(params.applicable_batch_ids) ||
    params.applicable_batch_ids.length === 0
  ) {
    return { success: false, error: "Please select at least one applicable batch." };
  }

  if (
    params.starts_at &&
    params.expires_at &&
    new Date(params.expires_at) < new Date(params.starts_at)
  ) {
    return { success: false, error: "Expiry date cannot be earlier than start date." };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Supabase database client is not configured." };
  }

  // Dynamic Batch Pricing Validation:
  // Validate that discount amount does not exceed the minimum current price of selected batches
  const { minPrice, error: priceErr } = await getMinBatchSellingPrice(
    params.applicable_batch_ids,
    supabase
  );

  if (priceErr || minPrice === null) {
    return { success: false, error: priceErr || "Unable to determine minimum price for selected batches." };
  }

  if (discountAmount > minPrice) {
    return {
      success: false,
      error: `The coupon discount cannot exceed the minimum current price of the selected batches (₹${minPrice}).`,
    };
  }

  const mode = await getStorageMode(supabase);

  // Check duplicate coupon code in Supabase (including archived financial codes)
  const allExisting = await fetchCouponsFromDb(supabase, true);
  const existingMatch = allExisting.find((c) => c.code.toUpperCase() === code);
  if (existingMatch) {
    if (existingMatch.is_archived) {
      return {
        success: false,
        error: `Coupon code '${code}' was previously archived with historical redemption records and cannot be reused. Please choose a different code.`,
      };
    }
    return { success: false, error: `Coupon code '${code}' already exists.` };
  }

  const couponId = "cpn_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const nowIso = new Date().toISOString();

  const isPortalEnabled = Boolean(params.referral_portal_enabled);
  const passHash = params.referral_password_hash || null;
  const partnerName = params.partner_name ? params.partner_name.trim() : null;

  const newCoupon: Coupon = {
    id: couponId,
    code,
    discount_amount: discountAmount,
    applicable_batch_ids: params.applicable_batch_ids,
    max_redemptions:
      typeof params.max_redemptions === "number" && params.max_redemptions > 0
        ? params.max_redemptions
        : null,
    successful_redemptions: 0,
    starts_at: params.starts_at || null,
    expires_at: params.expires_at || null,
    is_active: params.is_active !== undefined ? Boolean(params.is_active) : true,
    description: (params.description || "").trim() || null,
    referral_portal_enabled: isPortalEnabled,
    referral_password_hash: passHash,
    partner_name: partnerName,
    referral_status: passHash && isPortalEnabled ? "CONFIGURED" : passHash ? "DISABLED" : "NOT_CONFIGURED",
    created_at: nowIso,
    updated_at: nowIso,
  };

  if (mode === "coupons_table") {
    const { data: inserted, error: insertErr } = await supabase
      .from("coupons")
      .insert({
        code: newCoupon.code,
        discount_amount: newCoupon.discount_amount,
        applicable_batch_ids: newCoupon.applicable_batch_ids,
        max_redemptions: newCoupon.max_redemptions,
        successful_redemptions: 0,
        starts_at: newCoupon.starts_at,
        expires_at: newCoupon.expires_at,
        is_active: newCoupon.is_active,
        description: newCoupon.description,
      })
      .select("*")
      .single();

    if (insertErr || !inserted) {
      console.error("[Supabase coupons insert error]:", insertErr);
      return { success: false, error: insertErr?.message || "Database insert failed." };
    }

    const ret = { ...newCoupon, id: inserted.id };
    delete ret.referral_password_hash;
    return { success: true, coupon: ret };
  }

  // audit_table mode in Supabase
  const { data: inserted, error: insertErr } = await supabase
    .from("admin_audit_logs")
    .insert({
      action: newCoupon.is_active ? "COUPON_ACTIVE" : "COUPON_INACTIVE",
      entity_type: "coupons",
      entity_id: couponId,
      details: newCoupon,
    })
    .select()
    .single();

  if (insertErr || !inserted) {
    console.error("[Supabase admin_audit_logs insert error]:", insertErr);
    return { success: false, error: insertErr?.message || "Database insert failed." };
  }

  // 4. Strict Database Verification: Confirm the newly created coupon is actually queryable
  const { data: verifiedRow, error: verifyErr } = await supabase
    .from("admin_audit_logs")
    .select("entity_id, details")
    .eq("entity_type", "coupons")
    .eq("entity_id", couponId)
    .maybeSingle();

  if (verifyErr || !verifiedRow) {
    console.error("[Supabase insert verification failed]:", verifyErr);
    return { success: false, error: "Database insert verification failed. Record was not saved." };
  }

  const ret = { ...newCoupon };
  delete ret.referral_password_hash;
  return { success: true, coupon: ret };
}

/**
 * Admin: Update an existing coupon in Supabase
 */
export async function updateCoupon(
  id: string,
  params: {
    discount_amount?: number;
    applicable_batch_ids?: string[];
    max_redemptions?: number | null;
    starts_at?: string | null;
    expires_at?: string | null;
    is_active?: boolean;
    description?: string | null;
    referral_portal_enabled?: boolean;
    referral_password_hash?: string | null;
    partner_name?: string | null;
  }
): Promise<{ success: boolean; coupon?: Coupon; error?: string }> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Supabase database client is not configured." };
  }

  const cleanId = (id || "").trim();
  if (!cleanId) {
    return { success: false, error: "Missing coupon identifier." };
  }

  const allCoupons = await fetchCouponsFromDb(supabase);
  const existingCoupon = allCoupons.find(
    (c) => c.id === cleanId || c.code.trim().toUpperCase() === cleanId.toUpperCase()
  );

  if (!existingCoupon) {
    return { success: false, error: `Coupon '${cleanId}' not found in database.` };
  }

  // Validate discount amount
  let discountAmount = existingCoupon.discount_amount;
  if (params.discount_amount !== undefined) {
    discountAmount = Math.floor(params.discount_amount);
    if (isNaN(discountAmount) || discountAmount <= 0) {
      return { success: false, error: "Discount amount must be greater than ₹0." };
    }
  }

  const targetBatchIds = params.applicable_batch_ids || existingCoupon.applicable_batch_ids;
  if (params.discount_amount !== undefined || params.applicable_batch_ids !== undefined) {
    const { minPrice } = await getMinBatchSellingPrice(targetBatchIds, supabase);
    if (minPrice !== null && discountAmount > minPrice) {
      return {
        success: false,
        error: `The coupon discount cannot exceed the minimum current price of the selected batches (₹${minPrice}).`,
      };
    }
  }

  // Validate max redemptions cannot be lower than already successful redemptions
  let maxRedemptions = existingCoupon.max_redemptions;
  if (params.max_redemptions !== undefined) {
    if (params.max_redemptions === null) {
      maxRedemptions = null;
    } else {
      const num = Math.floor(params.max_redemptions);
      if (num < existingCoupon.successful_redemptions) {
        return {
          success: false,
          error: `Maximum usage limit (${num}) cannot be less than already used redemptions (${existingCoupon.successful_redemptions}).`,
        };
      }
      maxRedemptions = num;
    }
  }

  const startsAt = params.starts_at !== undefined ? params.starts_at : existingCoupon.starts_at;
  const expiresAt = params.expires_at !== undefined ? params.expires_at : existingCoupon.expires_at;

  if (startsAt && expiresAt && new Date(expiresAt) < new Date(startsAt)) {
    return { success: false, error: "Expiry date cannot be earlier than start date." };
  }

  const portalEnabled =
    params.referral_portal_enabled !== undefined
      ? Boolean(params.referral_portal_enabled)
      : Boolean(existingCoupon.referral_portal_enabled);

  const passwordHash =
    params.referral_password_hash !== undefined
      ? params.referral_password_hash
      : (existingCoupon.referral_password_hash || null);

  const partnerName =
    params.partner_name !== undefined
      ? (params.partner_name ? params.partner_name.trim() : null)
      : (existingCoupon.partner_name || null);

  const referralStatus: "CONFIGURED" | "DISABLED" | "NOT_CONFIGURED" =
    passwordHash && portalEnabled
      ? "CONFIGURED"
      : passwordHash && !portalEnabled
      ? "DISABLED"
      : "NOT_CONFIGURED";

  const updatedFields: Coupon = {
    ...existingCoupon,
    discount_amount: discountAmount,
    applicable_batch_ids: params.applicable_batch_ids || existingCoupon.applicable_batch_ids,
    max_redemptions: maxRedemptions,
    starts_at: startsAt || null,
    expires_at: expiresAt || null,
    is_active: params.is_active !== undefined ? Boolean(params.is_active) : existingCoupon.is_active,
    description: params.description !== undefined ? params.description : existingCoupon.description,
    referral_portal_enabled: portalEnabled,
    referral_password_hash: passwordHash,
    partner_name: partnerName,
    referral_status: referralStatus,
    updated_at: new Date().toISOString(),
  };

  const mode = await getStorageMode(supabase);

  if (mode === "coupons_table") {
    const { data, error } = await supabase
      .from("coupons")
      .update({
        discount_amount: updatedFields.discount_amount,
        applicable_batch_ids: updatedFields.applicable_batch_ids,
        max_redemptions: updatedFields.max_redemptions,
        starts_at: updatedFields.starts_at,
        expires_at: updatedFields.expires_at,
        is_active: updatedFields.is_active,
        description: updatedFields.description,
        updated_at: updatedFields.updated_at,
      })
      .eq("id", existingCoupon.id)
      .select("*")
      .single();

    if (error || !data) {
      console.error("[Supabase coupons update error]:", error);
      return { success: false, error: error?.message || "Failed to update coupon in database." };
    }

    const ret = { ...updatedFields, ...data };
    delete ret.referral_password_hash;
    return { success: true, coupon: ret };
  }

  // audit_table mode in Supabase
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .update({
      action: updatedFields.is_active ? "COUPON_ACTIVE" : "COUPON_INACTIVE",
      details: updatedFields,
    })
    .eq("entity_type", "coupons")
    .or(`entity_id.eq.${existingCoupon.id},details->>id.eq.${existingCoupon.id},details->>code.eq.${existingCoupon.code}`)
    .select();

  if (error || !data || data.length === 0) {
    console.error("[Supabase admin_audit_logs update error]:", error);
    return { success: false, error: error?.message || "Failed to update coupon in database." };
  }

  const ret = { ...updatedFields };
  delete ret.referral_password_hash;
  return { success: true, coupon: ret };
}

/**
 * Admin: Delete a coupon from Supabase.
 * - If 0 redemptions: permanently hard-deletes all matching coupon rows and verifies complete removal.
 * - If >0 redemptions: preserves all financial/student redemption audit records and soft-archives
 *   the coupon (audit_table mode) or deactivates it (coupons_table mode), verifying DB persistence.
 */
export async function deleteCoupon(
  id: string
): Promise<{
  success: boolean;
  error?: string;
  disabledInstead?: boolean;
  archived?: boolean;
  message?: string;
}> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Supabase database client is not configured." };
  }

  const cleanId = (id || "").trim();
  if (!cleanId) {
    return { success: false, error: "Missing coupon identifier." };
  }

  const allCoupons = await fetchCouponsFromDb(supabase);
  const existingCoupon = allCoupons.find(
    (c) => c.id === cleanId || c.code.trim().toUpperCase() === cleanId.toUpperCase()
  );

  if (!existingCoupon) {
    return { success: false, error: `Coupon '${cleanId}' not found in database.` };
  }

  const mode = await getStorageMode(supabase);

  // If coupon already has financial redemptions, preserve all redemption audit history
  if (existingCoupon.successful_redemptions > 0) {
    if (mode === "audit_table") {
      // Soft-archive the coupon row while preserving every redemption & payment audit record
      const nowIso = new Date().toISOString();
      const { data: couponRows, error: fetchRowsErr } = await supabase
        .from("admin_audit_logs")
        .select("id, entity_id, details")
        .eq("entity_type", "coupons");

      if (fetchRowsErr) {
        console.error("[Supabase admin_audit_logs archive fetch error]:", fetchRowsErr);
        return { success: false, error: fetchRowsErr.message };
      }

      const normalizedCode = existingCoupon.code.trim().toUpperCase();
      const matchingRows = (couponRows || []).filter((row: any) => {
        let raw = row.details;
        if (typeof raw === "string") {
          try {
            raw = JSON.parse(raw);
          } catch {
            raw = {};
          }
        }
        const rowCode = String(raw?.code || "").trim().toUpperCase();
        return (
          row.entity_id === existingCoupon.id ||
          raw?.id === existingCoupon.id ||
          (rowCode !== "" && rowCode === normalizedCode)
        );
      });

      if (matchingRows.length === 0) {
        return { success: false, error: `Coupon '${existingCoupon.code}' record not found in database.` };
      }

      const archivedDetails = {
        ...existingCoupon,
        is_active: false,
        is_archived: true,
        archived_at: nowIso,
        updated_at: nowIso,
      };

      const matchingIds = matchingRows.map((r: any) => r.id);
      const { data: updatedRows, error: archiveErr } = await supabase
        .from("admin_audit_logs")
        .update({
          action: "COUPON_ARCHIVED",
          details: archivedDetails,
        })
        .in("id", matchingIds)
        .select("id");

      if (archiveErr || !updatedRows || updatedRows.length === 0) {
        console.error("[Supabase admin_audit_logs archive error]:", archiveErr);
        return {
          success: false,
          error: archiveErr?.message || "Database failed to archive coupon record.",
        };
      }

      // Strict verification: ensure archived coupon no longer appears in active database listing
      const afterArchive = await fetchCouponsFromDb(supabase);
      const stillVisible = afterArchive.some(
        (c) => c.id === existingCoupon.id || c.code.trim().toUpperCase() === normalizedCode
      );
      if (stillVisible) {
        return {
          success: false,
          error: "Database verification failed: coupon still appears active after archival.",
        };
      }

      const reasonMsg = `Coupon '${existingCoupon.code}' has ${existingCoupon.successful_redemptions} redemption record(s). It has been archived and removed from your active list while preserving all student financial audit history.`;
      return {
        success: true,
        archived: true,
        disabledInstead: false,
        message: reasonMsg,
      };
    }

    // coupons_table mode fallback: deactivate to preserve foreign key constraints
    const updateRes = await updateCoupon(existingCoupon.id, { is_active: false });
    if (!updateRes.success) {
      return { success: false, error: updateRes.error };
    }
    const reasonMsg = `Coupon '${existingCoupon.code}' has ${existingCoupon.successful_redemptions} successful redemption records and was deactivated instead of deleted to protect financial audit history.`;
    return {
      success: true,
      disabledInstead: true,
      archived: false,
      message: reasonMsg,
      error: reasonMsg,
    };
  }

  // Zero redemptions: Permanent hard deletion from database
  if (mode === "coupons_table") {
    const { data: deletedRows, error } = await supabase
      .from("coupons")
      .delete()
      .eq("id", existingCoupon.id)
      .select("id");

    if (error) {
      console.error("[Supabase coupons delete error]:", error);
      return { success: false, error: error.message };
    }

    if (!deletedRows || deletedRows.length === 0) {
      return {
        success: false,
        error: "Database delete operation affected 0 rows. Coupon was not deleted.",
      };
    }

    // Strict post-delete verification
    const { data: remainingRows, error: verifyErr } = await supabase
      .from("coupons")
      .select("id")
      .eq("id", existingCoupon.id);

    if (verifyErr || (remainingRows && remainingRows.length > 0)) {
      return {
        success: false,
        error: verifyErr?.message || "Database verification failed: coupon record still exists.",
      };
    }

    return {
      success: true,
      disabledInstead: false,
      archived: false,
      message: `Coupon '${existingCoupon.code}' was permanently deleted from the database.`,
    };
  }

  // audit_table mode in Supabase: locate ALL matching coupon rows (including any duplicates)
  const { data: couponRows, error: lookupErr } = await supabase
    .from("admin_audit_logs")
    .select("id, entity_id, details")
    .eq("entity_type", "coupons");

  if (lookupErr) {
    console.error("[Supabase admin_audit_logs lookup before delete error]:", lookupErr);
    return { success: false, error: lookupErr.message };
  }

  const normalizedCode = existingCoupon.code.trim().toUpperCase();
  const matchingRowIds = (couponRows || [])
    .filter((row: any) => {
      let raw = row.details;
      if (typeof raw === "string") {
        try {
          raw = JSON.parse(raw);
        } catch {
          raw = {};
        }
      }
      const rowCode = String(raw?.code || "").trim().toUpperCase();
      return (
        row.entity_id === existingCoupon.id ||
        raw?.id === existingCoupon.id ||
        (rowCode !== "" && rowCode === normalizedCode)
      );
    })
    .map((row: any) => row.id);

  if (matchingRowIds.length === 0) {
    return {
      success: false,
      error: `Coupon '${existingCoupon.code}' could not be located for deletion.`,
    };
  }

  // Delete all matching rows by exact primary key and confirm deleted rows
  const { data: deletedRows, error: delErr } = await supabase
    .from("admin_audit_logs")
    .delete()
    .in("id", matchingRowIds)
    .select("id");

  if (delErr) {
    console.error("[Supabase admin_audit_logs delete error]:", delErr);
    return { success: false, error: delErr.message };
  }

  if (!deletedRows || deletedRows.length === 0) {
    return {
      success: false,
      error: "Database delete operation affected 0 rows. Coupon was not deleted.",
    };
  }

  // Strict Database Verification: Re-query DB to guarantee zero matching rows remain
  const remainingCoupons = await fetchCouponsFromDb(supabase, true);
  const stillExists = remainingCoupons.some(
    (c) => c.id === existingCoupon.id || c.code.trim().toUpperCase() === normalizedCode
  );

  if (stillExists) {
    return {
      success: false,
      error: "Database verification failed: coupon record still exists after delete.",
    };
  }

  return {
    success: true,
    disabledInstead: false,
    archived: false,
    message: `Coupon '${existingCoupon.code}' was permanently deleted from the database.`,
  };
}

/**
 * Admin: Fetch redemption history for a specific coupon from Supabase
 */
export async function getCouponRedemptions(couponId: string): Promise<{
  redemptions: (CouponRedemption & {
    studentName: string;
    studentEmail: string;
    studentId?: string | null;
    batchName: string;
  })[];
  coupon: Coupon | null;
}> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase database client is not configured.");
  }

  const allCoupons = await fetchCouponsFromDb(supabase);
  const coupon = allCoupons.find((c) => c.id === couponId) || null;
  const rawRedemptions = await fetchRedemptionsFromDb(supabase, couponId);

  // 1. Fetch batches to enrich redemption info
  const { data: bData } = await supabase.from("batches").select("id, name");
  const batchMap = new Map((bData || []).map((b) => [b.id, b.name]));

  // 2. Fetch all registered students to resolve authentic student full names and Student IDs
  const studentIdsToQuery = Array.from(
    new Set(rawRedemptions.map((r) => r.student_id).filter(Boolean) as string[])
  );
  const studentEmailsToQuery = Array.from(
    new Set(rawRedemptions.map((r) => (r.student_email || "").trim().toLowerCase()).filter(Boolean))
  );

  const studentByIdMap = new Map<string, { id: string; student_id: string; full_name: string; email: string; phone: string }>();
  const studentByEmailMap = new Map<string, { id: string; student_id: string; full_name: string; email: string; phone: string }>();

  try {
    const { data: studentsData } = await supabase
      .from("students")
      .select("id, student_id, full_name, email, phone");

    (studentsData || []).forEach((st) => {
      if (st.id) studentByIdMap.set(st.id, st);
      if (st.student_id) studentByIdMap.set(st.student_id, st);
      if (st.email) studentByEmailMap.set(st.email.toLowerCase().trim(), st);
    });
  } catch (stErr) {
    console.warn("[getCouponRedemptions student query warning]:", stErr);
  }

  // 3. Fetch audit logs related to payments and enrollments for fallback authentic name & ID resolution
  const paymentIds = Array.from(new Set(rawRedemptions.map((r) => r.razorpay_payment_id).filter(Boolean)));
  const auditEnrollmentMap = new Map<string, { full_name?: string; email?: string; student_id?: string; entity_id?: string }>();

  if (paymentIds.length > 0) {
    try {
      const { data: enrollAudits } = await supabase
        .from("admin_audit_logs")
        .select("entity_id, details")
        .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT");

      (enrollAudits || []).forEach((row) => {
        const details: any = row.details;
        if (details?.payment_id && details?.full_name) {
          auditEnrollmentMap.set(details.payment_id, {
            full_name: details.full_name,
            email: details.email,
            student_id: details.student_id,
            entity_id: row.entity_id,
          });
        }
      });
    } catch (auditErr) {
      console.warn("[getCouponRedemptions audit query warning]:", auditErr);
    }
  }

  const enriched = rawRedemptions.map((r) => {
    // Resolve authentic student name (NEVER allow an email address in place of student name)
    const stById = r.student_id ? studentByIdMap.get(r.student_id) : undefined;
    const stByEmail = r.student_email ? studentByEmailMap.get(r.student_email.toLowerCase().trim()) : undefined;
    const auditInfo = r.razorpay_payment_id ? auditEnrollmentMap.get(r.razorpay_payment_id) : undefined;

    let authenticName = "";
    if (stById?.full_name && !stById.full_name.includes("@")) {
      authenticName = stById.full_name;
    } else if (stByEmail?.full_name && !stByEmail.full_name.includes("@")) {
      authenticName = stByEmail.full_name;
    } else if (auditInfo?.full_name && !auditInfo.full_name.includes("@")) {
      authenticName = auditInfo.full_name;
    } else if (r.student_name && !r.student_name.includes("@") && r.student_name !== r.student_email) {
      authenticName = r.student_name;
    } else {
      authenticName = "Student";
    }

    const authenticEmail = r.student_email || stById?.email || stByEmail?.email || auditInfo?.email || "—";

    // Resolve authoritative Student ID (e.g. EDGE-2026-0002)
    // Never show raw UUID or email as student ID
    let authenticStudentId: string | null = null;
    if (stById?.student_id) {
      authenticStudentId = stById.student_id;
    } else if (stByEmail?.student_id) {
      authenticStudentId = stByEmail.student_id;
    } else if (auditInfo?.student_id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(auditInfo.student_id)) {
      authenticStudentId = auditInfo.student_id;
    } else if (auditInfo?.entity_id && studentByIdMap.get(auditInfo.entity_id)?.student_id) {
      authenticStudentId = studentByIdMap.get(auditInfo.entity_id)!.student_id;
    } else if (r.student_id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.student_id)) {
      authenticStudentId = r.student_id;
    }

    // Currency normalization: final_amount and original_amount are in INR rupees (e.g. 1, 750)
    // If stored in paise (> 5000), normalize to integer rupees
    const finalAmountInr = (r.final_amount && r.final_amount > 5000) ? Math.round(r.final_amount / 100) : (r.final_amount ?? 0);
    const originalAmountInr = (r.original_amount && r.original_amount > 5000) ? Math.round(r.original_amount / 100) : (r.original_amount ?? 750);
    const discountAmountInr = (r.discount_amount && r.discount_amount > 5000) ? Math.round(r.discount_amount / 100) : (r.discount_amount ?? 0);

    return {
      ...r,
      student_id: authenticStudentId,
      studentId: authenticStudentId,
      student_name: authenticName,
      student_email: authenticEmail,
      studentName: authenticName,
      studentEmail: authenticEmail,
      final_amount: finalAmountInr,
      original_amount: originalAmountInr,
      discount_amount: discountAmountInr,
      batchName: batchMap.get(r.batch_id) || r.batch_name || "Standard Batch",
    };
  });

  return {
    coupon,
    redemptions: enriched,
  };
}

/**
 * Updates a coupon redemption record with the student ID and details once student registration is complete.
 */
export async function syncStudentWithCouponRedemption(params: {
  paymentId: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  batchId?: string;
}): Promise<boolean> {
  const supabase = getSupabaseServerClient();
  if (!supabase || !params.paymentId) return false;

  try {
    const isTestName = (name?: string) => {
      const n = (name || "").trim().toLowerCase();
      return n === "test" || n === "testing" || n === "test user" || /^test\s+id/i.test(n);
    };
    const validStudentName =
      params.studentName && !params.studentName.includes("@") && !isTestName(params.studentName)
        ? params.studentName.trim()
        : undefined;

    const mode = await getStorageMode(supabase);
    if (mode === "coupons_table") {
      const updates: Record<string, any> = {
        student_id: params.studentId,
      };
      if (validStudentName) {
        updates.student_name = validStudentName;
      }
      if (params.studentEmail && !params.studentEmail.toLowerCase().startsWith("test@")) {
        updates.student_email = params.studentEmail.trim().toLowerCase();
      }
      if (params.studentPhone) {
        updates.student_phone = params.studentPhone.trim();
      }
      if (params.batchId) {
        updates.batch_id = params.batchId;
      }
      await supabase
        .from("coupon_redemptions")
        .update(updates)
        .eq("razorpay_payment_id", params.paymentId);
      return true;
    }

    // audit_table mode: target directly by payment ID instead of scanning all redemptions
    const { data: matchedRows } = await supabase
      .from("admin_audit_logs")
      .select("id, details")
      .eq("entity_type", "coupon_redemptions")
      .filter("details->>razorpay_payment_id", "eq", params.paymentId)
      .order("created_at", { ascending: true })
      .limit(1);

    const matched = matchedRows?.[0];

    if (matched && matched.details) {
      const details = matched.details as CouponRedemption;
      const updated: CouponRedemption = {
        ...details,
        student_id: params.studentId || details.student_id,
        student_name: validStudentName || (details.student_name && !details.student_name.includes("@") && !isTestName(details.student_name) ? details.student_name : undefined),
        student_email: params.studentEmail && !params.studentEmail.toLowerCase().startsWith("test@") ? params.studentEmail.trim().toLowerCase() : details.student_email,
        student_phone: params.studentPhone || (details as any).student_phone,
        batch_id: params.batchId || details.batch_id,
      };

      await supabase
        .from("admin_audit_logs")
        .update({ details: updated })
        .eq("id", matched.id);
    }
    return true;
  } catch (err) {
    console.warn("[syncStudentWithCouponRedemption warning]:", err);
    return false;
  }
}

export interface ReferralStudentRecord {
  id: string;
  studentName: string;
  studentId: string | null;
  mobile: string;
  email: string;
  course: string;
  batch: string;
  registrationDate: string;
  paymentStatus: "Paid" | "Pending" | "Failed" | "Refunded";
  amountPaid: number;
  paymentId: string;
  enrollmentStatus: "Active" | "Pending" | "Suspended";
}

export interface ReferralDashboardResult {
  stats: {
    totalRegistrations: number;
    successfulEnrollments: number;
    pendingRegistrations: number;
    totalRevenue: number;
    grossRevenue: number;
    totalRefunds: number;
    couponRedemptions: number;
  };
  records: ReferralStudentRecord[];
  pagination: {
    page: number;
    pageSize: number;
    totalRecords: number;
    totalPages: number;
  };
  partner: {
    code: string;
    name: string | null;
    status: "Active" | "Disabled";
  };
}

export async function getReferralDashboardData(params: {
  couponCode: string;
  search?: string;
  course?: string;
  batch?: string;
  paymentStatus?: string;
  enrollmentStatus?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
}): Promise<ReferralDashboardResult> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client is not available.");
  }

  const cleanCode = params.couponCode.trim().toUpperCase();
  const allCoupons = await fetchCouponsFromDb(supabase);
  const coupon = allCoupons.find((c) => c.code.toUpperCase() === cleanCode);

  if (!coupon) {
    throw new Error(`Referral account for '${cleanCode}' was not found.`);
  }

  // 1. Fetch all redemptions for this coupon code from database
  const redemptions = await fetchRedemptionsFromDb(supabase, cleanCode);

  // 2. Fetch batches for name lookups
  const { data: bData } = await supabase.from("batches").select("id, name, course_id");
  const batchMap = new Map((bData || []).map((b) => [b.id, b.name]));

  // 3. Fetch audit logs related to payments and student enrollments to enrich redemption rows
  const paymentIds = Array.from(new Set(redemptions.map((r) => r.razorpay_payment_id).filter(Boolean)));

  const paymentAuditMap = new Map<string, any>();
  const enrollmentAuditMap = new Map<string, any>();
  const studentMap = new Map<string, any>();

  if (paymentIds.length > 0) {
    try {
      const { data: payAudits } = await supabase
        .from("admin_audit_logs")
        .select("entity_id, details")
        .eq("entity_type", "payments")
        .in("entity_id", paymentIds);

      (payAudits || []).forEach((row) => {
        if (row.entity_id && row.details) {
          paymentAuditMap.set(row.entity_id, row.details);
        }
      });

      const { data: enrollAudits } = await supabase
        .from("admin_audit_logs")
        .select("entity_id, details")
        .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT");

      (enrollAudits || []).forEach((row) => {
        const details: any = row.details;
        if (details?.payment_id && paymentIds.includes(details.payment_id)) {
          enrollmentAuditMap.set(details.payment_id, details);
        }
      });
    } catch (auditErr) {
      console.warn("[Referral Dashboard Audit Map Warning]:", auditErr);
    }
  }

  // 4. Fetch registered students to map authoritative student details & Student IDs
  const studentByIdMap = new Map<string, any>();
  const studentByEmailMap = new Map<string, any>();

  try {
    const { data: stData } = await supabase
      .from("students")
      .select("id, student_id, full_name, email, phone, is_active");

    (stData || []).forEach((st) => {
      if (st.student_id) studentByIdMap.set(st.student_id, st);
      if (st.id) studentByIdMap.set(st.id, st);
      if (st.email) studentByEmailMap.set(st.email.toLowerCase().trim(), st);
    });
  } catch (stErr) {
    console.warn("[Referral Dashboard Students Fetch Warning]:", stErr);
  }

  // 5. Construct full referral student records
  const allRecords: ReferralStudentRecord[] = redemptions.map((r) => {
    const payAudit = paymentAuditMap.get(r.razorpay_payment_id) || {};
    const enrollAudit = enrollmentAuditMap.get(r.razorpay_payment_id) || {};

    const stById = r.student_id ? studentByIdMap.get(r.student_id) : undefined;
    const stByEmail = r.student_email ? studentByEmailMap.get(r.student_email.toLowerCase().trim()) : undefined;
    const stByEnrollAuditId = enrollAudit.student_id ? studentByIdMap.get(enrollAudit.student_id) : undefined;
    const stByEnrollAuditEntity = enrollAudit.entity_id ? studentByIdMap.get(enrollAudit.entity_id) : undefined;
    const stByEnrollAuditEmail = enrollAudit.email ? studentByEmailMap.get(enrollAudit.email.toLowerCase().trim()) : undefined;
    const stByPayAuditEmail = payAudit.customer_email ? studentByEmailMap.get(payAudit.customer_email.toLowerCase().trim()) : undefined;

    const student =
      stById ||
      stByEmail ||
      stByEnrollAuditId ||
      stByEnrollAuditEntity ||
      stByEnrollAuditEmail ||
      stByPayAuditEmail ||
      null;

    const studentName =
      (student?.full_name && !student.full_name.includes("@")) ? student.full_name :
      (enrollAudit.full_name && !enrollAudit.full_name.includes("@")) ? enrollAudit.full_name :
      (payAudit.customer_name && !payAudit.customer_name.includes("@")) ? payAudit.customer_name :
      (r.student_name && !r.student_name.includes("@") && r.student_name !== r.student_email) ? r.student_name :
      "EdgeIIT Student";

    // Authoritative Student ID (e.g. EDGE-2026-0002) - never raw UUID or email
    let studentId: string | null = null;
    if (student?.student_id) {
      studentId = student.student_id;
    } else if (enrollAudit.student_id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(enrollAudit.student_id)) {
      studentId = enrollAudit.student_id;
    } else if (r.student_id && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.student_id)) {
      studentId = r.student_id;
    }

    const rawMobile = student?.phone || enrollAudit.phone || payAudit.customer_phone || (r as any).student_phone || "";
    const cleanMobile = rawMobile ? String(rawMobile).replace(/\D/g, "").slice(-10) : "—";

    const email = student?.email || enrollAudit.email || payAudit.customer_email || r.student_email || "—";

    const course =
      enrollAudit.course_name ||
      payAudit.course_name ||
      (r.batch_name ? `${r.batch_name} Course` : "JEE/NEET Preparation");

    const batch = batchMap.get(r.batch_id) || r.batch_name || enrollAudit.batch_name || "Standard Batch";

    const regDate = r.redeemed_at || r.created_at || new Date().toISOString();

    let paymentStatus: "Paid" | "Pending" | "Failed" | "Refunded" = "Paid";
    if (r.status === "refunded" || payAudit.refunded) {
      paymentStatus = "Refunded";
    } else if (r.status === "failed") {
      paymentStatus = "Failed";
    } else if (r.status === "pending") {
      paymentStatus = "Pending";
    }

    let enrollmentStatus: "Active" | "Pending" | "Suspended" = "Active";
    if (student) {
      enrollmentStatus = student.is_active ? "Active" : "Suspended";
    } else if (!studentId) {
      enrollmentStatus = "Pending"; // Student has captured payment but hasn't completed onboarding registration form yet
    }

    const amountPaid = Number(r.final_amount ?? (payAudit.amount_inr || 0));

    return {
      id: r.id,
      studentName,
      studentId,
      mobile: cleanMobile,
      email,
      course,
      batch,
      registrationDate: regDate,
      paymentStatus,
      amountPaid,
      paymentId: r.razorpay_payment_id || "—",
      enrollmentStatus,
    };
  });

  // 6. Compute genuine statistical metrics directly from authentic records
  const totalRegistrations = allRecords.length;
  const successfulEnrollments = allRecords.filter((rec) => rec.enrollmentStatus === "Active").length;
  const pendingRegistrations = allRecords.filter((rec) => rec.enrollmentStatus === "Pending").length;
  const couponRedemptions = coupon.successful_redemptions || redemptions.length;

  let grossRevenue = 0;
  let totalRefunds = 0;

  allRecords.forEach((rec) => {
    if (rec.paymentStatus === "Paid") {
      grossRevenue += rec.amountPaid;
    } else if (rec.paymentStatus === "Refunded") {
      totalRefunds += rec.amountPaid;
    }
  });

  const totalRevenue = Math.max(0, grossRevenue - totalRefunds);

  // 7. Apply server-side search and filters
  let filtered = allRecords;

  if (params.search && params.search.trim()) {
    const q = params.search.trim().toLowerCase();
    filtered = filtered.filter(
      (rec) =>
        rec.studentName.toLowerCase().includes(q) ||
        (rec.studentId && rec.studentId.toLowerCase().includes(q)) ||
        rec.email.toLowerCase().includes(q) ||
        rec.mobile.includes(q) ||
        rec.paymentId.toLowerCase().includes(q)
    );
  }

  if (params.course && params.course !== "all") {
    const cFilter = params.course.trim().toLowerCase();
    filtered = filtered.filter((rec) => rec.course.toLowerCase().includes(cFilter));
  }

  if (params.batch && params.batch !== "all") {
    const bFilter = params.batch.trim().toLowerCase();
    filtered = filtered.filter((rec) => rec.batch.toLowerCase().includes(bFilter));
  }

  if (params.paymentStatus && params.paymentStatus !== "all") {
    filtered = filtered.filter(
      (rec) => rec.paymentStatus.toLowerCase() === params.paymentStatus?.toLowerCase()
    );
  }

  if (params.enrollmentStatus && params.enrollmentStatus !== "all") {
    filtered = filtered.filter(
      (rec) => rec.enrollmentStatus.toLowerCase() === params.enrollmentStatus?.toLowerCase()
    );
  }

  if (params.startDate) {
    const start = new Date(params.startDate).getTime();
    filtered = filtered.filter((rec) => new Date(rec.registrationDate).getTime() >= start);
  }

  if (params.endDate) {
    const end = new Date(params.endDate).getTime();
    filtered = filtered.filter((rec) => new Date(rec.registrationDate).getTime() <= end);
  }

  // 8. Pagination
  const page = Math.max(1, Number(params.page || 1));
  const pageSize = Math.max(1, Math.min(100, Number(params.pageSize || 10)));
  const totalRecords = filtered.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;
  const startIndex = (page - 1) * pageSize;
  const paginatedRecords = filtered.slice(startIndex, startIndex + pageSize);

  return {
    stats: {
      totalRegistrations,
      successfulEnrollments,
      pendingRegistrations,
      totalRevenue,
      grossRevenue,
      totalRefunds,
      couponRedemptions,
    },
    records: paginatedRecords,
    pagination: {
      page,
      pageSize,
      totalRecords,
      totalPages,
    },
    partner: {
      code: coupon.code,
      name: coupon.partner_name || null,
      status: coupon.is_active && coupon.referral_portal_enabled ? "Active" : "Disabled",
    },
  };
}

export function exportReferralRecordsToCsv(records: ReferralStudentRecord[]): string {
  const headers = [
    "Student Name",
    "Student ID",
    "Mobile Number",
    "Email",
    "Course",
    "Batch",
    "Registration Date",
    "Payment Status",
    "Amount Paid (INR)",
    "Payment ID",
    "Enrollment Status",
  ];

  const rows = records.map((r) => [
    `"${(r.studentName || "").replace(/"/g, '""')}"`,
    `"${(r.studentId || "—").replace(/"/g, '""')}"`,
    `"${(r.mobile || "—").replace(/"/g, '""')}"`,
    `"${(r.email || "—").replace(/"/g, '""')}"`,
    `"${(r.course || "").replace(/"/g, '""')}"`,
    `"${(r.batch || "").replace(/"/g, '""')}"`,
    `"${new Date(r.registrationDate).toLocaleString("en-IN")}"`,
    `"${r.paymentStatus}"`,
    `"${r.amountPaid}"`,
    `"${(r.paymentId || "—").replace(/"/g, '""')}"`,
    `"${r.enrollmentStatus}"`,
  ]);

  return [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
}
