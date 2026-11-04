export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedReferralSession, getReferralDashboardData } from "@/lib/coupons";

/**
 * GET /api/referral/dashboard
 * Returns authentic dashboard metrics and student referral records
 * Strictly scoped to the authenticated coaching centre's referral code.
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Enforce strict server-side authentication
    const session = await getAuthenticatedReferralSession(request);

    if (!session.authenticated || !session.couponCode) {
      return NextResponse.json(
        { success: false, error: session.error || "Unauthorized: Valid referral session required." },
        { status: 401 }
      );
    }

    // 2. Strict Data Isolation: Coupon Code is derived strictly from verified session
    const couponCode = session.couponCode;

    // 3. Extract search & filter query params
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const course = searchParams.get("course") || "all";
    const batch = searchParams.get("batch") || "all";
    const paymentStatus = searchParams.get("paymentStatus") || "all";
    const enrollmentStatus = searchParams.get("enrollmentStatus") || "all";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const page = parseInt(searchParams.get("page") || "1", 10) || 1;
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10) || 10;

    // 4. Query live Supabase database for authentic referral data
    const dashboardData = await getReferralDashboardData({
      couponCode,
      search,
      course,
      batch,
      paymentStatus,
      enrollmentStatus,
      startDate,
      endDate,
      page,
      pageSize,
    });

    return NextResponse.json(
      { success: true, ...dashboardData },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error: any) {
    console.error("[Referral Dashboard API Error]:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load referral dashboard." },
      { status: 500 }
    );
  }
}
