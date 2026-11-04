export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedReferralSession,
  getReferralDashboardData,
  exportReferralRecordsToCsv,
} from "@/lib/coupons";

/**
 * GET /api/referral/export
 * Generates and downloads a CSV export of student referral records
 * Strictly scoped to the authenticated coaching centre's referral code.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getAuthenticatedReferralSession(request);

    if (!session.authenticated || !session.couponCode) {
      return NextResponse.json(
        { success: false, error: session.error || "Unauthorized: Valid referral session required." },
        { status: 401 }
      );
    }

    const couponCode = session.couponCode;

    // Fetch all records for export (up to 10,000)
    const dashboardData = await getReferralDashboardData({
      couponCode,
      page: 1,
      pageSize: 10000,
    });

    const csvContent = exportReferralRecordsToCsv(dashboardData.records);
    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `edgeiit-referrals-${couponCode}-${dateStr}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error: any) {
    console.error("[Referral Export API Error]:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to export referral data." },
      { status: 500 }
    );
  }
}
