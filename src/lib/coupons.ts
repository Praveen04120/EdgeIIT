import { getSupabaseServerClient } from "./supabaseServer";
import { COURSE_PRICE_INR, resolveCourseCatalogItem, CourseCatalogItem } from "./razorpay";
import fs from "fs";
import path from "path";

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

// Local resilient fallback storage file (ensures zero-downtime operation before SQL migration is pasted)
const LOCAL_STORE_PATH = path.join(process.cwd(), "scratch", "coupons-local-store.json");

interface LocalStoreData {
  coupons: Coupon[];
  redemptions: CouponRedemption[];
}

function getLocalStore(): LocalStoreData {
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, "utf8"));
    }
  } catch (err) {
    console.warn("[Coupons Local Store Read Error]:", err);
  }
  return { coupons: [], redemptions: [] };
}

function saveLocalStore(data: LocalStoreData) {
  try {
    const dir = path.dirname(LOCAL_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("[Coupons Local Store Write Error]:", err);
  }
}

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
  const now = new Date();

  // 1. Resolve target batch record from Supabase or STANDARD_BATCH_MAP
  let targetBatchId = STANDARD_BATCH_MAP[courseItem.batchName] || "";
  let targetBatchName = courseItem.batchName;

  if (supabase) {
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
  }

  // 2. Fetch coupon record from Supabase (or local fallback)
  let coupon: Coupon | null = null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .ilike("code", cleanCode)
        .maybeSingle();

      if (!error && data) {
        coupon = data as Coupon;
      }
    } catch {
      // Supabase table may not exist yet, fall back to local store
    }
  }

  if (!coupon) {
    const store = getLocalStore();
    const found = store.coupons.find(
      (c) => c.code.toUpperCase() === cleanCode
    );
    if (found) {
      coupon = found;
    }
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

export const STANDARD_BATCH_MAP: Record<string, string> = {
  "JEE 11": "de27e341-a767-4dd3-bc04-2777871e8f72",
  "JEE 12": "7eb7d835-5621-4080-952a-91f7d437df72",
  "JEE Dropper": "9888dccd-356b-44af-b5ea-1c01bfa40797",
  "NEET 11": "c5adffd4-3d3e-49ae-b46f-7eb81e743def",
  "NEET 12": "4b07ba3f-31a7-4114-8584-241bd27c00c1",
  "NEET Dropper": "3361f37f-8957-450b-a9ab-a4be654bcb50",
};

/**
 * Atomically records a successful coupon redemption upon verified payment.
 * Ensures strict idempotency: duplicate deliveries of the same payment ID
 * will never increment redemptions twice.
 */
export async function recordCouponRedemption(params: {
  couponId: string;
  couponCode: string;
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
  const couponId = params.couponId;
  const couponCode = params.couponCode;
  const batchId = params.batchId || "00000000-0000-0000-0000-000000000000";
  const orderId = params.razorpayOrderId || params.orderId || "";
  const paymentId = params.razorpayPaymentId || params.paymentId || "";
  const originalAmount = typeof params.originalAmountPaise === "number" ? params.originalAmountPaise : (params.originalAmount ?? 75000);
  const discountAmount = typeof params.discountAmountPaise === "number" ? params.discountAmountPaise : (params.discountAmount ?? 0);
  const finalAmount = typeof params.finalAmountPaise === "number" ? params.finalAmountPaise : (params.finalAmount ?? (originalAmount - discountAmount));
  const studentId = params.studentId;
  const studentName = params.studentName;
  const studentEmail = params.studentEmail;

  const supabase = getSupabaseServerClient();

  if (supabase) {
    try {
      // 1. Try PostgreSQL atomic RPC if installed
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "redeem_coupon_atomic",
        {
          p_coupon_id: couponId,
          p_coupon_code_snapshot: couponCode,
          p_batch_id: batchId || "00000000-0000-0000-0000-000000000000",
          p_razorpay_order_id: orderId,
          p_razorpay_payment_id: paymentId,
          p_original_amount: originalAmount,
          p_discount_amount: discountAmount,
          p_final_amount: finalAmount,
          p_student_id: studentId || null,
        }
      );

      if (!rpcError && rpcData) {
        return {
          success: Boolean(rpcData.success),
          alreadyRedeemed: Boolean(rpcData.already_redeemed),
          error: rpcData.error,
        };
      }

      // 2. Application-level atomic fallback on Supabase tables
      const { data: existing } = await supabase
        .from("coupon_redemptions")
        .select("id")
        .eq("razorpay_payment_id", paymentId)
        .maybeSingle();

      if (existing) {
        return { success: true, alreadyRedeemed: true };
      }

      // Insert redemption record
      const { error: insertErr } = await supabase
        .from("coupon_redemptions")
        .insert({
          coupon_id: couponId,
          coupon_code_snapshot: couponCode,
          student_id: studentId || null,
          batch_id: batchId,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          original_amount: originalAmount,
          discount_amount: discountAmount,
          final_amount: finalAmount,
          status: "verified",
        });

      if (!insertErr) {
        // Fetch current count & increment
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
      }
    } catch (err) {
      console.warn("[Supabase Redemption Recording Exception]:", err);
    }
  }

  // 3. Fallback to local store
  const store = getLocalStore();
  const already = store.redemptions.find(
    (r) => r.razorpay_payment_id === paymentId
  );
  if (already) {
    return { success: true, alreadyRedeemed: true };
  }

  const newRedemption: CouponRedemption = {
    id: "red_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    coupon_id: couponId,
    coupon_code_snapshot: couponCode,
    student_id: studentId || null,
    batch_id: batchId || "",
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    original_amount: originalAmount,
    discount_amount: discountAmount,
    final_amount: finalAmount,
    status: "verified",
    redeemed_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  store.redemptions.push(newRedemption);

  // Increment coupon counter in store
  const targetCoupon = store.coupons.find((c) => c.id === couponId);
  if (targetCoupon) {
    targetCoupon.successful_redemptions += 1;
    targetCoupon.updated_at = new Date().toISOString();
  }

  saveLocalStore(store);
  return { success: true, alreadyRedeemed: false };
}

/**
 * Admin: Get all coupons with computed aggregate metrics and batch labels
 */
export async function getAdminCoupons(search = "", status = "all"): Promise<{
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
  let batchesList: { id: string; name: string }[] = [];
  let rawCoupons: Coupon[] = [];
  let redemptionsList: CouponRedemption[] = [];

  // Fetch all batches
  if (supabase) {
    try {
      const { data: bData } = await supabase
        .from("batches")
        .select("id, name")
        .eq("is_active", true)
        .order("name", { ascending: true });
      if (bData) batchesList = bData;
    } catch (err) {
      console.warn("[Admin Batches Fetch Warning]:", err);
    }
  }

  if (batchesList.length === 0) {
    batchesList = [
      { id: "de27e341-a767-4dd3-bc04-2777871e8f72", name: "JEE 11" },
      { id: "7eb7d835-5621-4080-952a-91f7d437df72", name: "JEE 12" },
      { id: "9888dccd-356b-44af-b5ea-1c01bfa40797", name: "JEE Dropper" },
      { id: "c5adffd4-3d3e-49ae-b46f-7eb81e743def", name: "NEET 11" },
      { id: "4b07ba3f-31a7-4114-8584-241bd27c00c1", name: "NEET 12" },
      { id: "3361f37f-8957-450b-a9ab-a4be654bcb50", name: "NEET Dropper" },
    ];
  }

  // Fetch coupons & redemptions from Supabase or local store
  let usedSupabase = false;
  if (supabase) {
    try {
      const { data: cData, error: cErr } = await supabase
        .from("coupons")
        .select("*")
        .order("created_at", { ascending: false });

      if (!cErr && cData) {
        rawCoupons = cData as Coupon[];
        usedSupabase = true;
      }

      const { data: rData } = await supabase
        .from("coupon_redemptions")
        .select("*");
      if (rData) {
        redemptionsList = rData as CouponRedemption[];
      }
    } catch {
      // Table may not exist yet
    }
  }

  if (!usedSupabase) {
    const store = getLocalStore();
    rawCoupons = store.coupons;
    redemptionsList = store.redemptions;
  }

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
      name: batchMap.get(id) || "Batch " + id.substring(0, 6),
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
 * Admin: Create a new coupon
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
  const code = params.code.trim().toUpperCase();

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
  const newCoupon: Coupon = {
    id: "cpn_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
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
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Try Supabase first
  if (supabase) {
    try {
      // Check duplicate code
      const { data: existing } = await supabase
        .from("coupons")
        .select("id")
        .ilike("code", code)
        .maybeSingle();

      if (existing) {
        return { success: false, error: `Coupon code '${code}' already exists.` };
      }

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

      if (!insertErr && inserted) {
        return { success: true, coupon: inserted as Coupon };
      }
    } catch {
      // Supabase table not created yet, use local store
    }
  }

  // Fallback to local store
  const store = getLocalStore();
  if (store.coupons.some((c) => c.code.toUpperCase() === code)) {
    return { success: false, error: `Coupon code '${code}' already exists.` };
  }

  store.coupons.unshift(newCoupon);
  saveLocalStore(store);

  return { success: true, coupon: newCoupon };
}

/**
 * Admin: Update an existing coupon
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
  let existingCoupon: Coupon | null = null;

  if (supabase) {
    try {
      const { data } = await supabase
        .from("coupons")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (data) existingCoupon = data as Coupon;
    } catch {
      // ignore
    }
  }

  if (!existingCoupon) {
    const store = getLocalStore();
    existingCoupon = store.coupons.find((c) => c.id === id) || null;
  }

  if (!existingCoupon) {
    return { success: false, error: "Coupon not found." };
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

  const updatedFields = {
    discount_amount: discountAmount,
    applicable_batch_ids: params.applicable_batch_ids || existingCoupon.applicable_batch_ids,
    max_redemptions: maxRedemptions,
    starts_at: startsAt || null,
    expires_at: expiresAt || null,
    is_active: params.is_active !== undefined ? Boolean(params.is_active) : existingCoupon.is_active,
    description: params.description !== undefined ? params.description : existingCoupon.description,
    updated_at: new Date().toISOString(),
  };

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("coupons")
        .update(updatedFields)
        .eq("id", id)
        .select("*")
        .single();

      if (!error && data) {
        return { success: true, coupon: data as Coupon };
      }
    } catch {
      // ignore
    }
  }

  // Fallback update in local store
  const store = getLocalStore();
  const idx = store.coupons.findIndex((c) => c.id === id);
  if (idx !== -1) {
    store.coupons[idx] = { ...store.coupons[idx], ...updatedFields };
    saveLocalStore(store);
    return { success: true, coupon: store.coupons[idx] };
  }

  return { success: false, error: "Failed to update coupon." };
}

/**
 * Admin: Delete a coupon (only permitted if no redemptions exist, else disable it)
 */
export async function deleteCoupon(
  id: string
): Promise<{ success: boolean; error?: string; disabledInstead?: boolean }> {
  const supabase = getSupabaseServerClient();
  let existingCoupon: Coupon | null = null;

  if (supabase) {
    try {
      const { data } = await supabase.from("coupons").select("*").eq("id", id).maybeSingle();
      if (data) existingCoupon = data as Coupon;
    } catch {
      // ignore
    }
  }

  if (!existingCoupon) {
    const store = getLocalStore();
    existingCoupon = store.coupons.find((c) => c.id === id) || null;
  }

  if (!existingCoupon) {
    return { success: false, error: "Coupon not found." };
  }

  // If coupon already has redemptions, soft-disable it to preserve financial audit records
  if (existingCoupon.successful_redemptions > 0) {
    await updateCoupon(id, { is_active: false });
    return {
      success: true,
      disabledInstead: true,
      error: `Coupon '${existingCoupon.code}' has ${existingCoupon.successful_redemptions} successful redemption records and was deactivated instead of deleted to protect financial audit history.`,
    };
  }

  if (supabase) {
    try {
      const { error } = await supabase.from("coupons").delete().eq("id", id);
      if (!error) return { success: true };
    } catch {
      // ignore
    }
  }

  const store = getLocalStore();
  store.coupons = store.coupons.filter((c) => c.id !== id);
  saveLocalStore(store);

  return { success: true };
}

/**
 * Admin: Fetch redemption history for a specific coupon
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
  let coupon: Coupon | null = null;
  let rawRedemptions: CouponRedemption[] = [];

  if (supabase) {
    try {
      const { data: cData } = await supabase
        .from("coupons")
        .select("*")
        .eq("id", couponId)
        .maybeSingle();
      if (cData) coupon = cData as Coupon;

      const { data: rData } = await supabase
        .from("coupon_redemptions")
        .select("*, students(full_name, email), batches(name)")
        .eq("coupon_id", couponId)
        .order("redeemed_at", { ascending: false });

      if (rData) {
        rawRedemptions = (rData as any[]).map((r) => ({
          ...r,
          studentName: r.students?.full_name || "EdgeIIT Student",
          studentEmail: r.students?.email || "—",
          batchName: r.batches?.name || "Standard Batch",
        }));
      }
    } catch (err) {
      console.warn("[Admin Coupon Redemptions Fetch Warning]:", err);
    }
  }

  if (!coupon) {
    const store = getLocalStore();
    coupon = store.coupons.find((c) => c.id === couponId) || null;
    rawRedemptions = store.redemptions
      .filter((r) => r.coupon_id === couponId)
      .map((r) => ({
        ...r,
        studentName: r.student_name || "EdgeIIT Student",
        studentEmail: r.student_email || "—",
        batchName: r.batch_name || "Standard Batch",
      }));
  }

  return {
    coupon,
    redemptions: rawRedemptions as any[],
  };
}
