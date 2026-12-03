export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  COURSE_PRICE_PAISE,
  COURSE_CURRENCY,
  COURSE_PRICE_INR,
  getRazorpayClient,
  getRazorpayPublicKey,
  isRazorpayConfigured,
  resolveCourseCatalogItem,
  enrollStudentAfterVerifiedPayment,
} from "@/lib/razorpay";
import { createRegistrationToken } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { validateCoupon, recordCouponRedemption, STANDARD_BATCH_MAP } from "@/lib/coupons";
import { getCoursePricingForProgram, calculateStackedPricing } from "@/lib/coursePricing";

// In-process deduplication for concurrent identical order clicks within the same server instance
const inflightCreateOrders = new Map<string, Promise<NextResponse>>();

export async function POST(request: NextRequest) {
  try {
    // 1. Verify Razorpay credentials configuration
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Razorpay payment gateway credentials are not configured on the server. Please configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.local.",
        },
        { status: 503 }
      );
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        {
          success: false,
          error: "Failed to initialize payment gateway service.",
        },
        { status: 500 }
      );
    }

    // 2. Parse and validate request payload
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    // 3. Resolve course catalog item (Fixed ₹750 price strictly enforced)
    const programIdentifier = body.programId || body.program || body.courseId || "";
    const courseItem = resolveCourseCatalogItem(programIdentifier);

    // 4. Guest prefill info (optional, never inherit previous student's identity)
    const customerName = String(body.fullName || body.customerName || "").trim();
    const customerEmail = String(body.email || body.customerEmail || "").trim().toLowerCase();
    const customerPhone = String(body.phone || body.customerPhone || "").replace(/\D/g, "");

    // Validate email if provided
    if (customerEmail && !customerEmail.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    // 5. Coupon validation, live pricing & optional idempotency lookup in parallel
    const couponCode = String(body.couponCode || "").trim().toUpperCase();
    const idempotencyKey = String(body.idempotencyKey || "").trim().slice(0, 96);
    const supabaseClient = getSupabaseServerClient();

    const executeCreateOrder = async (): Promise<NextResponse> => {
      let discountAmountInr = 0;
      let discountPercentage = 0;
      let validatedCoupon: any = null;

      const [couponValidation, coursePricing, existingOrderAudit] = await Promise.all([
        couponCode
          ? validateCoupon(couponCode, programIdentifier)
          : Promise.resolve(null),
        getCoursePricingForProgram(programIdentifier, supabaseClient || undefined),
        idempotencyKey && supabaseClient
          ? supabaseClient
              .from("admin_audit_logs")
              .select("entity_id, details, created_at")
              .eq("entity_type", "payments")
              .eq("action", "PAYMENT_ORDER_CREATED")
              .filter("details->>idempotency_key", "eq", idempotencyKey)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle()
              .then(
                (r) => r.data,
                () => null
              )
          : Promise.resolve(null),
      ]);

      if (couponCode && couponValidation) {
        if (!couponValidation.valid) {
          console.log(
            `[Create Order Referral Diagnostic] Code: '${couponCode}', Program: '${programIdentifier}', Internal Reason: '${couponValidation.error}'`
          );
          return NextResponse.json(
            {
              success: false,
              error: "Invalid referral code.",
            },
            { status: 400 }
          );
        }

        validatedCoupon = couponValidation.coupon;
        discountAmountInr = couponValidation.discountAmount;
        discountPercentage = couponValidation.discountPercentage;
      }

      // Protect open checkout modals against silent stale-price charge mismatch
      if (
        body.expectedSellingPrice !== undefined &&
        body.expectedSellingPrice !== null &&
        Number.isFinite(Number(body.expectedSellingPrice)) &&
        Math.round(Number(body.expectedSellingPrice)) !== coursePricing.sellingPrice
      ) {
        return NextResponse.json(
          {
            success: false,
            priceChanged: true,
            updatedPricing: coursePricing,
            error: `Course pricing was recently updated to ₹${coursePricing.sellingPrice}. Your checkout summary has been refreshed—please review and proceed again.`,
          },
          { status: 409 }
        );
      }

      const stacked = calculateStackedPricing(
        coursePricing.actualPrice,
        coursePricing.discountedPrice,
        discountAmountInr
      );

      const originalPriceInr = stacked.actualPrice;
      const discountedPriceInr = stacked.discountedPrice;
      const courseDiscountInr = stacked.courseDiscount;
      const finalPriceInr = stacked.finalPrice;
      const totalDiscountInr = stacked.totalDiscount;
      const finalPricePaise = Math.round(finalPriceInr * 100);

      // Idempotently reuse a fresh unpaid Razorpay order if repeated click slipped through
      if (
        finalPricePaise > 0 &&
        existingOrderAudit?.details &&
        existingOrderAudit.entity_id
      ) {
        const prev = existingOrderAudit.details as Record<string, any>;
        const ageMs = Date.now() - new Date(existingOrderAudit.created_at).getTime();
        const matchesSameRequest =
          ageMs < 15 * 60 * 1000 &&
          prev.course_id === courseItem.id &&
          (prev.coupon_code || "") === (validatedCoupon ? validatedCoupon.code : "") &&
          Number(prev.amount_paise) === finalPricePaise;

        if (matchesSameRequest) {
          try {
            const existingRzpOrder = await razorpay.orders.fetch(existingOrderAudit.entity_id);
            if (existingRzpOrder && existingRzpOrder.status === "created") {
              return NextResponse.json(
                {
                  success: true,
                  idempotent: true,
                  orderId: existingRzpOrder.id,
                  amount: existingRzpOrder.amount,
                  currency: existingRzpOrder.currency,
                  keyId: getRazorpayPublicKey(),
                  pricing: {
                    originalPriceInr,
                    discountedPriceInr,
                    courseDiscountInr,
                    discountAmountInr,
                    discountPercentage,
                    totalDiscountInr,
                    finalPriceInr,
                    finalPricePaise,
                    couponCode: validatedCoupon ? validatedCoupon.code : null,
                  },
                  course: {
                    id: courseItem.id,
                    name: courseItem.name,
                    batchName: courseItem.batchName,
                    priceInr: finalPriceInr,
                    originalPriceInr,
                    discountAmountInr,
                    discountPercentage,
                    description: courseItem.description,
                  },
                  prefill: {
                    name: customerName,
                    email: customerEmail,
                    contact: customerPhone,
                  },
                },
                { status: 200 }
              );
            }
          } catch {
            // Fall through and issue fresh order if upstream fetch failed
          }
        }
      }

    // 6. Handle 100% Free Coupon (Zero Amount Order)
    // Razorpay does not accept ₹0 orders. We process 100% free coupons via direct secure zero-payment onboarding.
    if (finalPricePaise === 0) {
      if (!validatedCoupon) {
        return NextResponse.json(
          {
            success: false,
            error: "Zero-rupee enrollment requires a valid full-discount coupon code.",
          },
          { status: 400 }
        );
      }

      const freePaymentId = `pay_free_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      const freeOrderId = `order_free_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
      const batchId = STANDARD_BATCH_MAP[courseItem.batchName] || "";

      // Atomically record redemption in Supabase
      await recordCouponRedemption({
        couponId: validatedCoupon.id,
        couponCode: validatedCoupon.code,
        batchId,
        razorpayOrderId: freeOrderId,
        razorpayPaymentId: freePaymentId,
        originalAmountPaise: originalPriceInr * 100,
        discountAmountPaise: totalDiscountInr * 100,
        finalAmountPaise: 0,
      });

      // Audit log zero-payment transaction in Supabase
      const supabase = getSupabaseServerClient();
      if (supabase) {
        try {
          await supabase.from("admin_audit_logs").insert({
            action: "ZERO_PAYMENT_PURCHASE_COMPLETED",
            entity_type: "payments",
            entity_id: freePaymentId,
            details: {
              order_id: freeOrderId,
              payment_id: freePaymentId,
              amount_paise: 0,
              amount_inr: 0,
              original_price: originalPriceInr,
              discount_amount: discountAmountInr,
              coupon_code: validatedCoupon.code,
              currency: COURSE_CURRENCY,
              course_id: courseItem.id,
              course_name: courseItem.name,
              batch_name: courseItem.batchName,
              is_zero_payment: true,
              terms_accepted: Boolean(body.termsAccepted),
              policy_version: body.policyVersion ? String(body.policyVersion) : "2026.11",
              terms_accepted_at: body.termsAcceptedAt || new Date().toISOString(),
              timestamp: new Date().toISOString(),
            },
          });
        } catch (auditErr) {
          console.warn("[Zero Payment Audit Warning]:", auditErr);
        }
      }

      // Generate a fresh, purchase-specific registration token for student details onboarding
      const registrationToken = createRegistrationToken({
        orderId: freeOrderId,
        paymentId: freePaymentId,
        courseId: courseItem.id,
        courseName: courseItem.name,
        batchName: courseItem.batchName,
        examCategory: courseItem.examCategory,
        amountPaise: 0,
      });

      const redirectUrl = `/student?reg_token=${encodeURIComponent(registrationToken)}`;

      return NextResponse.json(
        {
          success: true,
          isFree: true,
          isZeroPayment: true,
          amount: 0,
          orderId: freeOrderId,
          paymentId: freePaymentId,
          registrationToken,
          pricing: {
            originalPriceInr,
            discountAmountInr,
            discountPercentage: 100,
            finalPriceInr: 0,
            finalPricePaise: 0,
            couponCode: validatedCoupon.code,
          },
          redirectUrl,
          message: `Congratulations! Coupon ${validatedCoupon.code} applied for 100% discount. Redirecting to student registration...`,
        },
        { status: 200 }
      );
    }

    // 7. Generate unique, safe receipt ID (max 40 chars as per Razorpay standard)
    const randomSuffix = crypto.randomBytes(4).toString("hex");
    const receipt = `rcpt_${Date.now()}_${randomSuffix}`.substring(0, 40);

    // 8. Create Order via official Razorpay SDK
    // Amount is calculated dynamically on the server: finalPricePaise (e.g., 25000 paise for ₹250)
    // Client amounts are NEVER trusted.
    const orderNotes: Record<string, string> = {
      courseId: courseItem.id,
      courseName: courseItem.name,
      batchName: courseItem.batchName,
      examCategory: courseItem.examCategory,
      priceInr: String(COURSE_PRICE_INR),
      originalInr: String(originalPriceInr),
      finalInr: String(finalPriceInr),
      studentName: customerName || "",
      studentEmail: customerEmail || "",
      studentPhone: customerPhone || "",
      termsAccepted: body.termsAccepted ? "true" : "false",
      policyVersion: body.policyVersion ? String(body.policyVersion) : "2026.11",
      termsAcceptedAt: body.termsAcceptedAt ? String(body.termsAcceptedAt) : new Date().toISOString(),
    };

    if (validatedCoupon) {
      orderNotes.couponCode = validatedCoupon.code;
      orderNotes.couponId = validatedCoupon.id;
      orderNotes.discountInr = String(discountAmountInr);
      orderNotes.discountPercentage = String(discountPercentage);
    }

    const orderOptions = {
      amount: finalPricePaise,
      currency: COURSE_CURRENCY,
      receipt,
      notes: orderNotes,
    };

    const order = await razorpay.orders.create(orderOptions);

    if (!order || !order.id) {
      return NextResponse.json(
        { success: false, error: "Failed to create order with Razorpay." },
        { status: 502 }
      );
    }

    // Durably record created order in database audit log for reliable recovery
    if (supabaseClient) {
      try {
        await supabaseClient.from("admin_audit_logs").insert({
          action: "PAYMENT_ORDER_CREATED",
          entity_type: "payments",
          entity_id: order.id,
          details: {
            order_id: order.id,
            amount_paise: finalPricePaise,
            amount_inr: finalPriceInr,
            original_price_inr: originalPriceInr,
            discount_amount_inr: discountAmountInr,
            coupon_code: validatedCoupon ? validatedCoupon.code : null,
            coupon_id: validatedCoupon ? validatedCoupon.id : null,
            course_id: courseItem.id,
            course_name: courseItem.name,
            batch_name: courseItem.batchName,
            exam_category: courseItem.examCategory,
            customer_name: customerName || null,
            customer_email: customerEmail || null,
            customer_phone: customerPhone || null,
            terms_accepted: body.termsAccepted ? true : false,
            policy_version: body.policyVersion ? String(body.policyVersion) : "2026.11",
            idempotency_key: idempotencyKey || null,
            timestamp: new Date().toISOString(),
          },
        });
      } catch (orderAuditErr) {
        console.warn("[Create Order Audit Warning]:", orderAuditErr);
      }
    }

    // 9. Return required checkout details (NEVER leak secrets)
    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        amount: order.amount, // discounted paise
        currency: order.currency, // INR
        keyId: getRazorpayPublicKey(),
        pricing: {
          originalPriceInr,
          discountedPriceInr,
          courseDiscountInr,
          discountAmountInr,
          discountPercentage,
          totalDiscountInr,
          finalPriceInr,
          finalPricePaise,
          couponCode: validatedCoupon ? validatedCoupon.code : null,
        },
        course: {
          id: courseItem.id,
          name: courseItem.name,
          batchName: courseItem.batchName,
          priceInr: finalPriceInr,
          originalPriceInr,
          discountAmountInr,
          discountPercentage,
          description: courseItem.description,
        },
        prefill: {
          name: customerName,
          email: customerEmail,
          contact: customerPhone,
        },
      },
      { status: 200 }
    );
    };

    if (!idempotencyKey) {
      return await executeCreateOrder();
    }

    const inflight = inflightCreateOrders.get(idempotencyKey);
    if (inflight) {
      return (await inflight).clone();
    }

    const runPromise = executeCreateOrder().finally(() => {
      inflightCreateOrders.delete(idempotencyKey);
    });
    inflightCreateOrders.set(idempotencyKey, runPromise);
    return (await runPromise).clone();
  } catch (error: any) {
    console.error("[Razorpay Create Order Error]:", error?.statusCode || error?.status, error?.error || error?.message);

    // 1. Razorpay API Authentication / Key Pair Authorization failure (HTTP 401)
    if (error?.statusCode === 401) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Payment gateway authorization failed. Please check your Razorpay API keys.",
        },
        { status: 502 }
      );
    }

    // 2. Bad Request or validation failure from upstream gateway
    if (error?.statusCode === 400 || error?.error?.code === "BAD_REQUEST_ERROR") {
      return NextResponse.json(
        {
          success: false,
          error:
            error?.error?.description || "Unable to initialize payment order. Please try again.",
        },
        { status: 400 }
      );
    }

    // 3. Fallback server/network error
    return NextResponse.json(
      {
        success: false,
        error: "Failed to initialize payment gateway service. Please try again shortly.",
      },
      { status: 500 }
    );
  }
}
