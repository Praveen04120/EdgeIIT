export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  COURSE_PRICE_PAISE,
  verifyRazorpayWebhookSignature,
  resolveCourseCatalogItem,
  enrollStudentAfterVerifiedPayment,
} from "@/lib/razorpay";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getCoursePricingForProgram } from "@/lib/coursePricing";
import { recordCouponRedemption, STANDARD_BATCH_MAP } from "@/lib/coupons";

/**
 * Health check endpoint for verifying webhook availability
 */
export async function GET() {
  const isConfigured = Boolean(
    process.env.RAZORPAY_WEBHOOK_SECRET &&
      !process.env.RAZORPAY_WEBHOOK_SECRET.includes("placeholder")
  );

  return NextResponse.json(
    {
      status: "active",
      endpoint: "/api/razorpay/webhook",
      webhookSecretConfigured: isConfigured,
      supportedEvents: ["payment.captured", "payment.failed", "order.paid"],
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}

/**
 * Secure Razorpay Webhook Handler
 * Listens for payment.captured and order.paid events
 * Authenticates using HMAC-SHA256 signature with RAZORPAY_WEBHOOK_SECRET
 */
export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    // 1. Enforce Webhook Secret Configuration
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!webhookSecret || webhookSecret.includes("placeholder")) {
      console.error("[Razorpay Webhook Error]: RAZORPAY_WEBHOOK_SECRET is not configured on server.");
      return NextResponse.json(
        {
          success: false,
          error: "Webhook secret is not configured on the server. Please set RAZORPAY_WEBHOOK_SECRET.",
        },
        { status: 503 }
      );
    }

    // 2. Enforce Signature Header
    if (!signature) {
      console.warn("[Razorpay Webhook Error]: Missing x-razorpay-signature header.");
      return NextResponse.json(
        { success: false, error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    // 3. Verify HMAC-SHA256 Signature (Timing-safe comparison)
    const isSignatureValid = verifyRazorpayWebhookSignature({
      rawBody,
      signature,
    });

    if (!isSignatureValid) {
      console.warn("[Razorpay Webhook Error]: Invalid HMAC signature received.");
      return NextResponse.json(
        { success: false, error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    // 4. Parse Event Payload
    let event: any = null;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload in request body" },
        { status: 400 }
      );
    }

    const eventType = String(event.event || "");
    console.log(`[Razorpay Webhook] Verified event: ${eventType} (ID: ${event.id || "N/A"})`);

    // 5. Duplicate Webhook Idempotency Guard
    const supabase = getSupabaseServerClient();
    const paymentEntity = event.payload?.payment?.entity;
    const orderEntity = event.payload?.order?.entity;
    const paymentId = String(paymentEntity?.id || "");
    const orderId = String(paymentEntity?.order_id || orderEntity?.id || "");

    if (supabase && paymentId && (eventType === "payment.captured" || eventType === "order.paid")) {
      try {
        const { data: existingAudit } = await supabase
          .from("admin_audit_logs")
          .select("id")
          .eq("entity_id", paymentId)
          .eq("action", "RAZORPAY_WEBHOOK_PROCESSED")
          .maybeSingle();

        if (existingAudit) {
          console.log(`[Razorpay Webhook] Duplicate webhook received for payment ${paymentId}; acknowledged idempotently.`);
          return NextResponse.json(
            { success: true, received: true, event: eventType, duplicate: true },
            { status: 200 }
          );
        }
      } catch (idempErr) {
        console.warn("[Razorpay Webhook Idempotency Warning]:", idempErr);
      }
    }

    // 6. Handle payment.captured or order.paid
    if (eventType === "payment.captured" || eventType === "order.paid") {
      const amountPaise = Number(paymentEntity?.amount || orderEntity?.amount || 0);
      const notes = paymentEntity?.notes || orderEntity?.notes || {};

      // Calculate expected amount (supports dynamic batch pricing and coupon discounts)
      let expectedPaise: number | null = null;
      if (notes.finalInr) {
        expectedPaise = Math.round(Number(notes.finalInr) * 100);
      } else if (orderEntity?.amount && typeof orderEntity.amount === "number") {
        expectedPaise = orderEntity.amount;
      }

      let orderLogDetails: any = null;
      if (supabase && orderId) {
        try {
          const { data: orderLog } = await supabase
            .from("admin_audit_logs")
            .select("details")
            .eq("entity_type", "payments")
            .eq("entity_id", orderId)
            .eq("action", "PAYMENT_ORDER_CREATED")
            .maybeSingle();

          if (orderLog?.details) {
            orderLogDetails = orderLog.details;
            if (expectedPaise === null) {
              if (typeof orderLogDetails.amount_paise === "number") {
                expectedPaise = orderLogDetails.amount_paise;
              } else if (typeof orderLogDetails.amount_inr === "number") {
                expectedPaise = Math.round(orderLogDetails.amount_inr * 100);
              }
            }
          }
        } catch (err) {
          console.warn("[Webhook Order Log Lookup Warning]:", err);
        }
      }

      if (expectedPaise === null) {
        const hintProg =
          notes.courseId ||
          notes.courseName ||
          notes.batchName ||
          orderLogDetails?.course_id ||
          orderLogDetails?.batch_name ||
          "";
        if (hintProg) {
          try {
            const liveP = await getCoursePricingForProgram(hintProg, supabase || undefined);
            const discInr = notes.discountInr ? Number(notes.discountInr) : 0;
            expectedPaise = Math.max(0, Math.round((liveP.sellingPrice - discInr) * 100));
          } catch {
            // fallback below
          }
        }
      }

      if (expectedPaise === null && notes.discountInr) {
        expectedPaise = Math.max(0, COURSE_PRICE_PAISE - Math.round(Number(notes.discountInr) * 100));
      }

      if (expectedPaise === null) {
        expectedPaise = COURSE_PRICE_PAISE;
      }

      if (amountPaise === expectedPaise && orderId && paymentId) {
        const programIdentifier =
          notes.courseId ||
          notes.courseName ||
          notes.batchName ||
          orderLogDetails?.course_id ||
          orderLogDetails?.batch_name ||
          "";
        const courseItem = resolveCourseCatalogItem(programIdentifier);

        // Record coupon redemption atomically if coupon notes present (idempotent)
        let couponCode =
          notes.couponCode ||
          paymentEntity?.notes?.couponCode ||
          orderEntity?.notes?.couponCode ||
          orderLogDetails?.coupon_code;
        let couponId =
          notes.couponId ||
          paymentEntity?.notes?.couponId ||
          orderEntity?.notes?.couponId ||
          orderLogDetails?.coupon_id;
        let discountInr =
          notes.discountInr ||
          paymentEntity?.notes?.discountInr ||
          orderEntity?.notes?.discountInr ||
          orderLogDetails?.discount_amount_inr;

        let originalAmountPaise = typeof orderLogDetails?.original_price_inr === "number"
          ? Math.round(orderLogDetails.original_price_inr * 100)
          : COURSE_PRICE_PAISE;

        if (couponCode || couponId) {
          try {
            const discountAmountPaise = discountInr
              ? Math.round(Number(discountInr) * 100)
              : Math.max(0, originalAmountPaise - amountPaise);

            await recordCouponRedemption({
              couponId: couponId || undefined,
              couponCode: couponCode || undefined,
              batchId: STANDARD_BATCH_MAP[courseItem.batchName] || "",
              studentName: notes.studentName || paymentEntity?.notes?.studentName || "",
              studentEmail: notes.studentEmail || paymentEntity?.email || "",
              razorpayOrderId: orderId,
              razorpayPaymentId: paymentId,
              originalAmountPaise,
              discountAmountPaise,
              finalAmountPaise: amountPaise,
            });
          } catch (couponRedeemErr) {
            console.error("[Razorpay Webhook Coupon Redemption Warning]:", couponRedeemErr);
          }
        }

        // Idempotently ensure student enrollment is marked verified in Supabase
        const enrollResult = await enrollStudentAfterVerifiedPayment({
          courseItem,
          orderId,
          paymentId,
          amountPaise,
          fullName: notes.studentName || paymentEntity?.notes?.studentName,
          email: notes.studentEmail || paymentEntity?.email,
          phone: notes.studentPhone || paymentEntity?.contact,
          targetExam: courseItem.examCategory,
        });

        if (!enrollResult.success && supabase) {
          try {
            await supabase.from("admin_audit_logs").insert({
              action: "PAYMENT_ACTIVATION_PENDING",
              entity_type: "payments",
              entity_id: paymentId,
              details: {
                order_id: orderId,
                payment_id: paymentId,
                amount_paise: amountPaise,
                amount_inr: amountPaise / 100,
                course_id: courseItem.id,
                course_name: courseItem.name,
                batch_name: courseItem.batchName,
                customer_email: notes.studentEmail || paymentEntity?.email || null,
                customer_phone: notes.studentPhone || paymentEntity?.contact || null,
                coupon_code: couponCode || null,
                reason: enrollResult.error || "Awaiting student registration details submission",
                timestamp: new Date().toISOString(),
              },
            });
          } catch (pendingErr) {
            console.warn("[Webhook Payment Activation Pending Log Warning]:", pendingErr);
          }
        }

        // Audit log in database
        if (supabase) {
          await supabase.from("admin_audit_logs").insert({
            action: "RAZORPAY_WEBHOOK_PROCESSED",
            entity_type: "payments",
            entity_id: paymentId,
            details: {
              event: eventType,
              order_id: orderId,
              payment_id: paymentId,
              amount: amountPaise / 100,
              coupon_code: couponCode || null,
              currency: "INR",
              batch_name: courseItem.batchName,
              timestamp: new Date().toISOString(),
            },
          });
        }
      }
    }

    // 7. Handle payment.failed explicitly (Do NOT grant enrollment)
    if (eventType === "payment.failed") {
      const amountPaise = Number(paymentEntity?.amount || 0);
      const errorCode = String(paymentEntity?.error_code || "PAYMENT_FAILED");
      const errorDesc = String(
        paymentEntity?.error_description || "Payment was declined or failed at the bank/gateway level."
      );

      console.warn(`[Razorpay Webhook] Handled payment.failed for payment: ${paymentId}, order: ${orderId}. Reason: ${errorDesc}`);

      if (supabase && paymentId) {
        try {
          await supabase.from("admin_audit_logs").insert({
            action: "RAZORPAY_PAYMENT_FAILED",
            entity_type: "payments",
            entity_id: paymentId,
            details: {
              event: eventType,
              order_id: orderId,
              payment_id: paymentId,
              amount: amountPaise / 100,
              currency: "INR",
              error_code: errorCode,
              error_description: errorDesc,
              timestamp: new Date().toISOString(),
            },
          });
        } catch (failLogErr) {
          console.warn("[Razorpay Webhook Failed Payment Log Warning]:", failLogErr);
        }
      }
    }

    // Respond HTTP 200 OK to acknowledge receipt
    return NextResponse.json(
      { success: true, received: true, event: eventType },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Razorpay Webhook Exception]:", error);
    return NextResponse.json(
      { success: false, error: "Internal error processing webhook" },
      { status: 500 }
    );
  }
}
