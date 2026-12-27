export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllStudentMentorAssignments } from "@/lib/mentors";
import { getStudentReasonById } from "@/lib/studentAdminMeta";
import { fetchAllCounsellingBookings } from "@/lib/counsellingSchedule";

/**
 * GET /api/mentor/students/[studentId]/preview
 * Scoped, READ-ONLY student portal preview for assigned mentor only.
 * Never returns passwords, tokens, session cookies, or payment details.
 * Logs every preview access in admin_audit_logs.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ studentId: string }> }
) {
  const mentor = await getAuthenticatedMentor(request);
  if (!mentor) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { studentId } = await context.params;
  const cleanId = String(studentId || "").trim();
  if (!cleanId) {
    return NextResponse.json({ success: false, error: "Student identifier required." }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    // Support lookup by UUID or EDGE-YYYY-XXXX code while verifying assignment server-side
    let studentQuery = supabase
      .from("students")
      .select(
        `
        id,
        student_id,
        full_name,
        email,
        phone,
        target_exam,
        target_year,
        is_active,
        student_enrollments (
          id,
          batch_id,
          status,
          created_at,
          batches (
            id,
            name,
            academic_year,
            courses (
              id,
              name,
              exam_category
            )
          )
        )
      `
      );

    if (/^EDGE-/i.test(cleanId)) {
      studentQuery = studentQuery.eq("student_id", cleanId.toUpperCase());
    } else {
      studentQuery = studentQuery.eq("id", cleanId);
    }

    const { data: student, error: stErr } = await studentQuery.maybeSingle();
    if (stErr || !student) {
      return NextResponse.json({ success: false, error: "Student not found." }, { status: 404 });
    }

    // Strict server-side authorization: mentor must currently be assigned to this student!
    const assignments = await getAllStudentMentorAssignments(supabase);
    if (assignments.get(student.id) !== mentor.id) {
      return NextResponse.json(
        { success: false, error: "Access denied: This student is not currently assigned to you." },
        { status: 403 }
      );
    }

    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";

    // Audit trail for mentor preview access
    await supabase.from("admin_audit_logs").insert({
      action: "MENTOR_STUDENT_PREVIEW",
      entity_type: "students",
      entity_id: student.id,
      ip_address: clientIp,
      details: {
        mentor_id: mentor.id,
        mentor_code: mentor.mentor_code,
        mentor_name: mentor.name,
        student_id: student.student_id,
        viewed_at: new Date().toISOString(),
      },
    });

    const sortedEnr = ((student.student_enrollments as any[]) || []).slice().sort((a, b) => {
      const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
      const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
      return tb - ta;
    });
    const activeEnr = sortedEnr.find((e) => e.status === "active") || sortedEnr[0];

    const [attemptsRes, reasonRes, allBookings] = await Promise.all([
      supabase
        .from("exam_attempts")
        .select("id, test_id, status, started_at, submitted_at, total_score, max_marks, percentage, tests(title, exam_type)")
        .eq("student_id", student.id)
        .order("created_at", { ascending: false })
        .limit(25),
      getStudentReasonById(supabase, student.id),
      fetchAllCounsellingBookings(supabase),
    ]);

    const studentBookings = allBookings
      .filter((b) => b.student_id === student.id)
      .map((b) => ({
        id: b.id,
        bookingDate: b.booking_date,
        slotTime: b.slot_time,
        motto: b.motto,
        status: b.status,
        adminNotes: b.admin_notes || "",
      }));

    return NextResponse.json(
      {
        success: true,
        readOnly: true,
        student: {
          id: student.id,
          studentId: student.student_id,
          fullName: student.full_name,
          email: student.email,
          phone: student.phone,
          targetExam: student.target_exam,
          targetYear: student.target_year,
          isActive: student.is_active,
          batch: activeEnr?.batches?.name || "Unassigned",
          course: activeEnr?.batches?.courses?.name || `${student.target_exam} (${student.target_year})`,
          reasonForBuying: reasonRes.reason,
          reasonUpdatedAt: reasonRes.updated_at,
        },
        attempts: (attemptsRes.data || []).map((a: any) => ({
          id: a.id,
          testId: a.test_id,
          title: a.tests?.title || "CBT Mock Test",
          examType: a.tests?.exam_type || student.target_exam,
          status: a.status,
          totalScore: a.total_score,
          maxMarks: a.max_marks,
          percentage: a.percentage,
          startedAt: a.started_at,
          submittedAt: a.submitted_at,
        })),
        bookings: studentBookings,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading student preview.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
