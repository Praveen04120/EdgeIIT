import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "edgeiit_admin_session";

/**
 * Edge-compatible HMAC signature verification for Next.js Middleware
 */
async function isValidAdminToken(token?: string | null): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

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

    if (expectedBase64 !== signature) {
      return false;
    }

    // Verify expiry
    const payloadJson = Buffer.from(payloadBase64, "base64url").toString("utf-8");
    const payload = JSON.parse(payloadJson);
    if (!payload || payload.role !== "admin" || typeof payload.exp !== "number") {
      return false;
    }
    if (Date.now() > payload.exp) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Admin API route protection (except login)
  if (pathname.startsWith("/api/admin")) {
    if (pathname === "/api/admin/login") {
      return NextResponse.next();
    }

    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isAuthed = await isValidAdminToken(token);

    if (!isAuthed) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Admin session required" },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // 2. Admin sub-route protection (e.g. /AB/BC/CD/admin/students)
  // Direct unauthenticated visitors to /AB/BC/CD/admin where password gate is presented
  const adminBase = "/AB/BC/CD/admin";
  if (pathname.startsWith(adminBase) && pathname !== adminBase && pathname !== `${adminBase}/`) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isAuthed = await isValidAdminToken(token);

    if (!isAuthed) {
      const loginUrl = new URL(adminBase, request.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/AB/BC/CD/admin/:path*", "/api/admin/:path*"],
};
