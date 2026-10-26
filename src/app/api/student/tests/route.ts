import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const batchId = student.enrollment?.batch_id;
    const studentDbId = student.id;

    // 1. Fetch active test assignments
    let assignmentQuery = supabase
      .from("test_assignments")
      .select("id, assignment_type, target_type, folder_id, test_id, status")
      .eq("status", "active");

    if (batchId) {
      assignmentQuery = assignmentQuery.or(
        `and(target_type.eq.BATCH,batch_id.eq.${batchId}),and(target_type.eq.STUDENT,student_id.eq.${studentDbId})`
      );
    } else {
      assignmentQuery = assignmentQuery.eq("target_type", "STUDENT").eq("student_id", studentDbId);
    }

    const { data: assignments, error: aError } = await assignmentQuery;
    if (aError) {
      return NextResponse.json({ success: true, tests: [] });
    }

    const folderIds = (assignments || [])
      .filter((a) => a.assignment_type === "FOLDER" && a.folder_id)
      .map((a) => a.folder_id);

    const individualTestIds = (assignments || [])
      .filter((a) => a.assignment_type === "TEST" && a.test_id)
      .map((a) => a.test_id);

    // 2. Fetch published tests
    let testsQuery = supabase
      .from("tests")
      .select(
        `
        id,
        folder_id,
        title,
        description,
        instructions,
        exam_type,
        duration_minutes,
        total_marks,
        default_positive_marks,
        default_negative_marks,
        status,
        is_published,
        created_at,
        test_questions (
          id
        )
      `
      )
      .eq("is_published", true)
      .eq("status", "published");

    const conditions: string[] = [];
    if (folderIds.length > 0) {
      conditions.push(`folder_id.in.(${folderIds.join(",")})`);
    }
    if (individualTestIds.length > 0) {
      conditions.push(`id.in.(${individualTestIds.join(",")})`);
    }

    if (conditions.length === 0) {
      return NextResponse.json({ success: true, tests: [] });
    }

    testsQuery = testsQuery.or(conditions.join(","));
    const { data: tests, error: tError } = await testsQuery.order("created_at", { ascending: false });

    if (tError || !tests) {
      return NextResponse.json({ success: true, tests: [] });
    }

    // 3. Fetch existing student attempts for these tests
    const testIds = tests.map((t) => t.id);
    const { data: attempts } = await supabase
      .from("exam_attempts")
      .select(
        `
        id,
        test_id,
        status,
        started_at,
        submitted_at,
        deadline_at,
        total_score,
        max_marks,
        percentage
      `
      )
      .eq("student_id", studentDbId)
      .in("test_id", testIds);

    const attemptMap = new Map<string, any>();
    (attempts || []).forEach((att) => {
      attemptMap.set(att.test_id, att);
    });

    // 4. Format output
    const formatted = tests.map((t) => {
      const att = attemptMap.get(t.id);
      let attemptStatus = "not_started";

      if (att) {
        if (att.status === "completed") {
          attemptStatus = "completed";
        } else if (att.status === "in_progress") {
          const isExpired = new Date(att.deadline_at).getTime() < Date.now();
          attemptStatus = isExpired ? "completed" : "in_progress";
        }
      }

      return {
        id: t.id,
        title: t.title,
        description: t.description,
        instructions: t.instructions,
        examType: t.exam_type,
        durationMinutes: t.duration_minutes,
        totalMarks: t.total_marks,
        positiveMarks: t.default_positive_marks,
        negativeMarks: t.default_negative_marks,
        questionCount: t.test_questions?.length || 0,
        attemptStatus,
        attempt: att
          ? {
              id: att.id,
              status: att.status,
              startedAt: att.started_at,
              submittedAt: att.submitted_at,
              deadlineAt: att.deadline_at,
              totalScore: att.total_score,
              maxMarks: att.max_marks,
              percentage: att.percentage,
            }
          : null,
      };
    });

    return NextResponse.json({ success: true, tests: formatted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
