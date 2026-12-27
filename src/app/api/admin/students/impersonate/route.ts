export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getStudentSessionVersion } from "@/lib/studentAdminMeta";
import {
  STUDENT_COOKIE_NAME,
  createImpersonationToken,
  verifyAndConsumeImpersonationToken,
  createStudentSessionToken,
} from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

/**
 * POST /api/admin/students/impersonate
 * Initiates single-use signed impersonation token for authorized admin
 */
export async function POST(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Student Impersonation." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const studentDbId = String(body.studentDbId || body.id || "").trim();
    const studentIdCode = String(body.studentId || "").trim();

    if (!studentDbId && !studentIdCode) {
      return NextResponse.json(
        { success: false, error: "Student identifier is required." },
        { status: 400 }
      );
    }

    let query = supabase.from("students").select("id, student_id, full_name, is_active");
    if (studentDbId) {
      query = query.eq("id", studentDbId);
    } else {
      query = query.eq("student_id", studentIdCode);
    }

    const { data: student, error } = await query.single();

    if (error || !student) {
      return NextResponse.json(
        { success: false, error: "Student not found." },
        { status: 404 }
      );
    }

    if (!student.is_active) {
      return NextResponse.json(
        { success: false, error: "Cannot access portal of a suspended student account." },
        { status: 403 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    // 1. Create short-lived (5 min), single-use signed impersonation token
    const impersonationToken = createImpersonationToken({
      studentDbId: student.id,
      studentId: student.student_id,
      fullName: student.full_name,
      adminIp: clientIp,
    });

    // 2. Audit Log the impersonation start
    await supabase.from("admin_audit_logs").insert({
      action: "ADMIN_IMPERSONATION_STARTED",
      entity_type: "students",
      entity_id: student.id,
      ip_address: clientIp,
      details: {
        student_id: student.student_id,
        full_name: student.full_name,
        initiated_at: new Date().toISOString(),
      },
    });

    const handoffUrl = `/api/admin/students/impersonate?token=${encodeURIComponent(
      impersonationToken
    )}`;

    return NextResponse.json({
      success: true,
      handoffUrl,
      studentId: student.student_id,
      fullName: student.full_name,
    });
  } catch (err: any) {
    console.error("[Impersonation Error]:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

/**
 * GET /api/admin/students/impersonate?token=...
 * Consumes single-use token and logs administrator into student portal with visible support banner
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";

  if (!token) {
    return NextResponse.redirect(new URL("/AB/BC/CD/admin/students?error=missing_token", request.url));
  }

  const { isValid, studentDbId, studentId, fullName } = verifyAndConsumeImpersonationToken(token);

  if (!isValid || !studentDbId || !studentId) {
    return NextResponse.redirect(
      new URL("/AB/BC/CD/admin/students?error=invalid_or_expired_impersonation", request.url)
    );
  }

  // Create scoped support session token bound to student's current session_version
  const supabase = getSupabaseServerClient();
  const currentSessionVersion = supabase
    ? await getStudentSessionVersion(supabase, studentDbId)
    : 1;
  const sessionToken = createStudentSessionToken({
    id: studentDbId,
    student_id: studentId,
    full_name: fullName || "Student",
    isImpersonated: true,
    sessionVersion: currentSessionVersion,
  });

  const response = NextResponse.redirect(new URL("/student", request.url));

  // Set session cookie with 1-hour expiry for support session
  response.cookies.set({
    name: STUDENT_COOKIE_NAME,
    value: sessionToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60, // 1 hour support window
  });

  response.cookies.set({
    name: "edgeiit_admin_support",
    value: "true",
    httpOnly: false, // Accessible to client component for banner
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });

  return response;
}
