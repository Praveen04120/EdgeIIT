import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { predictMockTestPerformance } from "@/lib/predictionEngine";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized student session" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const attemptId = searchParams.get("attemptId")?.trim();

  if (!attemptId) {
    return NextResponse.json({ success: false, error: "Attempt ID is required" }, { status: 400 });
  }

  try {
    // 1. Fetch completed attempt
    const { data: attempt, error: aErr } = await supabase
      .from("exam_attempts")
      .select("*, tests(*)")
      .eq("id", attemptId)
      .eq("student_id", student.id)
      .single();

    if (aErr || !attempt) {
      return NextResponse.json({ success: false, error: "Attempt result not found" }, { status: 404 });
    }

    if (attempt.status !== "completed") {
      return NextResponse.json(
        { success: false, error: "This examination has not yet been submitted or graded." },
        { status: 400 }
      );
    }

    const test = attempt.tests;
    const testId = attempt.test_id;

    // 2. Fetch all test questions and solutions
    const { data: testQuestions, error: tqErr } = await supabase
      .from("test_questions")
      .select(
        `
        id,
        question_order,
        positive_marks,
        negative_marks,
        section_name,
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
          difficulty_level,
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
      .order("question_order", { ascending: true });

    if (tqErr || !testQuestions) {
      return NextResponse.json({ success: false, error: "Failed to load detailed question review" }, { status: 500 });
    }

    // 3. Fetch student responses for this attempt
    const { data: studentResponses } = await supabase
      .from("attempt_responses")
      .select("*")
      .eq("attempt_id", attemptId);

    const responseMap = new Map<string, any>();
    (studentResponses || []).forEach((r) => {
      responseMap.set(r.question_id, r);
    });

    // 4. Build Detailed Review Items
    const detailedReview = testQuestions.map((tq) => {
      const q = tq.questions as any;
      const resp = responseMap.get(q.id);

      let studentAnswer = "Unanswered";
      let correctAnswer = "N/A";
      let status: "correct" | "incorrect" | "unanswered" = "unanswered";

      const correctOpts = (q.question_options || []).filter((opt: any) => opt.is_correct);
      const isMulti = q.question_type === "MCQ_MULTIPLE" || correctOpts.length > 1;

      if (isMulti) {
        correctAnswer = correctOpts.length > 0
          ? correctOpts.map((opt: any) => `Option ${opt.option_letter}`).join(", ")
          : "Not specified";

        if (resp?.selected_option_letter) {
          studentAnswer = `Option(s) ${resp.selected_option_letter}`;
          status = resp.is_correct ? "correct" : "incorrect";
        }
      } else if (q.question_type === "MCQ_SINGLE") {
        const correctOpt = correctOpts[0] || (q.question_options || []).find((opt: any) => opt.is_correct);
        correctAnswer = correctOpt ? `Option ${correctOpt.option_letter}${correctOpt.option_text ? `: ${correctOpt.option_text}` : ""}` : "Not specified";

        if (resp?.selected_option_letter || resp?.selected_option_id) {
          const chosenOpt = (q.question_options || []).find(
            (opt: any) => opt.id === resp.selected_option_id || opt.option_letter === resp.selected_option_letter
          );
          studentAnswer = chosenOpt ? `Option ${chosenOpt.option_letter}${chosenOpt.option_text ? `: ${chosenOpt.option_text}` : ""}` : `Option ${resp.selected_option_letter}`;
          status = resp.is_correct ? "correct" : "incorrect";
        }
      } else if (q.question_type === "NUMERICAL") {
        correctAnswer = String(q.correct_numerical_value ?? "N/A");
        if (resp?.numerical_value !== null && resp?.numerical_value !== undefined) {
          studentAnswer = String(resp.numerical_value);
          status = resp.is_correct ? "correct" : "incorrect";
        }
      }

      return {
        questionNumber: tq.question_order,
        subject: q.subject,
        chapter: q.chapter || "",
        questionType: q.question_type,
        questionText: q.question_text || "",
        questionImageUrl: q.question_image_url || null,
        options: (q.question_options || []).map((opt: any) => ({
          letter: opt.option_letter,
          text: opt.option_text || "",
          imageUrl: opt.option_image_url || null,
          isCorrect: opt.is_correct,
        })),
        studentAnswer,
        correctAnswer,
        status,
        marksAwarded: resp?.marks_awarded ?? 0,
        positiveMarks: tq.positive_marks || test?.default_positive_marks || 4.0,
        negativeMarks: tq.negative_marks || test?.default_negative_marks || 1.0,
        solutionText: q.detailed_solution_text || null,
        solutionImageUrl: q.detailed_solution_image_url || null,
      };
    });

    const snapshot = (attempt.marking_snapshot as Record<string, any>) || {};
    const isTerminated = attempt.status === "terminated" || Boolean(snapshot.isTerminated);
    const terminationReason = attempt.termination_reason || snapshot.terminationReason || null;

    let prediction = snapshot.prediction;
    if (!prediction) {
      prediction = predictMockTestPerformance({
        examType: test?.exam_type || "JEE",
        totalScore: attempt.total_score,
        maxMarks: attempt.max_marks,
        subjectBreakdown: attempt.subject_breakdown,
      });
    }

    return NextResponse.json({
      success: true,
      scorecard: {
        attemptId: attempt.id,
        testId: attempt.test_id,
        testTitle: test?.title || "Examination",
        examType: test?.exam_type || "JEE",
        startedAt: attempt.started_at,
        submittedAt: attempt.submitted_at,
        timeSpentSeconds: attempt.time_spent_seconds,
        totalScore: attempt.total_score,
        maxMarks: attempt.max_marks,
        percentage: attempt.percentage,
        totalQuestions: attempt.total_questions,
        correctCount: attempt.correct_count,
        incorrectCount: attempt.incorrect_count,
        unansweredCount: attempt.unanswered_count,
        subjectBreakdown: attempt.subject_breakdown,
        prediction,
        isTerminated,
        terminationReason,
      },
      review: detailedReview,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
