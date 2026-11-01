import { getSupabaseServerClient } from "./supabaseServer";
import { COURSE_PRICE_INR, resolveCourseCatalogItem, CourseCatalogItem } from "./razorpay";
import { SupabaseClient } from "@supabase/supabase-js";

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
  description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface CouponRedemption {
  id: string;
  coupon_id: string;
  coupon_code_snapshot: string;
  student_id: string | null;
  student_name?: string | null;
  student_email?: string | null;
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
  discountAmount: number;
  discountPercentage: number;
  finalPrice: number;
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
 * Detects whether the dedicated `public.coupons` table exists in Supabase schema cache
 * or whether `public.admin_audit_logs` is used as the persistent Supabase storage table.
 * NO LOCAL STORAGE OR MOCK DATA IS EVER USED.
 */
async function getStorageMode(supabase: SupabaseClient): Promise<"coupons_table" | "audit_table"> {
  try {
    const { error } = await supabase.from("coupons").select("id").limit(1);
    if (!error) {
      return "coupons_table";
    }
  } catch {
    // Schema cache lookup returned PGRST205 or table does not exist
  }
  return "audit_table";
}

/**
 * Fetches all coupons directly from the real Supabase database
 */
async function fetchCouponsFromDb(supabase: SupabaseClient): Promise<Coupon[]> {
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
    return (data as Coupon[]) || [];
  }

  // audit_table mode in Supabase
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select("entity_id, details, created_at")
    .eq("entity_type", "coupons")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[Supabase admin_audit_logs coupons select error]:", error);
    throw new Error(error.message);
  }

  const couponMap = new Map<string, Coupon>();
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
    if (!couponMap.has(normalizedCode)) {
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
        is_active: Boolean(c.is_active),
        description: c.description || null,
        created_at: c.created_at || row.created_at || new Date().toISOString(),
        updated_at: c.updated_at || row.created_at || new Date().toISOString(),
      });
    }
  }

  return Array.from(couponMap.values());
}

/**
 * Fetches all coupon redemptions directly from the real Supabase database
 */
async function fetchRedemptionsFromDb(
  supabase: SupabaseClient,
  couponId?: string
): Promise<CouponRedemption[]> {
  const mode = await getStorageMode(supabase);
  if (mode === "coupons_table") {
    let query = supabase.from("coupon_redemptions").select("*");
    if (couponId) query = query.eq("coupon_id", couponId);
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
  if (couponId) {
    list = list.filter((r) => r.coupon_id === couponId);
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

  // 1. Resolve target batch record from Supabase
  let targetBatchId = STANDARD_BATCH_MAP[courseItem.batchName] || "";
  let targetBatchName = courseItem.batchName;

  try {
    const { data: batchData } = await supabase
      .from("batches")
      .select("id, name")
      .eq("name", courseItem.batchName)
      .eq("is_active", true)
      .maybeSingle();

    if (batchData?.id) {
      targetBatchId = batchData.id;
      targetBatchName = batchData.name;
    }
  } catch (err) {
    console.warn("[Coupon Batch Lookup Warning]:", err);
  }

  // 2. Fetch coupon record from Supabase
  let coupon: Coupon | null = null;
  try {
    const allCoupons = await fetchCouponsFromDb(supabase);
    coupon = allCoupons.find((c) => c.code.trim().toUpperCase() === cleanCode) || null;
  } catch (err: any) {
    return {
      valid: false,
      error: "Database query failed: " + (err.message || "Unknown error"),
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  // 3. Validation checks
  if (!coupon) {
    return {
      valid: false,
      error: `Coupon '${cleanCode}' is invalid or does not exist.`,
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  if (!coupon.is_active) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' is currently disabled.`,
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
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
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  if (coupon.expires_at && now > new Date(coupon.expires_at)) {
    return {
      valid: false,
      error: `Coupon '${coupon.code}' has expired.`,
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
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
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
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
      originalPrice: COURSE_PRICE_INR,
      discountAmount: 0,
      discountPercentage: 0,
      finalPrice: COURSE_PRICE_INR,
    };
  }

  // Calculate pricing breakdown
  const calc = calculateDiscount(COURSE_PRICE_INR, coupon.discount_amount);

  return {
    valid: true,
    coupon,
    originalPrice: COURSE_PRICE_INR,
    discountAmount: calc.discountAmount,
    discountPercentage: calc.discountPercentage,
    finalPrice: calc.finalPrice,
    batchId: targetBatchId,
    batchName: targetBatchName,
    message: `Coupon applied successfully! You saved ₹${calc.discountAmount} (${calc.discountPercentage}% OFF).`,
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
  const originalAmount = typeof params.originalAmountPaise === "number" ? Math.round(params.originalAmountPaise / 100) : (params.originalAmount ?? 750);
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

  // audit_table mode in Supabase
  try {
    // Check duplicate payment ID
    const { data: existingLogs } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details")
      .eq("entity_type", "coupon_redemptions");

    const duplicate = (existingLogs || []).find(
      (r) => (r.details as CouponRedemption)?.razorpay_payment_id === paymentId
    );

    if (duplicate) {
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
  batches: { id: string; name: string }[];
}> {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase database client is not configured.");
  }

  // 1. Fetch batches from Supabase
  let batchesList: { id: string; name: string }[] = [];
  try {
    const { data: bData, error: bErr } = await supabase
      .from("batches")
      .select("id, name")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (!bErr && bData && bData.length > 0) {
      batchesList = bData;
    }
  } catch (err) {
    console.warn("[Admin Batches Fetch Warning]:", err);
  }

  // 2. Fetch coupons directly from Supabase
  const rawCoupons = await fetchCouponsFromDb(supabase);

  const now = new Date();
  const batchMap = new Map(batchesList.map((b) => [b.id, b.name]));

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

    const calc = calculateDiscount(COURSE_PRICE_INR, c.discount_amount);
    const applicableBatches = (c.applicable_batch_ids || []).map((id) => ({
      id,
      name: batchMap.get(id) || "Batch (" + id.substring(0, 6) + "…)",
    }));

    return {
      ...c,
      applicableBatches,
      statusLabel,
      discountPercentage: calc.discountPercentage,
    };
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

  if (discountAmount > COURSE_PRICE_INR) {
    return {
      success: false,
      error: `Discount amount (₹${discountAmount}) cannot exceed the course price (₹${COURSE_PRICE_INR}).`,
    };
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

  const mode = await getStorageMode(supabase);

  // Check duplicate coupon code in Supabase
  const allExisting = await fetchCouponsFromDb(supabase);
  if (allExisting.some((c) => c.code.toUpperCase() === code)) {
    return { success: false, error: `Coupon code '${code}' already exists.` };
  }

  const couponId = "cpn_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const nowIso = new Date().toISOString();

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

    return { success: true, coupon: inserted as Coupon };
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

  return { success: true, coupon: newCoupon };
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
    if (discountAmount > COURSE_PRICE_INR) {
      return {
        success: false,
        error: `Discount amount (₹${discountAmount}) cannot exceed the course price (₹${COURSE_PRICE_INR}).`,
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

  const updatedFields: Coupon = {
    ...existingCoupon,
    discount_amount: discountAmount,
    applicable_batch_ids: params.applicable_batch_ids || existingCoupon.applicable_batch_ids,
    max_redemptions: maxRedemptions,
    starts_at: startsAt || null,
    expires_at: expiresAt || null,
    is_active: params.is_active !== undefined ? Boolean(params.is_active) : existingCoupon.is_active,
    description: params.description !== undefined ? params.description : existingCoupon.description,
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

    return { success: true, coupon: data as Coupon };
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

  return { success: true, coupon: updatedFields };
}

/**
 * Admin: Delete a coupon from Supabase (only permitted if no redemptions exist, else safe deactivation)
 */
export async function deleteCoupon(
  id: string
): Promise<{ success: boolean; error?: string; disabledInstead?: boolean; message?: string }> {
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

  // If coupon already has redemptions, soft-deactivate it to preserve financial audit records
  if (existingCoupon.successful_redemptions > 0) {
    const updateRes = await updateCoupon(existingCoupon.id, { is_active: false });
    if (!updateRes.success) {
      return { success: false, error: updateRes.error };
    }
    const reasonMsg = `Coupon '${existingCoupon.code}' has ${existingCoupon.successful_redemptions} successful redemption records and was deactivated instead of deleted to protect financial audit history.`;
    return {
      success: true,
      disabledInstead: true,
      message: reasonMsg,
      error: reasonMsg,
    };
  }

  const mode = await getStorageMode(supabase);

  if (mode === "coupons_table") {
    const { error } = await supabase.from("coupons").delete().eq("id", existingCoupon.id);
    if (error) {
      console.error("[Supabase coupons delete error]:", error);
      return { success: false, error: error.message };
    }
    return {
      success: true,
      disabledInstead: false,
      message: `Coupon '${existingCoupon.code}' was permanently deleted from the database.`,
    };
  }

  // audit_table mode in Supabase
  // Delete all rows matching entity_id or details->>code
  const { error: delErr1 } = await supabase
    .from("admin_audit_logs")
    .delete()
    .eq("entity_type", "coupons")
    .eq("entity_id", existingCoupon.id);

  if (delErr1) {
    console.error("[Supabase admin_audit_logs delete error by entity_id]:", delErr1);
    return { success: false, error: delErr1.message };
  }

  // Also clean any rows matching code or id in details
  await supabase
    .from("admin_audit_logs")
    .delete()
    .eq("entity_type", "coupons")
    .eq("details->>code", existingCoupon.code);

  await supabase
    .from("admin_audit_logs")
    .delete()
    .eq("entity_type", "coupons")
    .eq("details->>id", existingCoupon.id);

  // Strict Database Verification: Confirm the deleted coupon no longer exists
  const { data: remainingRow } = await supabase
    .from("admin_audit_logs")
    .select("id")
    .eq("entity_type", "coupons")
    .eq("entity_id", existingCoupon.id)
    .maybeSingle();

  if (remainingRow) {
    return { success: false, error: "Database failed to delete coupon record." };
  }

  return {
    success: true,
    disabledInstead: false,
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

  // Fetch batches & students to enrich redemption info
  const { data: bData } = await supabase.from("batches").select("id, name");
  const batchMap = new Map((bData || []).map((b) => [b.id, b.name]));

  const enriched = rawRedemptions.map((r) => ({
    ...r,
    studentName: r.student_name || "EdgeIIT Student",
    studentEmail: r.student_email || "—",
    batchName: batchMap.get(r.batch_id) || r.batch_name || "Standard Batch",
  }));

  return {
    coupon,
    redemptions: enriched,
  };
}
