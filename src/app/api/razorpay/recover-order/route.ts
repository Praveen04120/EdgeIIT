export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getRazorpayClient, isRazorpayConfigured } from "@/lib/razorpay";
import { finalizeVerifiedRazorpayPayment } from "@/lib/paymentVerification";

/**
 * Trusted backend recovery endpoint for interrupted callbacks, browser refreshes,
 * UPI app switches, or modal closes right after bank confirmation.
 * Queries Razorpay directly using server credentials — never trusts browser status.
 */
export async function POST(request: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    const orderId = String(body.orderId || body.razorpay_order_id || "").trim();
    if (!orderId || !orderId.startsWith("order_")) {
      return NextResponse.json(
        { success: false, error: "A valid Razorpay Order ID (order_...) is required." },
        { status: 400 }
      );
    }

    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { success: false, error: "Payment gateway credentials not configured." },
        { status: 503 }
      );
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      return NextResponse.json(
        { success: false, error: "Payment gateway temporarily unavailable." },
        { status: 500 }
      );
    }

    const [orderObj, paymentsList] = await Promise.all([
      razorpay.orders.fetch(orderId),
      razorpay.orders.fetchPayments(orderId),
    ]);

    const items: any[] = Array.isArray(paymentsList?.items) ? paymentsList.items : [];

    // Prefer captured -> authorized -> created -> failed
    const capturedPayment = items.find((p) => p.status === "captured");
    const authorizedPayment = items.find((p) => p.status === "authorized");
    const pendingPayment = items.find((p) => p.status === "created");
    const targetPayment = capturedPayment || authorizedPayment || pendingPayment;

    if (!targetPayment) {
      const failedPayment = items[0];
      if (failedPayment && failedPayment.status === "failed") {
        return NextResponse.json(
          {
            success: false,
            status: "failed",
            orderId,
            error:
              failedPayment.error_description ||
              "Payment was declined or failed at the bank. No course fee was captured.",
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          status: orderObj?.status === "paid" ? "processing" : "unpaid",
          orderId,
          message:
            orderObj?.status === "paid"
              ? "Payment confirmation is still settling with the bank."
              : "No captured payment was found for this checkout order.",
        },
        { status: orderObj?.status === "paid" ? 202 : 200 }
      );
    }

    const outcome = await finalizeVerifiedRazorpayPayment({
      orderId,
      paymentId: targetPayment.id,
      programIdentifierHint: body.programId ? String(body.programId) : undefined,
      couponCodeHint: body.couponCode ? String(body.couponCode) : undefined,
      prefetchedPaymentDetails: targetPayment,
    });

    return NextResponse.json(outcome, { status: outcome.httpStatus });
  } catch (error: any) {
    console.error("[Razorpay Recover Order Error]:", error);
    return NextResponse.json(
      {
        success: false,
        status: "temporary_error",
        error: "Temporarily unable to confirm payment status. Please retry verification cleanly.",
      },
      { status: 502 }
    );
  }
}
