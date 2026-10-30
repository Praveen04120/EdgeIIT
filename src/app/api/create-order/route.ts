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
} from "@/lib/razorpay";
import { getAuthenticatedStudent } from "@/lib/studentAuth";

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

    // 4. Authenticated Student check or guest prefill info (optional)
    const authenticatedStudent = await getAuthenticatedStudent(request);

    const customerName = authenticatedStudent?.full_name || String(body.fullName || "").trim();
    const customerEmail = authenticatedStudent?.email || String(body.email || "").trim().toLowerCase();
    const customerPhone = authenticatedStudent?.phone || String(body.phone || "").replace(/\D/g, "");

    // Validate email if provided
    if (customerEmail && !customerEmail.includes("@")) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    // 5. Generate unique, safe receipt ID (max 40 chars as per Razorpay standard)
    const randomSuffix = crypto.randomBytes(4).toString("hex");
    const receipt = `rcpt_${Date.now()}_${randomSuffix}`.substring(0, 40);

    // 6. Create Order via official Razorpay SDK
    // Amount is FIXED at 75000 paise (₹750) — client amounts are NEVER trusted
    const orderOptions = {
      amount: COURSE_PRICE_PAISE,
      currency: COURSE_CURRENCY,
      receipt,
      notes: {
        courseId: courseItem.id,
        courseName: courseItem.name,
        batchName: courseItem.batchName,
        examCategory: courseItem.examCategory,
        priceInr: String(COURSE_PRICE_INR),
        studentDbId: authenticatedStudent?.id || "",
        studentId: authenticatedStudent?.student_id || "",
        studentName: customerName || "",
        studentEmail: customerEmail || "",
        studentPhone: customerPhone || "",
      },
    };

    const order = await razorpay.orders.create(orderOptions);

    if (!order || !order.id) {
      return NextResponse.json(
        { success: false, error: "Failed to create order with Razorpay." },
        { status: 502 }
      );
    }

    // 7. Return required checkout details (NEVER leak secrets)
    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        amount: order.amount, // 75000 paise
        currency: order.currency, // INR
        keyId: getRazorpayPublicKey(),
        course: {
          id: courseItem.id,
          name: courseItem.name,
          batchName: courseItem.batchName,
          priceInr: COURSE_PRICE_INR,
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
