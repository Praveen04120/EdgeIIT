export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getCouponRedemptions } from "@/lib/coupons";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Coupon Management." },
      { status: 403 }
    );
  }

  const couponId = request.nextUrl.searchParams.get("couponId");
  if (!couponId) {
    return NextResponse.json({ success: false, error: "Missing couponId parameter." }, { status: 400 });
  }

  try {
    const data = await getCouponRedemptions(couponId);
    return NextResponse.json({ success: true, ...data }, { status: 200 });
  } catch (error: any) {
    console.error("[Admin Coupon Redemptions Error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch coupon redemptions." },
      { status: 500 }
    );
  }
}
