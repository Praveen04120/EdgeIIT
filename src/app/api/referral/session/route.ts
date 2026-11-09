export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedReferralSession } from "@/lib/coupons";

/**
 * GET /api/referral/session
 * Validates the caller's active referral session token
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getAuthenticatedReferralSession(request);

    if (!session.authenticated || !session.couponCode) {
      return NextResponse.json(
        { authenticated: false, couponCode: null, error: session.error || "Not authenticated." },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
            Pragma: "no-cache",
          },
        }
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        couponCode: session.couponCode,
        partnerName: session.partnerName || null,
        status: session.coupon?.is_active ? "Active" : "Inactive",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch (error: any) {
    console.error("[Referral Session Check Error]:", error);
    return NextResponse.json(
      { authenticated: false, error: "Session validation error." },
      { status: 500 }
    );
  }
}
