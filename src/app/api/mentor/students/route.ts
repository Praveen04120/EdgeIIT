export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllStudentMentorAssignments } from "@/lib/mentors";
import { getStudentReasonsMap } from "@/lib/studentAdminMeta";

/**
 * GET /api/mentor/students
 * Strictly scoped to students currently assigned to the authenticated mentor.
 * Never exposes passwords, payment amounts, or unassigned students.
 */
export async function GET(request: NextRequest) {
  const mentor = await getAuthenticatedMentor(request);
  if (!mentor) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const [assignments, reasonsMap] = await Promise.all([
      getAllStudentMentorAssignments(supabase),
      getStudentReasonsMap(supabase),
    ]);

    const assignedStudentIds: string[] = [];
    for (const [sid, mid] of assignments.entries()) {
      if (mid === mentor.id) {
        assignedStudentIds.push(sid);
      }
    }

    if (assignedStudentIds.length === 0) {
      return NextResponse.json(
        { success: true, students: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const { data: students, error } = await supabase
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
      )
      .in("id", assignedStudentIds)
      .order("full_name", { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const payload = (students || []).map((s: any) => {
      const sorted = ((s.student_enrollments as any[]) || []).slice().sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return tb - ta;
      });
      const activeEnr = sorted.find((e) => e.status === "active") || sorted[0];
      const reasonEntry = reasonsMap.get(s.id);

      return {
        id: s.id,
        studentId: s.student_id,
        fullName: s.full_name,
        email: s.email,
        phone: s.phone,
        targetExam: s.target_exam,
        targetYear: s.target_year,
        isActive: s.is_active,
        batch: activeEnr?.batches?.name || "Unassigned",
        course: activeEnr?.batches?.courses?.name || `${s.target_exam} (${s.target_year})`,
        reasonForBuying: reasonEntry?.reason || "",
        reasonUpdatedAt: reasonEntry?.updated_at || null,
      };
    });

    return NextResponse.json(
      { success: true, students: payload },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading assigned students.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
