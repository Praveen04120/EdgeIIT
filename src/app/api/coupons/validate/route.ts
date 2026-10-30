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
        { success: false, valid: false, error: "Please enter a coupon code." },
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
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: result.error || "Coupon could not be applied.",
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
        discountAmount: result.discountAmount,
        discount_amount: result.discountAmount,
        discountPercentage: result.discountPercentage,
        discount_percentage: result.discountPercentage,
        finalPrice: result.finalPrice,
        final_price: result.finalPrice,
        batchName: result.batchName,
        message: result.message,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("[Coupon Validation API Error]:", error);
    return NextResponse.json(
      { success: false, valid: false, error: "Temporary error validating coupon. Please try again." },
      { status: 500 }
    );
  }
}
