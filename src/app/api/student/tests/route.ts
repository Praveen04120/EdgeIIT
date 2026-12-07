import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getTestIdsForFolders } from "@/lib/testFolders";
import { loadAitsRegistry } from "@/lib/aits";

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

    // Resolve any tests belonging to assigned folders via many-to-many memberships
    const folderMemberTestIds = await getTestIdsForFolders(supabase, folderIds);
    const combinedTestIds = Array.from(new Set([...individualTestIds, ...folderMemberTestIds]));

    // 2. Fetch published tests (filtered by student's authentic enrolled exam type)
    let studentExamType: "JEE" | "NEET" | null = null;
    const courseExamCategory = (student.enrollment?.batches as any)?.courses?.exam_category?.toUpperCase();
    if (courseExamCategory === "JEE" || courseExamCategory === "NEET") {
      studentExamType = courseExamCategory;
    } else if (student.target_exam?.toUpperCase() === "JEE" || student.target_exam?.toUpperCase() === "NEET") {
      studentExamType = student.target_exam.toUpperCase() as "JEE" | "NEET";
    } else if (student.enrollment?.batches?.name) {
      const bName = student.enrollment.batches.name.toUpperCase();
      if (bName.includes("JEE")) studentExamType = "JEE";
      else if (bName.includes("NEET")) studentExamType = "NEET";
    }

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

    // Filter strictly by the student's authentic exam track (JEE or NEET)
    if (studentExamType) {
      testsQuery = testsQuery.eq("exam_type", studentExamType);
    }

    const conditions: string[] = [];
    if (folderIds.length > 0) {
      conditions.push(`folder_id.in.(${folderIds.join(",")})`);
    }
    if (combinedTestIds.length > 0) {
      conditions.push(`id.in.(${combinedTestIds.join(",")})`);
    }

    if (conditions.length === 0) {
      return NextResponse.json({ success: true, tests: [] });
    }

    testsQuery = testsQuery.or(conditions.join(","));
    const { data: rawTests, error: tError } = await testsQuery.order("created_at", { ascending: false });

    if (tError || !rawTests) {
      return NextResponse.json({ success: true, tests: [] });
    }

    // Exclude AITS tests from regular CBT Tests list (AITS lives in /student/aits)
    const { aitsTestIdSet } = await loadAitsRegistry(supabase);

    // Deduplicate tests strictly by ID
    const testsMap = new Map<string, any>();
    rawTests.forEach((t) => {
      if (aitsTestIdSet.has(t.id)) return;
      if (!testsMap.has(t.id)) {
        testsMap.set(t.id, t);
      }
    });
    const tests = Array.from(testsMap.values());

    if (tests.length === 0) {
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
        percentage,
        created_at
      `
      )
      .eq("student_id", studentDbId)
      .in("test_id", testIds)
      .order("created_at", { ascending: true });

    // Group attempts by test_id chronologically
    const attemptsByTest = new Map<string, any[]>();
    (attempts || []).forEach((att) => {
      const list = attemptsByTest.get(att.test_id) || [];
      list.push(att);
      attemptsByTest.set(att.test_id, list);
    });

    // 4. Format output
    const formatted = tests.map((t) => {
      const chronological = attemptsByTest.get(t.id) || [];
      const formattedAttempts = chronological.map((att, idx) => {
        let timeTakenSeconds: number | null = null;
        if (att.submitted_at && att.started_at) {
          const diffMs = new Date(att.submitted_at).getTime() - new Date(att.started_at).getTime();
          timeTakenSeconds = Math.max(0, Math.round(diffMs / 1000));
        }
        return {
          id: att.id,
          attemptNumber: idx + 1,
          status: att.status,
          startedAt: att.started_at,
          submittedAt: att.submitted_at,
          deadlineAt: att.deadline_at,
          totalScore: att.total_score,
          maxMarks: att.max_marks ?? t.total_marks,
          percentage: att.percentage,
          timeTakenSeconds,
        };
      });

      // Latest attempt first for UI listing
      const attemptsList = [...formattedAttempts].reverse();
      const latestAttempt = attemptsList[0] || null;

      let attemptStatus = "not_started";
      if (latestAttempt) {
        if (latestAttempt.status === "in_progress") {
          const isExpired = new Date(latestAttempt.deadlineAt).getTime() < Date.now();
          attemptStatus = isExpired ? "completed" : "in_progress";
        } else {
          attemptStatus = "completed";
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
        attemptCount: formattedAttempts.length,
        attempts: attemptsList,
        attempt: latestAttempt,
      };
    });

    return NextResponse.json({ success: true, tests: formatted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
