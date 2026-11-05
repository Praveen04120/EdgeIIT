export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { validateCoupon } from "@/lib/coupons";

export async function POST(request: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, valid: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const code = String(body.code || "").trim();
    const programId = String(body.programId || body.program || body.courseId || "").trim();

    if (!code) {
      return NextResponse.json(
        { success: false, valid: false, error: "Invalid referral code." },
        { status: 400 }
      );
    }

    if (!programId) {
      return NextResponse.json(
        { success: false, valid: false, error: "Please select a program or batch." },
        { status: 400 }
      );
    }

    const result = await validateCoupon(code, programId);

    if (!result.valid) {
      // Diagnostic reason securely recorded in server-side logs for Super Admin & debugging
      console.log(
        `[Referral Validation Diagnostic] Code: '${code}', Program: '${programId}', Internal Reason: '${result.error}'`
      );
      // Standardized student-facing response: strictly never reveals internal reason
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: "Invalid referral code.",
          originalPrice: result.originalPrice,
          finalPrice: result.originalPrice,
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        valid: true,
        code: result.coupon?.code || code.toUpperCase(),
        coupon: result.coupon,
        originalPrice: result.originalPrice,
        discountedPrice: result.discountedPrice ?? result.originalPrice,
        courseDiscount: result.courseDiscount ?? 0,
        discountAmount: result.discountAmount,
        discount_amount: result.discountAmount,
        discountPercentage: result.discountPercentage,
        discount_percentage: result.discountPercentage,
        finalPrice: result.finalPrice,
        final_price: result.finalPrice,
        totalDiscount: result.totalDiscount ?? result.discountAmount,
        hasCourseDiscount: result.hasCourseDiscount ?? false,
        batchName: result.batchName,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Coupon Validation API Diagnostic Error]:", error);
    return NextResponse.json(
      { success: false, valid: false, error: "Invalid referral code." },
      { status: 500 }
    );
  }
}
