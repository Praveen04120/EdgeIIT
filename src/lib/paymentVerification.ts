import {
  COURSE_CURRENCY,
  COURSE_PRICE_PAISE,
  getRazorpayClient,
  resolveCourseCatalogItem,
} from "@/lib/razorpay";
import { createRegistrationToken } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getCoursePricingForProgram } from "@/lib/coursePricing";
import { recordCouponRedemption, STANDARD_BATCH_MAP } from "@/lib/coupons";

export interface VerifiedPaymentOutcome {
  httpStatus: number;
  success: boolean;
  verified?: boolean;
  status?: string;
  alreadyRegistered?: boolean;
  studentId?: string;
  orderId?: string;
  paymentId?: string;
  amount?: number;
  currency?: string;
  courseName?: string;
  batchName?: string;
  registrationToken?: string;
  redirectUrl?: string;
  message?: string;
  error?: string;
}

/**
 * Shared server-side payment verification, capture settlement, coupon redemption,
 * and registration token issuer used cleanly by both /api/verify-payment and /api/razorpay/recover-order.
 */
export async function finalizeVerifiedRazorpayPayment(params: {
  orderId: string;
  paymentId: string;
  programIdentifierHint?: string;
  couponCodeHint?: string;
  couponIdHint?: string;
  fullNameHint?: string;
  emailHint?: string;
  phoneHint?: string;
  prefetchedPaymentDetails?: any;
}): Promise<VerifiedPaymentOutcome> {
  const { orderId, paymentId } = params;
  const supabase = getSupabaseServerClient();
  const razorpay = getRazorpayClient();

  // Run upstream Razorpay fetch & order audit lookup concurrently
  const [paymentFetchResult, orderLogResult, enrolledLogResult] = await Promise.all([
    params.prefetchedPaymentDetails
      ? Promise.resolve({ payment: params.prefetchedPaymentDetails, error: null })
      : razorpay
      ? razorpay.payments.fetch(paymentId).then(
          (p) => ({ payment: p, error: null }),
          (err) => ({ payment: null, error: err })
        )
      : Promise.resolve({ payment: null, error: null }),
    supabase && orderId
      ? supabase
          .from("admin_audit_logs")
          .select("details")
          .eq("entity_type", "payments")
          .eq("entity_id", orderId)
          .eq("action", "PAYMENT_ORDER_CREATED")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()
          .then(
            (r) => r.data?.details as Record<string, any> | undefined,
            () => undefined
          )
      : Promise.resolve(undefined),
    supabase && paymentId
      ? supabase
          .from("admin_audit_logs")
          .select("details")
          .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
          .filter("details->>payment_id", "eq", paymentId)
          .limit(1)
          .maybeSingle()
          .then(
            (r) => r.data?.details as Record<string, any> | undefined,
            () => undefined
          )
      : Promise.resolve(undefined),
  ]);

  let paymentDetails: any = paymentFetchResult.payment;
  const orderLog = orderLogResult || null;

  if (razorpay && paymentFetchResult.error) {
    console.warn("[Razorpay Payment Fetch Warning]:", paymentFetchResult.error);
  }

  // Upstream validation when paymentDetails is available from Razorpay
  if (paymentDetails) {
    if (paymentDetails.order_id && paymentDetails.order_id !== orderId) {
      return {
        httpStatus: 400,
        success: false,
        error: "Payment order mismatch detected. Access denied.",
      };
    }

    // Resolve authoritative expected amount cleanly
    let expectedAmountPaise: number | null = null;
    if (typeof orderLog?.amount_paise === "number") {
      expectedAmountPaise = orderLog.amount_paise;
    } else if (typeof orderLog?.amount_inr === "number") {
      expectedAmountPaise = Math.round(orderLog.amount_inr * 100);
    } else if (paymentDetails.notes?.finalInr !== undefined) {
      expectedAmountPaise = Math.round(Number(paymentDetails.notes.finalInr) * 100);
    } else if (razorpay && orderId) {
      try {
        const orderObj = await razorpay.orders.fetch(orderId);
        if (orderObj && typeof orderObj.amount === "number") {
          expectedAmountPaise = orderObj.amount;
        }
      } catch (orderFetchErr) {
        console.warn("[Razorpay Order Fetch Warning]:", orderFetchErr);
      }
    }

    if (expectedAmountPaise === null) {
      const hintProg =
        paymentDetails.notes?.courseId ||
        paymentDetails.notes?.courseName ||
        orderLog?.course_id ||
        params.programIdentifierHint;
      if (hintProg) {
        try {
          const liveP = await getCoursePricingForProgram(hintProg, supabase || undefined);
          const discInr = paymentDetails.notes?.discountInr
            ? Number(paymentDetails.notes.discountInr)
            : 0;
          expectedAmountPaise = Math.max(0, Math.round((liveP.sellingPrice - discInr) * 100));
        } catch {
          // fallback below
        }
      }
    }

    if (expectedAmountPaise === null) {
      expectedAmountPaise = COURSE_PRICE_PAISE;
    }

    if (Number(paymentDetails.amount) !== expectedAmountPaise) {
      return {
        httpStatus: 400,
        success: false,
        error: `Invalid payment amount received. Expected ₹${expectedAmountPaise / 100}, received ₹${
          Number(paymentDetails.amount) / 100
        }.`,
      };
    }

    if (paymentDetails.currency !== COURSE_CURRENCY) {
      return {
        httpStatus: 400,
        success: false,
        error: "Invalid payment currency. Only INR is supported.",
      };
    }

    // Auto-capture authorized payment if needed; re-fetch if concurrent webhook captured first
    if (paymentDetails.status === "authorized" && razorpay) {
      try {
        await razorpay.payments.capture(paymentId, expectedAmountPaise, COURSE_CURRENCY);
        paymentDetails.status = "captured";
      } catch (captureErr) {
        console.warn("[Razorpay Auto-Capture Warning]:", captureErr);
        try {
          paymentDetails = await razorpay.payments.fetch(paymentId);
        } catch {
          // leave status check below to return 202
        }
      }
    }

    if (paymentDetails.status === "failed") {
      return {
        httpStatus: 400,
        success: false,
        status: "failed",
        error: "Payment has failed or was declined by the bank.",
      };
    }

    if (paymentDetails.status !== "captured") {
      return {
        httpStatus: 202,
        success: false,
        status: paymentDetails.status || "processing",
        orderId,
        paymentId,
        message:
          "Payment is currently processing. We will continue automatically as soon as your bank confirms settlement.",
      };
    }
  }

  // Resolve course item & authoritative verified amount
  const programIdentifier =
    paymentDetails?.notes?.courseId ||
    paymentDetails?.notes?.courseName ||
    orderLog?.course_id ||
    orderLog?.batch_name ||
    params.programIdentifierHint ||
    "";

  const courseItem = resolveCourseCatalogItem(programIdentifier);

  const verifiedAmountPaise = paymentDetails
    ? Number(paymentDetails.amount)
    : typeof orderLog?.amount_paise === "number"
    ? orderLog.amount_paise
    : typeof orderLog?.amount_inr === "number"
    ? Math.round(orderLog.amount_inr * 100)
    : COURSE_PRICE_PAISE;

  const verifiedAmountInr = verifiedAmountPaise / 100;

  const customerEmail = paymentDetails?.email || orderLog?.customer_email || params.emailHint || null;
  const customerPhone = paymentDetails?.contact || orderLog?.customer_phone || params.phoneHint || null;
  const rawCustomerName = (
    paymentDetails?.notes?.studentName ||
    orderLog?.customer_name ||
    params.fullNameHint ||
    ""
  ).trim();
  const customerName = rawCustomerName && !rawCustomerName.includes("@") ? rawCustomerName : null;

  const couponCode =
    paymentDetails?.notes?.couponCode || orderLog?.coupon_code || params.couponCodeHint || undefined;
  const couponId =
    paymentDetails?.notes?.couponId || orderLog?.coupon_id || params.couponIdHint || undefined;
  const discountInr =
    paymentDetails?.notes?.discountInr ?? orderLog?.discount_amount_inr ?? undefined;
  const originalPricePaise =
    typeof orderLog?.original_price_inr === "number"
      ? Math.round(orderLog.original_price_inr * 100)
      : paymentDetails?.notes?.originalInr
      ? Math.round(Number(paymentDetails.notes.originalInr) * 100)
      : COURSE_PRICE_PAISE;

  // Record coupon redemption & audit log concurrently where possible
  const sideEffects: Promise<any>[] = [];

  if (couponCode || couponId) {
    const discountAmountPaise =
      discountInr !== undefined && discountInr !== null
        ? Math.round(Number(discountInr) * 100)
        : Math.max(0, originalPricePaise - verifiedAmountPaise);

    sideEffects.push(
      recordCouponRedemption({
        couponId: couponId || undefined,
        couponCode: couponCode || undefined,
        batchId: STANDARD_BATCH_MAP[courseItem.batchName] || "",
        studentName: customerName || undefined,
        studentEmail: customerEmail || "",
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        originalAmountPaise: originalPricePaise,
        discountAmountPaise,
        finalAmountPaise: verifiedAmountPaise,
      }).catch((couponRedeemErr) => {
        console.error("[Coupon Redemption Record Warning]:", couponRedeemErr);
      })
    );
  }

  if (supabase) {
    sideEffects.push(
      (async () => {
        try {
          const { data: existingAudit } = await supabase
            .from("admin_audit_logs")
            .select("id")
            .eq("entity_id", paymentId)
            .eq("action", "RAZORPAY_PAYMENT_VERIFIED")
            .limit(1)
            .maybeSingle();

          if (!existingAudit) {
            await supabase.from("admin_audit_logs").insert({
              action: "RAZORPAY_PAYMENT_VERIFIED",
              entity_type: "payments",
              entity_id: paymentId,
              details: {
                order_id: orderId,
                payment_id: paymentId,
                amount_paise: verifiedAmountPaise,
                amount_inr: verifiedAmountInr,
                coupon_code: couponCode || null,
                currency: COURSE_CURRENCY,
                course_id: courseItem.id,
                course_name: courseItem.name,
                batch_name: courseItem.batchName,
                customer_email: customerEmail,
                customer_phone: customerPhone,
                timestamp: new Date().toISOString(),
              },
            });
          }
        } catch (logErr) {
          console.warn("[Admin Audit Log Warning]:", logErr);
        }
      })()
    );
  }

  await Promise.all(sideEffects);

  const registrationToken = createRegistrationToken({
    orderId,
    paymentId,
    courseId: courseItem.id,
    courseName: courseItem.name,
    batchName: courseItem.batchName,
    examCategory: courseItem.examCategory,
    customerEmail: customerEmail || undefined,
    customerPhone: customerPhone || undefined,
    amountPaise: verifiedAmountPaise,
  });

  const redirectUrl = `/student?reg_token=${encodeURIComponent(registrationToken)}`;

  return {
    httpStatus: 200,
    success: true,
    verified: true,
    status: "captured",
    alreadyRegistered: Boolean(enrolledLogResult?.student_id),
    studentId: enrolledLogResult?.student_id || undefined,
    orderId,
    paymentId,
    amount: verifiedAmountInr,
    currency: COURSE_CURRENCY,
    courseName: courseItem.name,
    batchName: courseItem.batchName,
    registrationToken,
    redirectUrl,
    message: `Thank you for your purchase! Your payment of ₹${verifiedAmountInr} has been successfully verified. Redirecting to student registration...`,
  };
}
