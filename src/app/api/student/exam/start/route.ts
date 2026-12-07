import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { computeAuthoritativeTiming } from "@/lib/examTimer";
import { getAitsPaperByTestId } from "@/lib/aits";
import {
  AitsTrackKey,
  doesAitsFolderMatchStudent,
  evaluateAitsStatus,
  mapBatchToAitsTrack,
} from "@/lib/aitsSchedule";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized student session" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const testId = body.testId;

    if (!testId) {
      return NextResponse.json({ success: false, error: "Test ID is required" }, { status: 400 });
    }

    const studentDbId = student.id;
    const batchId = student.enrollment?.batch_id;

    // 0. Detect whether target test belongs to AITS (isolated scheduling & 1-attempt rules)
    const aitsEntry = await getAitsPaperByTestId(testId, supabase);

    let test: any = null;
    if (aitsEntry) {
      // AITS Authorization: check student's enrolled track / custom folder batch assignment
      const { data: enrollments } = await supabase
        .from("student_enrollments")
        .select("batch_id, batches(id, name, courses(title, exam_category))")
        .eq("student_id", studentDbId)
        .eq("enrollment_status", "active");

      const studentTracks = new Set<AitsTrackKey>();
      const batchIds = new Set<string>();
      if (batchId) batchIds.add(batchId);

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
      if (
        aitsEntry.folder &&
        aitsEntry.folder.assignedBatchIds.some((id) => batchIds.has(id))
      ) {
        assignedFolderIds.add(aitsEntry.folder.id);
      }

      if (
        !aitsEntry.folder ||
        !aitsEntry.folder.isActive ||
        !doesAitsFolderMatchStudent(aitsEntry.folder, studentTracks, assignedFolderIds)
      ) {
        return NextResponse.json(
          { success: false, error: "You are not authorized to access this AITS paper." },
          { status: 403 }
        );
      }

      const { data: aitsTest, error: aTestErr } = await supabase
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
          is_published
        `
        )
        .eq("id", testId)
        .eq("is_published", true)
        .eq("status", "published")
        .single();

      if (aTestErr || !aitsTest) {
        return NextResponse.json(
          { success: false, error: "AITS test not found or schedule has not been published yet." },
          { status: 404 }
        );
      }
      test = aitsTest;
    } else {
      // 1. Regular CBT Entitlement: Is test assigned to student or student's batch?
      let assignmentQuery = supabase
        .from("test_assignments")
        .select("id, assignment_type, folder_id, test_id, status")
        .eq("status", "active");

      if (batchId) {
        assignmentQuery = assignmentQuery.or(
          `and(target_type.eq.BATCH,batch_id.eq.${batchId}),and(target_type.eq.STUDENT,student_id.eq.${studentDbId})`
        );
      } else {
        assignmentQuery = assignmentQuery.eq("target_type", "STUDENT").eq("student_id", studentDbId);
      }

      const { data: assignments, error: aError } = await assignmentQuery;
      if (aError || !assignments || assignments.length === 0) {
        return NextResponse.json(
          { success: false, error: "You are not authorized to access this examination." },
          { status: 403 }
        );
      }

      // 2. Fetch test details (must be published)
      const { data: regTest, error: tError } = await supabase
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
          is_published
        `
        )
        .eq("id", testId)
        .eq("is_published", true)
        .eq("status", "published")
        .single();

      if (tError || !regTest) {
        return NextResponse.json(
          { success: false, error: "Test not found or has not been published yet." },
          { status: 404 }
        );
      }

      // Verify folder assignment match if assigned via folder
      const assignedDirectly = assignments.some((a) => a.assignment_type === "TEST" && a.test_id === testId);
      const assignedViaFolder = assignments.some(
        (a) => a.assignment_type === "FOLDER" && a.folder_id && a.folder_id === regTest.folder_id
      );

      if (!assignedDirectly && !assignedViaFolder) {
        return NextResponse.json(
          { success: false, error: "You are not authorized to attempt this test." },
          { status: 403 }
        );
      }
      test = regTest;
    }

    // 3. Check for existing active attempt to resume
    let activeAttempt: any = null;
    const { data: existingAttempts } = await supabase
      .from("exam_attempts")
      .select("*")
      .eq("student_id", studentDbId)
      .eq("test_id", testId)
      .order("created_at", { ascending: true });

    if (aitsEntry) {
      const latest =
        existingAttempts && existingAttempts.length > 0
          ? existingAttempts[existingAttempts.length - 1]
          : null;

      if (latest && latest.status === "in_progress") {
        const timing = computeAuthoritativeTiming({
          startedAt: latest.started_at,
          durationMinutes: test.duration_minutes,
        });
        if (timing.isExpired) {
          await supabase
            .from("exam_attempts")
            .update({
              status: "expired",
              deadline_at: timing.deadlineAt,
              updated_at: new Date().toISOString(),
            })
            .eq("id", latest.id);
          return NextResponse.json(
            {
              success: false,
              alreadyAttempted: true,
              attemptId: latest.id,
              error: "Your single AITS attempt has expired and cannot be re-attempted.",
            },
            { status: 403 }
          );
        }
        // Active attempt ALWAYS resumes with full 180m from started_at even after 3:00 PM IST!
        if (latest.deadline_at !== timing.deadlineAt) {
          await supabase
            .from("exam_attempts")
            .update({
              deadline_at: timing.deadlineAt,
              updated_at: new Date().toISOString(),
            })
            .eq("id", latest.id);
          latest.deadline_at = timing.deadlineAt;
        }
        activeAttempt = latest;
      } else if (latest) {
        // Strict single-attempt rule for AITS: reject re-attempts!
        return NextResponse.json(
          {
            success: false,
            alreadyAttempted: true,
            isCompleted: latest.status === "completed",
            attemptId: latest.id,
            error: "Each AITS test allows only one attempt. View your submitted scorecard instead.",
          },
          { status: 403 }
        );
      } else {
        // Validate live IST attempt window [09:00 AM, 03:00 PM) on scheduled Sunday
        const evalRes = evaluateAitsStatus({
          scheduledDate: aitsEntry.paper.scheduledDate,
          isSchedulePublished: aitsEntry.paper.isSchedulePublished,
          attempt: null,
        });
        if (!evalRes.canStart) {
          return NextResponse.json(
            {
              success: false,
              availabilityStatus: evalRes.status,
              error: evalRes.reason,
            },
            { status: 403 }
          );
        }
      }
    } else if (existingAttempts && existingAttempts.length > 0) {
      const att = existingAttempts[existingAttempts.length - 1];

      if (att.status === "in_progress") {
        // Always calculate authoritative deadline from started_at + current test.duration_minutes
        const timing = computeAuthoritativeTiming({
          startedAt: att.started_at,
          durationMinutes: test.duration_minutes,
        });

        if (timing.isExpired) {
          // Finalize expired attempt safely without discarding saved responses
          await supabase
            .from("exam_attempts")
            .update({
              status: "expired",
              deadline_at: timing.deadlineAt,
              updated_at: new Date().toISOString(),
            })
            .eq("id", att.id);
          // activeAttempt remains null so a fresh re-attempt is generated below
        } else {
          // Keep stored deadline_at in sync if admin changed test duration
          if (att.deadline_at !== timing.deadlineAt) {
            await supabase
              .from("exam_attempts")
              .update({
                deadline_at: timing.deadlineAt,
                updated_at: new Date().toISOString(),
              })
              .eq("id", att.id);
            att.deadline_at = timing.deadlineAt;
          }
          activeAttempt = att;
        }
      }
      // If previous attempt is completed, expired, or terminated, activeAttempt remains null
      // and step 4 below initializes a brand-new attempt with fresh timer and unique attempt ID!
    }

    // 4. Create new attempt if none in progress
    if (!activeAttempt) {
      const now = new Date();
      const deadline = new Date(now.getTime() + test.duration_minutes * 60 * 1000);

      const { data: newAttempt, error: createErr } = await supabase
        .from("exam_attempts")
        .insert({
          student_id: studentDbId,
          test_id: testId,
          status: "in_progress",
          started_at: now.toISOString(),
          deadline_at: deadline.toISOString(),
          max_marks: test.total_marks,
          marking_snapshot: {
            durationMinutes: test.duration_minutes,
            totalMarks: test.total_marks,
            defaultPositiveMarks: test.default_positive_marks,
            defaultNegativeMarks: test.default_negative_marks,
            examType: test.exam_type,
            isAits: Boolean(aitsEntry),
          },
        })
        .select()
        .single();

      if (createErr || !newAttempt) {
        return NextResponse.json(
          { success: false, error: "Failed to initialize examination session." },
          { status: 500 }
        );
      }

      // Race-condition protection for AITS concurrent double-click/multi-tab start:
      if (aitsEntry) {
        const { data: checkAll } = await supabase
          .from("exam_attempts")
          .select("*")
          .eq("student_id", studentDbId)
          .eq("test_id", testId)
          .order("created_at", { ascending: true });
        if (checkAll && checkAll.length > 1) {
          activeAttempt = checkAll[0];
          const extras = checkAll.slice(1).map((a: any) => a.id);
          await supabase.from("exam_attempts").delete().in("id", extras);
        } else {
          activeAttempt = newAttempt;
        }
      } else {
        activeAttempt = newAttempt;
      }
    }

    // 5. Fetch all questions for this test (WITHOUT correct answers!)
    const { data: testQuestions, error: qErr } = await supabase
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
          difficulty_level,
          question_options (
            id,
            option_letter,
            option_text,
            option_image_url
          )
        )
      `
      )
      .eq("test_id", testId)
      .order("question_order", { ascending: true });

    if (qErr || !testQuestions) {
      return NextResponse.json(
        { success: false, error: "Failed to load examination questions." },
        { status: 500 }
      );
    }

    // Format questions safely (Options sorted by letter, NO is_correct flag)
    const formattedQuestions = testQuestions.map((tq) => {
      const q = tq.questions as any;
      const sortedOptions = (q?.question_options || [])
        .map((opt: any) => ({
          id: opt.id,
          letter: opt.option_letter,
          text: opt.option_text || "",
          imageUrl: opt.option_image_url || null,
        }))
        .sort((a: any, b: any) => a.letter.localeCompare(b.letter));

      return {
        testQuestionId: tq.id,
        questionId: q?.id,
        order: tq.question_order,
        section: tq.section_name || q?.subject || "General",
        subject: q?.subject,
        chapter: q?.chapter || "",
        questionType: q?.question_type,
        questionText: q?.question_text || "",
        questionImageUrl: q?.question_image_url || null,
        positiveMarks: tq.positive_marks || test.default_positive_marks,
        negativeMarks: tq.negative_marks || test.default_negative_marks,
        options: sortedOptions,
      };
    });

    // 6. Fetch previously saved responses for this attempt
    const { data: savedResponses } = await supabase
      .from("attempt_responses")
      .select("question_id, selected_option_id, selected_option_letter, numerical_value, response_status")
      .eq("attempt_id", activeAttempt.id);

    const responsesMap: Record<string, any> = {};
    (savedResponses || []).forEach((r) => {
      responsesMap[r.question_id] = {
        selectedOptionId: r.selected_option_id,
        selectedOptionLetter: r.selected_option_letter,
        numericalValue: r.numerical_value !== null ? String(r.numerical_value) : "",
        responseStatus: r.response_status,
      };
    });

    // 7. Calculate server-controlled remaining time directly from started_at + current duration_minutes
    const authTiming = computeAuthoritativeTiming({
      startedAt: activeAttempt.started_at,
      durationMinutes: test.duration_minutes,
    });
    const remainingSeconds = authTiming.remainingSeconds;

    const activeSnapshot = (activeAttempt.marking_snapshot as Record<string, any>) || {};
    const violationCount = typeof activeAttempt.violation_count === "number"
      ? activeAttempt.violation_count
      : (activeSnapshot.violationCount || 0);

    return NextResponse.json({
      success: true,
      attemptId: activeAttempt.id,
      attempt: {
        id: activeAttempt.id,
        startedAt: activeAttempt.started_at,
        deadlineAt: activeAttempt.deadline_at,
        remainingSeconds,
        violationCount,
      },
      test: {
        id: test.id,
        title: test.title,
        description: test.description,
        instructions: test.instructions,
        examType: test.exam_type,
        durationMinutes: test.duration_minutes,
        totalMarks: test.total_marks,
        positiveMarks: test.default_positive_marks,
        negativeMarks: test.default_negative_marks,
        totalQuestions: formattedQuestions.length,
      },
      questions: formattedQuestions,
      savedResponses: responsesMap,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
