import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAitsPaperByTestId } from "@/lib/aits";
import {
  AitsTrackKey,
  doesAitsFolderMatchStudent,
  evaluateAitsStatus,
  formatAitsIstDate,
  mapBatchToAitsTrack,
} from "@/lib/aitsSchedule";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);
  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const testId = searchParams.get("testId")?.trim();
  if (!testId) {
    return NextResponse.json({ success: false, error: "testId query parameter is required" }, { status: 400 });
  }

  try {
    const aitsEntry = await getAitsPaperByTestId(testId, supabase);
    if (!aitsEntry || !aitsEntry.folder || !aitsEntry.paper.isSchedulePublished) {
      return NextResponse.json(
        { success: false, error: "AITS test not found or schedule has not been published yet." },
        { status: 404 }
      );
    }

    // Verify batch / course access
    const { data: enrollments } = await supabase
      .from("student_enrollments")
      .select("batch_id, batches(id, name, courses(title, exam_category))")
      .eq("student_id", student.id)
      .eq("enrollment_status", "active");

    const studentTracks = new Set<AitsTrackKey>();
    const batchIds = new Set<string>();
    if (student.enrollment?.batch_id) batchIds.add(student.enrollment.batch_id);

    const primaryTrack = mapBatchToAitsTrack({
      batchName: student.enrollment?.batches?.name,
      courseName: (student.enrollment?.batches as any)?.courses?.title,
      targetExam: student.target_exam,
    });
    if (primaryTrack) studentTracks.add(primaryTrack);

    for (const enr of (enrollments || []) as any[]) {
      if (enr.batch_id) batchIds.add(enr.batch_id);
      const t = mapBatchToAitsTrack({
        batchName: enr.batches?.name,
        courseName: enr.batches?.courses?.title,
        targetExam: enr.batches?.courses?.exam_category,
      });
      if (t) studentTracks.add(t);
    }

    const assignedFolderIds = new Set<string>();
    if (aitsEntry.folder.assignedBatchIds.some((id) => batchIds.has(id))) {
      assignedFolderIds.add(aitsEntry.folder.id);
    }

    if (!doesAitsFolderMatchStudent(aitsEntry.folder, studentTracks, assignedFolderIds)) {
      return NextResponse.json(
        { success: false, error: "You do not have access to this AITS paper's solutions." },
        { status: 403 }
      );
    }

    // Check attempt & authoritative availability status
    const { data: attempts } = await supabase
      .from("exam_attempts")
      .select("id, status, started_at, submitted_at, deadline_at")
      .eq("student_id", student.id)
      .eq("test_id", testId)
      .order("created_at", { ascending: true });

    const latestAttempt =
      attempts && attempts.length > 0 ? attempts[attempts.length - 1] : null;

    const evalRes = evaluateAitsStatus({
      scheduledDate: aitsEntry.paper.scheduledDate,
      isSchedulePublished: aitsEntry.paper.isSchedulePublished,
      attempt: latestAttempt
        ? {
            id: latestAttempt.id,
            status: latestAttempt.status,
            startedAt: latestAttempt.started_at,
            submittedAt: latestAttempt.submitted_at,
            deadlineAt: latestAttempt.deadline_at,
          }
        : null,
    });

    if (evalRes.status !== "missed" && evalRes.status !== "completed") {
      return NextResponse.json(
        {
          success: false,
          availabilityStatus: evalRes.status,
          error:
            "Solutions unlock only after you complete the test or after the 3:00 PM IST window closes.",
        },
        { status: 403 }
      );
    }

    // Fetch test info & official questions + answers + detailed solutions ONLY (no fake marks/rank/responses)
    const [{ data: testRow }, { data: testQuestions, error: tqErr }] = await Promise.all([
      supabase
        .from("tests")
        .select("id, title, description, exam_type, duration_minutes, total_marks")
        .eq("id", testId)
        .single(),
      supabase
        .from("test_questions")
        .select(
          `
          id,
          question_order,
          section_name,
          positive_marks,
          negative_marks,
          questions (
            id,
            subject,
            chapter,
            question_type,
            question_text,
            question_image_url,
            correct_numerical_value,
            numerical_tolerance,
            detailed_solution_text,
            detailed_solution_image_url,
            question_options (
              id,
              option_letter,
              option_text,
              option_image_url,
              is_correct
            )
          )
        `
        )
        .eq("test_id", testId)
        .order("question_order", { ascending: true }),
    ]);

    if (tqErr || !testRow) {
      return NextResponse.json(
        { success: false, error: "Failed loading test questions & solutions." },
        { status: 500 }
      );
    }

    const questions = (testQuestions || [])
      .filter((tq: any) => tq.questions)
      .map((tq: any) => {
        const q = tq.questions;
        const sortedOptions = [...(q.question_options || [])].sort((a: any, b: any) =>
          String(a.option_letter).localeCompare(String(b.option_letter))
        );
        return {
          questionOrder: tq.question_order,
          sectionName: tq.section_name || q.subject,
          positiveMarks: tq.positive_marks,
          negativeMarks: tq.negative_marks,
          questionId: q.id,
          subject: q.subject,
          chapter: q.chapter,
          questionType: q.question_type,
          questionText: q.question_text,
          questionImageUrl: q.question_image_url,
          correctNumericalValue: q.correct_numerical_value,
          numericalTolerance: q.numerical_tolerance,
          detailedSolutionText: q.detailed_solution_text,
          detailedSolutionImageUrl: q.detailed_solution_image_url,
          options: sortedOptions.map((opt: any) => ({
            id: opt.id,
            letter: opt.option_letter,
            text: opt.option_text,
            imageUrl: opt.option_image_url,
            isCorrect: Boolean(opt.is_correct),
          })),
        };
      });

    return NextResponse.json({
      success: true,
      mode: evalRes.status === "missed" ? "missed_solutions_only" : "completed_review",
      attemptId: latestAttempt?.id || null,
      test: {
        id: testRow.id,
        title: testRow.title,
        description: testRow.description,
        examType: testRow.exam_type,
        durationMinutes: testRow.duration_minutes,
        totalMarks: testRow.total_marks,
        sequenceNumber: aitsEntry.paper.sequenceNumber,
        scheduledDate: aitsEntry.paper.scheduledDate,
        formattedDate: aitsEntry.paper.scheduledDate
          ? formatAitsIstDate(aitsEntry.paper.scheduledDate)
          : "TBA",
        folderName: aitsEntry.folder.name,
      },
      questions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading AITS solutions.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
