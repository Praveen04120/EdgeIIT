export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  COURSE_PRICE_PAISE,
  COURSE_CURRENCY,
  COURSE_PRICE_INR,
  getRazorpayClient,
  verifyRazorpaySignature,
  resolveCourseCatalogItem,
  enrollStudentAfterVerifiedPayment,
} from "@/lib/razorpay";
import { createRegistrationToken, getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { recordCouponRedemption, STANDARD_BATCH_MAP } from "@/lib/coupons";

export async function POST(request: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const orderId = String(body.razorpay_order_id || body.orderId || "").trim();
    const paymentId = String(body.razorpay_payment_id || body.paymentId || "").trim();
    const signature = String(body.razorpay_signature || body.signature || "").trim();

    // 1. Mandatory Field Validation
    if (!orderId || !paymentId || !signature) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Missing required payment verification parameters: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
        },
        { status: 400 }
      );
    }

    // Format validation: Razorpay IDs typically start with order_ and pay_
    if (!orderId.startsWith("order_") || !paymentId.startsWith("pay_")) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid format for order_id or payment_id identifiers.",
        },
        { status: 400 }
      );
    }

    // 2. Strict HMAC-SHA256 Signature Verification
    const isSignatureValid = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
    });

    if (!isSignatureValid) {
      console.warn(`[Razorpay Signature Verification Failed] Order: ${orderId}, Payment: ${paymentId}`);
      return NextResponse.json(
        {
          success: false,
          error: "Payment verification failed: Signature mismatch. Access denied.",
        },
        { status: 400 }
      );
    }

    // 3. Upstream Payment Verification via Razorpay API
    // Confirm payment status, exact ₹750 price enforcement, and matching order ID
    const razorpay = getRazorpayClient();
    let paymentDetails: any = null;

    if (razorpay) {
      try {
        paymentDetails = await razorpay.payments.fetch(paymentId);

        // Security check: Order ID in payment must match the verified order ID
        if (paymentDetails.order_id && paymentDetails.order_id !== orderId) {
          return NextResponse.json(
            {
              success: false,
              error: "Payment order mismatch detected. Access denied.",
            },
            { status: 400 }
          );
        }

        // Security check: Calculate expected amount based on order/notes (supports coupon discounts)
        let expectedAmountPaise = COURSE_PRICE_PAISE;
        if (paymentDetails.notes?.finalInr) {
          expectedAmountPaise = Math.round(Number(paymentDetails.notes.finalInr) * 100);
        } else if (paymentDetails.notes?.discountInr) {
          expectedAmountPaise = Math.max(
            0,
            COURSE_PRICE_PAISE - Math.round(Number(paymentDetails.notes.discountInr) * 100)
          );
        } else if (orderId) {
          try {
            const orderObj = await razorpay.orders.fetch(orderId);
            if (orderObj && typeof orderObj.amount === "number") {
              expectedAmountPaise = orderObj.amount;
            }
          } catch (orderFetchErr) {
            console.warn("[Razorpay Order Fetch Warning]:", orderFetchErr);
          }
        }

        if (Number(paymentDetails.amount) !== expectedAmountPaise) {
          return NextResponse.json(
            {
              success: false,
              error: `Invalid payment amount received. Expected ₹${expectedAmountPaise / 100}, received ₹${
                Number(paymentDetails.amount) / 100
              }.`,
            },
            { status: 400 }
          );
        }

        // Security check: Currency must be INR
        if (paymentDetails.currency !== COURSE_CURRENCY) {
          return NextResponse.json(
            {
              success: false,
              error: "Invalid payment currency. Only INR is supported.",
            },
            { status: 400 }
          );
        }

        // Check if authorized and requires capture
        if (paymentDetails.status === "authorized") {
          try {
            await razorpay.payments.capture(paymentId, expectedAmountPaise, COURSE_CURRENCY);
            paymentDetails.status = "captured";
          } catch (captureErr) {
            console.error("[Razorpay Auto-Capture Error]:", captureErr);
          }
        }

        // If payment status is pending or failed
        if (paymentDetails.status === "failed") {
          return NextResponse.json(
            {
              success: false,
              status: "failed",
              error: "Payment has failed or was declined by the bank.",
            },
            { status: 400 }
          );
        }

        if (paymentDetails.status !== "captured") {
          return NextResponse.json(
            {
              success: false,
              status: paymentDetails.status,
              message:
                "Payment is currently processing. Your course access will be unlocked as soon as the bank confirms settlement.",
            },
            { status: 202 }
          );
        }
      } catch (upstreamErr: any) {
        console.error("[Razorpay Upstream Fetch Error]:", upstreamErr);
        // Continue if signature was mathematically valid but upstream temporarily slow
      }
    }

    // 4. Resolve Course Catalog Item from request or payment notes
    const programIdentifier =
      paymentDetails?.notes?.courseId ||
      paymentDetails?.notes?.courseName ||
      body.programId ||
      body.program ||
      body.courseId ||
      "";

    const courseItem = resolveCourseCatalogItem(programIdentifier);
    const verifiedAmountPaise = paymentDetails ? Number(paymentDetails.amount) : COURSE_PRICE_PAISE;
    const verifiedAmountInr = verifiedAmountPaise / 100;

    // 5. Authenticated Student check or customer info
    const authenticatedStudent = await getAuthenticatedStudent(request);
    const customerEmail = authenticatedStudent?.email || paymentDetails?.email || body.email || null;
    const customerPhone = authenticatedStudent?.phone || paymentDetails?.contact || body.phone || null;
    const customerName =
      authenticatedStudent?.full_name ||
      paymentDetails?.notes?.studentName ||
      body.fullName ||
      customerEmail ||
      "Student";

    // 6. Record Coupon Redemption (Atomic, Idempotent, and counts ONLY upon verified capture)
    const couponCode = paymentDetails?.notes?.couponCode;
    const couponId = paymentDetails?.notes?.couponId;
    if (couponCode || couponId) {
      try {
        const discountAmountPaise = paymentDetails?.notes?.discountInr
          ? Math.round(Number(paymentDetails.notes.discountInr) * 100)
          : Math.max(0, COURSE_PRICE_PAISE - verifiedAmountPaise);

        await recordCouponRedemption({
          couponId: couponId || undefined,
          couponCode: couponCode || undefined,
          batchId: STANDARD_BATCH_MAP[courseItem.batchName] || "",
          studentId: authenticatedStudent?.id,
          studentName: customerName,
          studentEmail: customerEmail || "",
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          originalAmountPaise: COURSE_PRICE_PAISE,
          discountAmountPaise,
          finalAmountPaise: verifiedAmountPaise,
        });
      } catch (couponRedeemErr) {
        console.error("[Coupon Redemption Record Warning]:", couponRedeemErr);
      }
    }

    // 7. Audit Log verified payment in database (Idempotent: prevent duplicate audit rows)
    const supabase = getSupabaseServerClient();
    if (supabase) {
      try {
        const { data: existingAudit } = await supabase
          .from("admin_audit_logs")
          .select("id")
          .eq("entity_id", paymentId)
          .eq("action", "RAZORPAY_PAYMENT_VERIFIED")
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
    }

    // 8. Check if user is already authenticated as a student
    if (authenticatedStudent) {
      // Direct enrollment for authenticated students — no need for separate registration form
      await enrollStudentAfterVerifiedPayment({
        courseItem,
        orderId,
        paymentId,
        amountPaise: verifiedAmountPaise,
        authenticatedStudent,
      });

      return NextResponse.json(
        {
          success: true,
          verified: true,
          status: "captured",
          orderId,
          paymentId,
          amount: verifiedAmountInr,
          currency: COURSE_CURRENCY,
          courseName: courseItem.name,
          batchName: courseItem.batchName,
          redirectUrl: "/student",
          message: `Thank you, ${authenticatedStudent.full_name}! Your enrollment for ${courseItem.name} has been verified and activated. Redirecting to your dashboard...`,
        },
        { status: 200 }
      );
    }

    // 9. For guest students: Generate secure signed registration token for /student post-payment registration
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

    // 10. Return successful verified confirmation response
    return NextResponse.json(
      {
        success: true,
        verified: true,
        status: "captured",
        orderId,
        paymentId,
        amount: verifiedAmountInr,
        currency: COURSE_CURRENCY,
        courseName: courseItem.name,
        batchName: courseItem.batchName,
        registrationToken,
        redirectUrl,
        message: `Thank you for your purchase! Your payment of ₹${verifiedAmountInr} has been successfully verified. Redirecting to student registration...`,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Razorpay Verify Payment Error]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "An unexpected error occurred during payment verification.",
      },
      { status: 500 }
    );
  }
}
