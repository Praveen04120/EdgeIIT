export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllStudentMentorAssignments } from "@/lib/mentors";
import { getStudentSessionVersion } from "@/lib/studentAdminMeta";
import { STUDENT_COOKIE_NAME, createStudentSessionToken } from "@/lib/studentAuth";

/**
 * GET /api/mentor/students/[studentId]/open-portal
 * Opens the actual Student Portal (/student) for a legitimately assigned student only.
 * Enforces strict server-side mentor authentication + active student-mentor assignment check.
 * Never exposes passwords, tokens, or admin privileges; exits back to /AB/BC/CD/mentor.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ studentId: string }> }
) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return NextResponse.json({ success: false, error: "Cross-site navigation blocked." }, { status: 403 });
  }

  const mentor = await getAuthenticatedMentor(request);
  if (!mentor) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Please sign in to the Mentor Portal." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const { studentId } = await context.params;
  const cleanId = String(studentId || "").trim();
  if (!cleanId) {
    return NextResponse.json({ success: false, error: "Student identifier is required." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured." }, { status: 500 });
  }

  try {
    let query = supabase.from("students").select("id, student_id, full_name, is_active");
    if (/^EDGE-/i.test(cleanId)) {
      query = query.eq("student_id", cleanId.toUpperCase());
    } else {
      query = query.eq("id", cleanId);
    }

    const { data: student, error } = await query.maybeSingle();
    if (error || !student) {
      return NextResponse.json(
        { success: false, error: "Student not found." },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    // Strict assignment enforcement: mentor can ONLY open students currently assigned to them
    const assignments = await getAllStudentMentorAssignments(supabase);
    if (assignments.get(student.id) !== mentor.id) {
      return NextResponse.json(
        { success: false, error: "Access denied: This student is not currently assigned to you." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    if (!student.is_active) {
      return NextResponse.json(
        { success: false, error: "Cannot open portal for a suspended student account." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    const currentSessionVersion = await getStudentSessionVersion(supabase, student.id);
    const sessionToken = createStudentSessionToken({
      id: student.id,
      student_id: student.student_id,
      full_name: student.full_name,
      isImpersonated: true,
      supportMode: "mentor",
      sessionVersion: currentSessionVersion,
    });

    await supabase.from("admin_audit_logs").insert({
      action: "MENTOR_OPENED_STUDENT_PORTAL",
      entity_type: "mentor_portal_audit",
      entity_id: student.id,
      ip_address: clientIp,
      details: {
        mentor_id: mentor.id,
        mentor_code: mentor.mentor_code,
        mentor_name: mentor.name,
        student_id: student.student_id,
        opened_at: new Date().toISOString(),
      },
    });

    const response = NextResponse.redirect(new URL("/student", request.url), { status: 302 });
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    response.cookies.set({
      name: STUDENT_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60, // 1-hour mentor view window
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed opening student portal.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
