export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  getAdminCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  hashReferralPassword,
} from "@/lib/coupons";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";

function requireSuperAdmin(request: NextRequest): { authenticated: boolean; authorized: boolean } {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return { authenticated: false, authorized: false };
  }
  if (!isSuperAdmin(token)) {
    return { authenticated: true, authorized: false };
  }
  return { authenticated: true, authorized: true };
}

/**
 * GET /api/admin/coupons
 * Returns all coupons with stats, batches, and filters
 */
export async function GET(request: NextRequest) {
  const auth = requireSuperAdmin(request);
  if (!auth.authenticated) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Coupon Management." },
      { status: 403 }
    );
  }

  try {
    const search = request.nextUrl.searchParams.get("search") || "";
    const status = request.nextUrl.searchParams.get("status") || "all";

    const data = await getAdminCoupons(search, status);
    return NextResponse.json(
      { success: true, ...data },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (error: any) {
    console.error("[Admin Coupons GET Error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch coupons." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/coupons
 * Creates a new coupon
 */
export async function POST(request: NextRequest) {
  const auth = requireSuperAdmin(request);
  if (!auth.authenticated) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Coupon Management." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));

    // Referral Code Tracking Portal fields validation
    let referralPasswordHash: string | undefined = undefined;
    const referralPortalEnabled = body.referral_portal_enabled !== undefined ? Boolean(body.referral_portal_enabled) : false;

    if (referralPortalEnabled) {
      const rawPass = String(body.referral_password || "").trim();
      if (!rawPass || rawPass.length < 8) {
        return NextResponse.json(
          { success: false, error: "Referral Code Tracking Portal password must be at least 8 characters in length." },
          { status: 400 }
        );
      }
      referralPasswordHash = hashReferralPassword(rawPass);
    } else if (body.referral_password) {
      const rawPass = String(body.referral_password).trim();
      if (rawPass.length >= 8) {
        referralPasswordHash = hashReferralPassword(rawPass);
      }
    }

    const result = await createCoupon({
      code: String(body.code || ""),
      discount_amount: Number(body.discount_amount),
      applicable_batch_ids: Array.isArray(body.applicable_batch_ids) ? body.applicable_batch_ids : [],
      max_redemptions: body.max_redemptions !== undefined && body.max_redemptions !== null && body.max_redemptions !== ""
        ? Number(body.max_redemptions)
        : null,
      starts_at: body.starts_at || null,
      expires_at: body.expires_at || null,
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : true,
      description: body.description || null,
      referral_portal_enabled: referralPortalEnabled,
      referral_password_hash: referralPasswordHash,
      partner_name: body.partner_name ? String(body.partner_name).trim() : null,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, coupon: result.coupon }, { status: 201 });
  } catch (error: any) {
    console.error("[Admin Coupons POST Error]:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred creating coupon." },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/coupons
 * Updates an existing coupon
 */
export async function PUT(request: NextRequest) {
  const auth = requireSuperAdmin(request);
  if (!auth.authenticated) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Coupon Management." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const id = String(body.id || "");

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing coupon ID." }, { status: 400 });
    }

    let referralPasswordHash: string | undefined = undefined;
    if (body.referral_password !== undefined && body.referral_password !== null && String(body.referral_password).trim() !== "") {
      const rawPass = String(body.referral_password).trim();
      if (rawPass.length < 8) {
        return NextResponse.json(
          { success: false, error: "Referral Code Tracking Portal password must be at least 8 characters in length." },
          { status: 400 }
        );
      }
      referralPasswordHash = hashReferralPassword(rawPass);
    }

    const result = await updateCoupon(id, {
      discount_amount: body.discount_amount !== undefined ? Number(body.discount_amount) : undefined,
      applicable_batch_ids: Array.isArray(body.applicable_batch_ids) ? body.applicable_batch_ids : undefined,
      max_redemptions: body.max_redemptions !== undefined
        ? (body.max_redemptions === null || body.max_redemptions === "" ? null : Number(body.max_redemptions))
        : undefined,
      starts_at: body.starts_at !== undefined ? body.starts_at : undefined,
      expires_at: body.expires_at !== undefined ? body.expires_at : undefined,
      is_active: body.is_active !== undefined ? Boolean(body.is_active) : undefined,
      description: body.description !== undefined ? body.description : undefined,
      referral_portal_enabled: body.referral_portal_enabled !== undefined ? Boolean(body.referral_portal_enabled) : undefined,
      referral_password_hash: referralPasswordHash,
      partner_name: body.partner_name !== undefined ? (body.partner_name ? String(body.partner_name).trim() : null) : undefined,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, coupon: result.coupon }, { status: 200 });
  } catch (error: any) {
    console.error("[Admin Coupons PUT Error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update coupon." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/coupons?id=...
 * Permanently deletes an unredeemed coupon or safely archives/deactivates a redeemed coupon
 */
export async function DELETE(request: NextRequest) {
  const auth = requireSuperAdmin(request);
  if (!auth.authenticated) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }
  if (!auth.authorized) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Coupon Management." },
      { status: 403 }
    );
  }

  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing coupon ID." }, { status: 400 });
    }

    const result = await deleteCoupon(id);
    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to delete coupon." },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
            Pragma: "no-cache",
            Expires: "0",
          },
        }
      );
    }

    return NextResponse.json(
      {
        success: true,
        archived: Boolean(result.archived),
        disabledInstead: Boolean(result.disabledInstead),
        message:
          result.message ||
          (result.disabledInstead
            ? result.error || "Coupon was deactivated to preserve financial audit history."
            : "Coupon successfully deleted."),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (error: any) {
    console.error("[Admin Coupons DELETE Error]:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete coupon." },
      { status: 500 }
    );
  }
}
