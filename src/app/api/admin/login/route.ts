import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  checkRateLimit,
  recordFailedAttempt,
  resetRateLimit,
  createAdminSessionToken,
} from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { verifyAdminCredentialAsync } from "@/lib/securityCredentials";

export async function POST(request: NextRequest) {
  // Extract client IP address for brute-force protection
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

  // 1. Check Rate Limit
  const rateLimitStatus = checkRateLimit(ip);
  if (!rateLimitStatus.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many failed login attempts. Access temporarily locked for ${rateLimitStatus.waitSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const password = body?.password;

    if (!password || typeof password !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter the admin password." },
        { status: 400 }
      );
    }

    // 2. Server-side Timing-Safe Password Verification (checks rotated scrypt hash first, falls back to env)
    const supabase = getSupabaseServerClient();
    const authResult = await verifyAdminCredentialAsync(supabase, password);

    if (!authResult.valid || !authResult.role) {
      const failInfo = recordFailedAttempt(ip);

      // Add a progressive artificial delay to frustrate automated brute-force attacks
      await new Promise((resolve) => setTimeout(resolve, Math.min(1500, failInfo.attempts * 300)));

      if (failInfo.isLocked) {
        return NextResponse.json(
          {
            success: false,
            error: `Incorrect password. Limit reached. Account locked for ${failInfo.waitSeconds} seconds.`,
          },
          { status: 429 }
        );
      }

      const remainingAttempts = 5 - failInfo.attempts;
      return NextResponse.json(
        {
          success: false,
          error: `Incorrect password. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining before temporary lockout.`,
        },
        { status: 401 }
      );
    }

    // 3. Password is valid -> reset rate limit and issue secure versioned role-scoped session cookie
    resetRateLimit(ip);
    const sessionToken = createAdminSessionToken(authResult.role, authResult.sessionVersion ?? 1);

    const response = NextResponse.json({
      success: true,
      message: "Admin authentication successful",
      role: authResult.role,
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    console.error("[Admin Login Error]:", error);
    return NextResponse.json(
      { success: false, error: "Authentication service error. Please try again." },
      { status: 500 }
    );
  }
}
