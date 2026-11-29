export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getRazorpayClient, resolveCourseCatalogItem, COURSE_PRICE_PAISE } from "@/lib/razorpay";
import { createRegistrationToken } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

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

    const paymentId = String(body.paymentId || "").trim();

    if (!paymentId || !paymentId.startsWith("pay_")) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter a valid Razorpay Payment ID starting with 'pay_'. You can find this in your payment SMS/email receipt.",
        },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    const razorpay = getRazorpayClient();

    if (!razorpay) {
      return NextResponse.json(
        { success: false, error: "Payment verification service temporarily offline." },
        { status: 503 }
      );
    }

    // 1. Fetch payment details directly from upstream Razorpay
    let paymentDetails: any = null;
    try {
      paymentDetails = await razorpay.payments.fetch(paymentId);
    } catch (err: any) {
      console.warn("[Payment Resume Fetch Error]:", err?.error || err);
      return NextResponse.json(
        {
          success: false,
          error: "No verified payment found matching this Payment ID. Please check the ID and try again.",
        },
        { status: 404 }
      );
    }

    // Check payment capture & price
    if (!paymentDetails || paymentDetails.status !== "captured") {
      return NextResponse.json(
        {
          success: false,
          error: `Payment status is '${paymentDetails?.status || "unconfirmed"}'. Only captured payments can be registered.`,
        },
        { status: 400 }
      );
    }

    const amountPaise = Number(paymentDetails.amount ?? 0);
    if (amountPaise < 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid payment amount.",
        },
        { status: 400 }
      );
    }

    // 2. Check if already enrolled in Supabase
    if (supabase) {
      const { data: existingAudit } = await supabase
        .from("admin_audit_logs")
        .select("details")
        .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
        .filter("details->>payment_id", "eq", paymentId)
        .maybeSingle();

      if (existingAudit && (existingAudit.details as any)?.student_id) {
        return NextResponse.json({
          success: true,
          alreadyEnrolled: true,
          studentId: (existingAudit.details as any).student_id,
          message: `Your account is already active under Student ID: ${(existingAudit.details as any).student_id}. Please sign in with your credentials.`,
        });
      }
    }

    // 3. Issue a fresh Registration Token for this verified payment
    const notes = paymentDetails.notes || {};
    let programIdentifier = notes.courseId || notes.courseName || notes.batchName || "";

    if (!programIdentifier && supabase && paymentDetails.order_id) {
      try {
        const { data: orderLog } = await supabase
          .from("admin_audit_logs")
          .select("details")
          .eq("entity_type", "payments")
          .eq("entity_id", paymentDetails.order_id)
          .eq("action", "PAYMENT_ORDER_CREATED")
          .maybeSingle();

        if (orderLog?.details) {
          const d = orderLog.details as any;
          programIdentifier = d.course_id || d.batch_name || d.course_name || "";
        }
      } catch (err) {
        console.warn("[Resume Order Log Fetch Warning]:", err);
      }
    }

    const courseItem = resolveCourseCatalogItem(programIdentifier);

    const registrationToken = createRegistrationToken({
      orderId: String(paymentDetails.order_id || ""),
      paymentId: paymentDetails.id,
      courseId: courseItem.id,
      courseName: courseItem.name,
      batchName: courseItem.batchName,
      examCategory: courseItem.examCategory,
      customerEmail: paymentDetails.email || undefined,
      customerPhone: paymentDetails.contact || undefined,
      amountPaise,
    });

    return NextResponse.json({
      success: true,
      canRegister: true,
      registrationToken,
      redirectUrl: `/student?reg_token=${encodeURIComponent(registrationToken)}`,
      courseName: courseItem.name,
      batchName: courseItem.batchName,
      message: "Payment verified successfully. Please complete your registration.",
    });
  } catch (error: any) {
    console.error("[Resume Registration Error]:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while looking up payment." },
      { status: 500 }
    );
  }
}
