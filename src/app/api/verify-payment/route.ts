export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { verifyRazorpaySignature } from "@/lib/razorpay";
import { finalizeVerifiedRazorpayPayment } from "@/lib/paymentVerification";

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

    const orderId = String(
      body.razorpay_order_id ||
      body.razorpayOrderId ||
      body.orderCreationId ||
      body.orderId ||
      body.order_id ||
      ""
    ).trim();
    const paymentId = String(
      body.razorpay_payment_id ||
      body.razorpayPaymentId ||
      body.paymentId ||
      body.payment_id ||
      ""
    ).trim();
    const signature = String(
      body.razorpay_signature ||
      body.razorpaySignature ||
      body.signature ||
      ""
    ).trim();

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

    // 3. Server Verification, Capture, Coupon Sync & Token Issuance
    const outcome = await finalizeVerifiedRazorpayPayment({
      orderId,
      paymentId,
      programIdentifierHint: String(body.programId || body.program || body.courseId || "").trim() || undefined,
      couponCodeHint: body.couponCode ? String(body.couponCode).trim() : undefined,
      couponIdHint: body.couponId ? String(body.couponId).trim() : undefined,
      fullNameHint: body.fullName ? String(body.fullName).trim() : undefined,
      emailHint: body.email ? String(body.email).trim() : undefined,
      phoneHint: body.phone ? String(body.phone).trim() : undefined,
    });

    const { httpStatus, ...payload } = outcome;
    return NextResponse.json(payload, { status: httpStatus });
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
