import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { predictMockTestPerformance } from "@/lib/predictionEngine";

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
    const attemptId = body.attemptId;

    if (!attemptId) {
      return NextResponse.json({ success: false, error: "Attempt ID is required" }, { status: 400 });
    }

    // 1. Verify attempt ownership & status
    const { data: attempt, error: aErr } = await supabase
      .from("exam_attempts")
      .select("*, tests(*)")
      .eq("id", attemptId)
      .eq("student_id", student.id)
      .single();

    if (aErr || !attempt) {
      return NextResponse.json({ success: false, error: "Attempt session not found" }, { status: 404 });
    }

    // If already completed, return existing score
    if (attempt.status === "completed") {
      const existingSnapshot = (attempt.marking_snapshot as Record<string, any>) || {};
      const prediction =
        existingSnapshot.prediction ||
        predictMockTestPerformance({
          examType: attempt.tests?.exam_type || "JEE",
          totalScore: attempt.total_score,
          maxMarks: attempt.max_marks,
          subjectBreakdown: attempt.subject_breakdown,
        });

      return NextResponse.json({
        success: true,
        message: "Attempt already submitted",
        result: {
          attemptId: attempt.id,
          testId: attempt.test_id,
          totalScore: attempt.total_score,
          maxMarks: attempt.max_marks,
          percentage: attempt.percentage,
          correctCount: attempt.correct_count,
          incorrectCount: attempt.incorrect_count,
          unansweredCount: attempt.unanswered_count,
          totalQuestions: attempt.total_questions,
          timeSpentSeconds: attempt.time_spent_seconds,
          subjectBreakdown: attempt.subject_breakdown,
          prediction,
        },
      });
    }

    const test = attempt.tests;
    const testId = attempt.test_id;

    // 2. Fetch all test questions with authoritative answers from DB
    const { data: testQuestions, error: tqErr } = await supabase
      .from("test_questions")
      .select(
        `
        id,
        question_order,
        positive_marks,
        negative_marks,
        questions (
          id,
          subject,
          chapter,
          question_type,
          correct_numerical_value,
          numerical_tolerance,
          question_options (
            id,
            option_letter,
            is_correct
          )
        )
      `
      )
      .eq("test_id", testId)
      .order("question_order", { ascending: true });

    if (tqErr || !testQuestions) {
      return NextResponse.json({ success: false, error: "Failed to grade test questions." }, { status: 500 });
    }

    // 3. Fetch all saved student responses for this attempt
    const { data: studentResponses } = await supabase
      .from("attempt_responses")
      .select("*")
      .eq("attempt_id", attemptId);

    const responseByQuestionId = new Map<string, any>();
    (studentResponses || []).forEach((r) => {
      responseByQuestionId.set(r.question_id, r);
    });

    // 4. Authoritative Grading Loop
    let totalScore = 0;
    let maxMarks = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    const subjectStats: Record<
      string,
      { total: number; correct: number; incorrect: number; unanswered: number; score: number; maxScore: number }
    > = {};

    const responseUpdates: Array<{
      id?: string;
      attempt_id: string;
      question_id: string;
      is_correct: boolean | null;
      marks_awarded: number;
    }> = [];

    for (const tq of testQuestions) {
      const q = tq.questions as any;
      const questionId = q.id;
      const subject = q.subject || "General";
      const posMarks = parseFloat(tq.positive_marks || test?.default_positive_marks || 4.0);
      const negMarks = parseFloat(tq.negative_marks || test?.default_negative_marks || 1.0);

      maxMarks += posMarks;

      if (!subjectStats[subject]) {
        subjectStats[subject] = { total: 0, correct: 0, incorrect: 0, unanswered: 0, score: 0, maxScore: 0 };
      }
      subjectStats[subject].total += 1;
      subjectStats[subject].maxScore += posMarks;

      const studentResp = responseByQuestionId.get(questionId);

      let isCorrect: boolean | null = null;
      let marksAwarded = 0;

      const correctOptions = (q.question_options || []).filter((opt: any) => opt.is_correct);
      const isMultiCorrect = q.question_type === "MCQ_MULTIPLE" || correctOptions.length > 1;

      if (isMultiCorrect) {
        const correctLetters = correctOptions.map((opt: any) => String(opt.option_letter).toUpperCase().trim()).sort();
        const rawLetter = String(studentResp?.selected_option_letter || "");
        const studentLetters = rawLetter
          .split(/[\s,]+/)
          .map((s: string) => s.trim().toUpperCase())
          .filter(Boolean)
          .sort();

        if (studentLetters.length > 0) {
          const hasIncorrectChoice = studentLetters.some((l: string) => !correctLetters.includes(l));
          const allCorrectChosen =
            correctLetters.length === studentLetters.length &&
            correctLetters.every((l: string) => studentLetters.includes(l));

          if (allCorrectChosen) {
            isCorrect = true;
            marksAwarded = posMarks;
            correctCount += 1;
            subjectStats[subject].correct += 1;
          } else if (hasIncorrectChoice) {
            isCorrect = false;
            marksAwarded = -Math.abs(negMarks);
            incorrectCount += 1;
            subjectStats[subject].incorrect += 1;
          } else {
            // Partially correct with zero incorrect choices: award 1 mark per correct choice
            isCorrect = true;
            marksAwarded = Math.min(posMarks, studentLetters.length * 1.0);
            correctCount += 1;
            subjectStats[subject].correct += 1;
          }
        } else {
          unansweredCount += 1;
          subjectStats[subject].unanswered += 1;
        }
      } else if (q.question_type === "MCQ_SINGLE") {
        const correctOpt = (q.question_options || []).find((opt: any) => opt.is_correct);
        const selectedOptId = studentResp?.selected_option_id;
        const selectedLetter = studentResp?.selected_option_letter;

        if (selectedOptId || selectedLetter) {
          const isMatch =
            (selectedOptId && correctOpt && selectedOptId === correctOpt.id) ||
            (selectedLetter && correctOpt && selectedLetter === correctOpt.option_letter);

          if (isMatch) {
            isCorrect = true;
            marksAwarded = posMarks;
            correctCount += 1;
            subjectStats[subject].correct += 1;
          } else {
            isCorrect = false;
            marksAwarded = -Math.abs(negMarks);
            incorrectCount += 1;
            subjectStats[subject].incorrect += 1;
          }
        } else {
          // Unanswered
          unansweredCount += 1;
          subjectStats[subject].unanswered += 1;
        }
      } else if (q.question_type === "NUMERICAL") {
        const studentVal = studentResp?.numerical_value;
        const correctVal = q.correct_numerical_value;
        const tolerance = q.numerical_tolerance || 0;

        if (studentVal !== null && studentVal !== undefined) {
          const diff = Math.abs(parseFloat(studentVal) - parseFloat(correctVal));
          if (diff <= tolerance) {
            isCorrect = true;
            marksAwarded = posMarks;
            correctCount += 1;
            subjectStats[subject].correct += 1;
          } else {
            isCorrect = false;
            marksAwarded = -Math.abs(negMarks);
            incorrectCount += 1;
            subjectStats[subject].incorrect += 1;
          }
        } else {
          unansweredCount += 1;
          subjectStats[subject].unanswered += 1;
        }
      }

      totalScore += marksAwarded;
      subjectStats[subject].score += marksAwarded;

      if (studentResp) {
        responseUpdates.push({
          id: studentResp.id,
          attempt_id: attemptId,
          question_id: questionId,
          is_correct: isCorrect,
          marks_awarded: marksAwarded,
        });
      }
    }

    // 5. Update responses with grading
    for (const update of responseUpdates) {
      await supabase
        .from("attempt_responses")
        .update({
          is_correct: update.is_correct,
          marks_awarded: update.marks_awarded,
        })
        .eq("id", update.id);
    }

    // 6. Calculate summary metrics
    const now = new Date();
    const startedAt = new Date(attempt.started_at);
    const timeSpentSeconds = Math.max(0, Math.round((now.getTime() - startedAt.getTime()) / 1000));
    const percentage = maxMarks > 0 ? Math.max(0, parseFloat(((totalScore / maxMarks) * 100).toFixed(2))) : 0;

    // 7. Calculate Percentile & Rank Projections
    const prediction = predictMockTestPerformance({
      examType: test?.exam_type || "JEE",
      totalScore,
      maxMarks,
      subjectBreakdown: subjectStats,
    });

    const updatedSnapshot = {
      ...((attempt.marking_snapshot as Record<string, any>) || {}),
      prediction,
    };

    // 8. Finalize Attempt
    const { error: finalErr } = await supabase
      .from("exam_attempts")
      .update({
        status: "completed",
        submitted_at: now.toISOString(),
        time_spent_seconds: timeSpentSeconds,
        total_score: totalScore,
        max_marks: maxMarks,
        percentage: percentage,
        total_questions: testQuestions.length,
        correct_count: correctCount,
        incorrect_count: incorrectCount,
        unanswered_count: unansweredCount,
        subject_breakdown: subjectStats,
        marking_snapshot: updatedSnapshot,
        updated_at: now.toISOString(),
      })
      .eq("id", attemptId);

    if (finalErr) {
      return NextResponse.json({ success: false, error: "Failed to persist final evaluation." }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Examination submitted and graded successfully",
      result: {
        attemptId: attempt.id,
        testId: attempt.test_id,
        totalScore,
        maxMarks,
        percentage,
        correctCount,
        incorrectCount,
        unansweredCount,
        totalQuestions: testQuestions.length,
        timeSpentSeconds,
        subjectBreakdown: subjectStats,
        prediction,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal evaluation error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
