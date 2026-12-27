import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "edgeiit_admin_session";
const MENTOR_COOKIE_NAME = "edgeiit_mentor_session";

async function hasValidMentorTokenEdge(token?: string | null): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadBase64, signature] = parts;
  const secret =
    process.env.MENTOR_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "edgeiit_mentor_session_secret_2026_secure";

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signedBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadBase64));
    const expectedBase64 = Buffer.from(signedBuffer).toString("base64url");
    if (!timingSafeEqualStr(expectedBase64, signature)) return false;

    const payload = JSON.parse(Buffer.from(payloadBase64, "base64url").toString("utf-8"));
    if (!payload || payload.role !== "mentor" || typeof payload.exp !== "number") return false;
    if (Date.now() > payload.exp) return false;
    return Boolean(payload.mentorId && payload.mentorCode);
  } catch {
    return false;
  }
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Edge-compatible HMAC signature verification and role extraction for Next.js Middleware
 */
async function getAdminSessionEdge(
  token?: string | null
): Promise<{ valid: boolean; role?: "super_admin" | "test_manager" }> {
  if (!token || typeof token !== "string") return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };

  const [payloadBase64, signature] = parts;
  const secret =
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "edgeiit_admin_fallback_secret_key_production_grade_2026";

  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );

    const signedBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadBase64));
    const expectedBase64 = Buffer.from(signedBuffer).toString("base64url");

    if (!timingSafeEqualStr(expectedBase64, signature)) {
      return { valid: false };
    }

    // Verify expiry and extract role
    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || typeof payload.exp !== "number") {
      return { valid: false };
    }
    if (Date.now() > payload.exp) {
      return { valid: false };
    }

    const rawRole = payload.role;
    let role: "super_admin" | "test_manager" = "super_admin";
    if (rawRole === "test_manager") {
      role = "test_manager";
    } else if (rawRole === "admin" || rawRole === "super_admin") {
      role = "super_admin";
    } else {
      return { valid: false };
    }

    return { valid: true, role };
  } catch {
    return { valid: false };
  }
}

function isApiAllowedForTestManager(pathname: string): boolean {
  if (pathname.startsWith("/api/admin/tests/assignments")) {
    return false; // Student assignment data restricted
  }
  if (pathname.startsWith("/api/admin/tests")) {
    return true;
  }
  if (pathname === "/api/admin/aits" || pathname.startsWith("/api/admin/aits/")) {
    return true;
  }
  if (pathname.startsWith("/api/admin/questions")) {
    return true;
  }
  if (
    pathname === "/api/admin/upload-image" ||
    pathname.startsWith("/api/admin/upload-image/") ||
    pathname === "/api/admin/session" ||
    pathname === "/api/admin/logout"
  ) {
    return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const adminBase = "/AB/BC/CD/admin";

  // 1. Mentor API route protection
  if (pathname.startsWith("/api/mentor")) {
    if (
      pathname === "/api/mentor/login" ||
      pathname === "/api/mentor/logout" ||
      pathname === "/api/mentor/session"
    ) {
      return NextResponse.next();
    }
    const mToken = request.cookies.get(MENTOR_COOKIE_NAME)?.value;
    const ok = await hasValidMentorTokenEdge(mToken);
    if (!ok) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Mentor session required" },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 2. Admin API route protection (except login)
  if (pathname.startsWith("/api/admin")) {
    if (pathname === "/api/admin/login") {
      return NextResponse.next();
    }

    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await getAdminSessionEdge(token);

    if (!session.valid || !session.role) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin session required" },
        { status: 401 }
      );
    }

    // Test Manager role restrictions on APIs
    if (session.role === "test_manager") {
      if (!isApiAllowedForTestManager(pathname)) {
        return NextResponse.json(
          {
            success: false,
            error: "Access denied: Test Manager role does not have permission for this module.",
          },
          { status: 403 }
        );
      }
    }

    return NextResponse.next();
  }

  // 2. Admin UI sub-route protection
  if (pathname.startsWith(adminBase)) {
    const isLoginPage = pathname === adminBase || pathname === `${adminBase}/`;
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = await getAdminSessionEdge(token);

    if (!session.valid || !session.role) {
      // Unauthenticated visitor trying to access deep admin routes -> redirect to login gate
      if (!isLoginPage) {
        const loginUrl = new URL(adminBase, request.url);
        return NextResponse.redirect(loginUrl);
      }
      return NextResponse.next();
    }

    // Authenticated Test Manager role restrictions on UI pages
    if (session.role === "test_manager") {
      // On login gate root -> redirect directly to Test Management
      if (isLoginPage) {
        const testsUrl = new URL(`${adminBase}/tests`, request.url);
        return NextResponse.redirect(testsUrl);
      }
      // On any restricted admin UI route outside /AB/BC/CD/admin/tests -> redirect to /AB/BC/CD/admin/tests
      if (!pathname.startsWith(`${adminBase}/tests`)) {
        const testsUrl = new URL(`${adminBase}/tests`, request.url);
        return NextResponse.redirect(testsUrl);
      }
    }

    // Authenticated Super Admin on login page -> allow through (or page.tsx will render AdminOverview)
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/AB/BC/CD/admin/:path*", "/api/admin/:path*", "/AB/BC/CD/mentor/:path*", "/api/mentor/:path*"],
};
