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
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { validateCoupon, recordCouponRedemption, STANDARD_BATCH_MAP } from "@/lib/coupons";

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

    // 5. Coupon Code Validation and Discount Calculation
    let couponCode = String(body.couponCode || "").trim().toUpperCase();
    let discountAmountInr = 0;
    let discountPercentage = 0;
    let validatedCoupon: any = null;

    if (couponCode) {
      const validation = await validateCoupon(couponCode, programIdentifier);

      if (!validation.valid) {
        return NextResponse.json(
          {
            success: false,
            error: validation.error || "The entered coupon code is invalid or not applicable.",
          },
          { status: 400 }
        );
      }

      validatedCoupon = validation.coupon;
      discountAmountInr = validation.discountAmount;
      discountPercentage = validation.discountPercentage;
    }

    const originalPriceInr = COURSE_PRICE_INR;
    const finalPriceInr = Math.max(0, originalPriceInr - discountAmountInr);
    const finalPricePaise = Math.round(finalPriceInr * 100);

    // 6. Handle 100% Free Coupon (Zero Amount Order)
    // Razorpay does not accept ₹0 orders. We process 100% free coupons via direct secure enrollment.
    if (finalPricePaise === 0) {
      if (!customerEmail) {
        return NextResponse.json(
          {
            success: false,
            error: "For 100% discount coupons, please provide your name and email address or log in first.",
          },
          { status: 400 }
        );
      }

      const freePaymentId = `free_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
      const freeOrderId = `order_free_${Date.now()}`;
      const batchId = STANDARD_BATCH_MAP[courseItem.batchName] || "";

      // Atomically record redemption
      await recordCouponRedemption({
        couponId: validatedCoupon.id,
        couponCode: validatedCoupon.code,
        batchId,
        studentId: authenticatedStudent?.id,
        studentName: customerName || customerEmail,
        studentEmail: customerEmail,
        razorpayOrderId: freeOrderId,
        razorpayPaymentId: freePaymentId,
        originalAmountPaise: COURSE_PRICE_PAISE,
        discountAmountPaise: COURSE_PRICE_PAISE,
        finalAmountPaise: 0,
      });

      // Enroll student
      await enrollStudentAfterVerifiedPayment({
        courseItem,
        orderId: freeOrderId,
        paymentId: freePaymentId,
        amountPaise: 0,
        fullName: customerName,
        email: customerEmail,
        phone: customerPhone,
        targetExam: courseItem.examCategory,
        authenticatedStudent,
      });

      return NextResponse.json(
        {
          success: true,
          isFree: true,
          amount: 0,
          pricing: {
            originalPriceInr,
            discountAmountInr,
            discountPercentage: 100,
            finalPriceInr: 0,
            finalPricePaise: 0,
            couponCode: validatedCoupon.code,
          },
          redirectUrl: "/student",
          message: `Congratulations! Coupon ${validatedCoupon.code} applied for 100% discount. Your enrollment for ${courseItem.name} is activated!`,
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
      studentDbId: authenticatedStudent?.id || "",
      studentId: authenticatedStudent?.student_id || "",
      studentName: customerName || "",
      studentEmail: customerEmail || "",
      studentPhone: customerPhone || "",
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
          discountAmountInr,
          discountPercentage,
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
