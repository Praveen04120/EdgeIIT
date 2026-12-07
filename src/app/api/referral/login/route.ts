export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  REFERRAL_COOKIE_NAME,
  REFERRAL_SESSION_MAX_AGE_SECONDS,
  createReferralSessionToken,
  verifyReferralPassword,
  checkReferralRateLimit,
  recordReferralFailedAttempt,
  resetReferralRateLimit,
  getAdminCoupons,
} from "@/lib/coupons";

function getClientIp(request: NextRequest): string {
  const xForwardedFor = request.headers.get("x-forwarded-for");
  if (xForwardedFor) {
    return xForwardedFor.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

/**
 * POST /api/referral/login
 * Authenticates Referral Code Tracking Portal access using referral code and password
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);

  // 1. Enforce Rate Limiting
  const rateLimit = checkReferralRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many failed attempts. Please try again in ${rateLimit.waitSeconds || 60} seconds.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const code = String(body.code || body.referralCode || "").trim().toUpperCase();
    const password = String(body.password || "").trim();

    if (!code || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both referral code and password." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Database service temporarily unavailable. Please try again." },
        { status: 503 }
      );
    }

    // 2. Query coupon and stored password hash directly from Supabase
    // Note: getAdminCoupons sanitizes password hash, so we query the storage directly to verify
    let storedCoupon: any = null;

    // Check admin_audit_logs storage mode
    const { data: auditRows } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details")
      .eq("entity_type", "coupons");

    for (const row of auditRows || []) {
      const details = row.details;
      if (details && typeof details === "object" && details.code) {
        if (String(details.code).trim().toUpperCase() === code) {
          storedCoupon = details;
          break;
        }
      }
    }

    // If not found in audit logs, check coupons table
    if (!storedCoupon) {
      const { data: tableData } = await supabase
        .from("coupons")
        .select("*")
        .eq("code", code)
        .maybeSingle();

      if (tableData) {
        storedCoupon = tableData;
      }
    }

    // 3. Generic Invalid Credentials Guard:
    // If coupon doesn't exist, portal is not enabled, or password hash is absent
    if (
      !storedCoupon ||
      !storedCoupon.referral_portal_enabled ||
      !storedCoupon.referral_password_hash
    ) {
      recordReferralFailedAttempt(ip);
      return NextResponse.json(
        { success: false, error: "Invalid referral code or password." },
        { status: 401 }
      );
    }

    // 4. Verify Password Cryptographically (scrypt timing-safe comparison)
    const isPasswordValid = verifyReferralPassword(password, storedCoupon.referral_password_hash);
    if (!isPasswordValid) {
      recordReferralFailedAttempt(ip);
      return NextResponse.json(
        { success: false, error: "Invalid referral code or password." },
        { status: 401 }
      );
    }

    // 5. Success: Reset rate limiter and generate signed session cookie
    resetReferralRateLimit(ip);

    const sessionToken = createReferralSessionToken({
      couponId: storedCoupon.id,
      couponCode: storedCoupon.code,
      partnerName: storedCoupon.partner_name || null,
    });

    const response = NextResponse.json({
      success: true,
      couponCode: storedCoupon.code,
      partnerName: storedCoupon.partner_name || null,
      message: "Login successful. Redirecting to your Referral Code Tracking Portal...",
    });

    response.cookies.set({
      name: REFERRAL_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REFERRAL_SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error: any) {
    console.error("[Referral Code Tracking Portal Login Error]:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred during login." },
      { status: 500 }
    );
  }
}
