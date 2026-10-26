import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized student session" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const studentDbId = student.id;

    // Fetch all completed attempts for this student
    const { data: attempts, error } = await supabase
      .from("exam_attempts")
      .select(
        `
        id,
        test_id,
        status,
        started_at,
        submitted_at,
        time_spent_seconds,
        total_score,
        max_marks,
        percentage,
        total_questions,
        correct_count,
        incorrect_count,
        unanswered_count,
        subject_breakdown,
        tests (
          title,
          exam_type
        )
      `
      )
      .eq("student_id", studentDbId)
      .eq("status", "completed")
      .order("submitted_at", { ascending: true });

    if (error || !attempts || attempts.length === 0) {
      return NextResponse.json({
        success: true,
        summary: {
          totalCompleted: 0,
          averagePercentage: 0,
          highestScore: 0,
          overallAccuracy: 0,
        },
        attemptsHistory: [],
        subjectAccuracy: {},
      });
    }

    let totalPercentageSum = 0;
    let highestScore = 0;
    let totalCorrect = 0;
    let totalAnswered = 0;

    const subjectStats: Record<string, { correct: number; total: number; score: number; maxScore: number }> = {};

    const formattedHistory = attempts.map((att) => {
      const p = parseFloat(String(att.percentage || 0));
      const s = parseFloat(String(att.total_score || 0));
      totalPercentageSum += p;
      if (s > highestScore) highestScore = s;

      const answered = att.correct_count + att.incorrect_count;
      totalAnswered += answered;
      totalCorrect += att.correct_count;

      // Aggregate subject breakdown
      const sb = (att.subject_breakdown as any) || {};
      for (const [subj, data] of Object.entries(sb)) {
        const d = data as any;
        if (!subjectStats[subj]) {
          subjectStats[subj] = { correct: 0, total: 0, score: 0, maxScore: 0 };
        }
        subjectStats[subj].correct += d.correct || 0;
        subjectStats[subj].total += (d.correct || 0) + (d.incorrect || 0);
        subjectStats[subj].score += d.score || 0;
        subjectStats[subj].maxScore += d.maxScore || 0;
      }

      return {
        attemptId: att.id,
        testId: att.test_id,
        testTitle: (att.tests as any)?.title || "CBT Mock Test",
        examType: (att.tests as any)?.exam_type || "JEE",
        submittedAt: att.submitted_at,
        timeSpentMinutes: Math.round((att.time_spent_seconds || 0) / 60),
        score: att.total_score,
        maxMarks: att.max_marks,
        percentage: att.percentage,
        accuracy: answered > 0 ? parseFloat(((att.correct_count / answered) * 100).toFixed(1)) : 0,
        correctCount: att.correct_count,
        incorrectCount: att.incorrect_count,
        unansweredCount: att.unanswered_count,
      };
    });

    const averagePercentage = parseFloat((totalPercentageSum / attempts.length).toFixed(1));
    const overallAccuracy =
      totalAnswered > 0 ? parseFloat(((totalCorrect / totalAnswered) * 100).toFixed(1)) : 0;

    const formattedSubjectAccuracy: Record<string, { accuracy: number; questionsAttempted: number; netScore: number }> =
      {};
    for (const [subj, data] of Object.entries(subjectStats)) {
      formattedSubjectAccuracy[subj] = {
        accuracy: data.total > 0 ? parseFloat(((data.correct / data.total) * 100).toFixed(1)) : 0,
        questionsAttempted: data.total,
        netScore: data.score,
      };
    }

    return NextResponse.json({
      success: true,
      summary: {
        totalCompleted: attempts.length,
        averagePercentage,
        highestScore,
        overallAccuracy,
      },
      attemptsHistory: formattedHistory,
      subjectAccuracy: formattedSubjectAccuracy,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
