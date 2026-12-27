export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllMentors } from "@/lib/mentors";
import { getMentorGateStatus } from "@/lib/securityCredentials";
import {
  MENTOR_COOKIE_NAME,
  MENTOR_SESSION_MAX_AGE_SECONDS,
  createMentorSessionToken,
} from "@/lib/mentorAuth";

/**
 * POST /api/admin/mentors/open-portal
 * Super Admin only: opens a specific mentor's portal directly by setting a signed
 * HttpOnly mentor session cookie server-side (zero passwords or tokens in URLs).
 */
export async function POST(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request, true);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Only Super Admin can open a mentor's portal." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const mentorId = String(body.mentorId || "").trim();
    if (!mentorId) {
      return NextResponse.json({ success: false, error: "Mentor ID is required." }, { status: 400 });
    }

    const [mentors, gateStatus] = await Promise.all([
      getAllMentors(supabase),
      getMentorGateStatus(supabase, true),
    ]);

    const mentor = mentors.find((m) => m.id === mentorId);
    if (!mentor) {
      return NextResponse.json({ success: false, error: "Mentor not found." }, { status: 404 });
    }
    if (!mentor.is_active) {
      return NextResponse.json(
        { success: false, error: "Cannot open portal for an inactive mentor. Activate the mentor first." },
        { status: 403 }
      );
    }
    if (!mentor.mentor_code) {
      return NextResponse.json(
        { success: false, error: "This mentor does not have a Mentor ID yet. Click Reset Password to issue one." },
        { status: 400 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    const sessionToken = createMentorSessionToken({
      mentorId: mentor.id,
      mentorCode: mentor.mentor_code,
      name: mentor.name,
      sessionVersion: mentor.session_version ?? 1,
      gateVersion: gateStatus.sessionVersion,
    });

    await supabase.from("admin_audit_logs").insert({
      action: "ADMIN_OPENED_MENTOR_PORTAL",
      entity_type: "mentors",
      entity_id: mentor.id,
      ip_address: clientIp,
      details: {
        mentor_code: mentor.mentor_code,
        mentor_name: mentor.name,
        opened_at: new Date().toISOString(),
      },
    });

    const response = NextResponse.json({
      success: true,
      redirectUrl: "/AB/BC/CD/mentor",
      mentorName: mentor.name,
      mentorCode: mentor.mentor_code,
    });

    response.cookies.set({
      name: MENTOR_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MENTOR_SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed opening mentor portal.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
