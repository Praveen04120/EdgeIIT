import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { computeAuthoritativeTiming } from "@/lib/examTimer";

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
    const { attemptId, questionId, selectedOptionId, selectedOptionLetter, numericalValue, responseStatus } = body;

    if (!attemptId || !questionId) {
      return NextResponse.json({ success: false, error: "Attempt ID and Question ID required" }, { status: 400 });
    }

    // 1. Verify attempt ownership, status, and authoritative test duration
    const { data: attempt, error: aErr } = await supabase
      .from("exam_attempts")
      .select("id, student_id, test_id, status, started_at, deadline_at, tests(id, duration_minutes, updated_at)")
      .eq("id", attemptId)
      .eq("student_id", student.id)
      .single();

    if (aErr || !attempt) {
      return NextResponse.json({ success: false, error: "Attempt session not found" }, { status: 404 });
    }

    if (attempt.status !== "in_progress") {
      return NextResponse.json(
        { success: false, error: "This examination attempt has already concluded." },
        { status: 400 }
      );
    }

    const linkedTest = (attempt as any).tests;
    const durationMinutes = Number(linkedTest?.duration_minutes) || 180;
    const timing = computeAuthoritativeTiming({
      startedAt: attempt.started_at,
      durationMinutes,
    });

    if (attempt.deadline_at !== timing.deadlineAt) {
      await supabase
        .from("exam_attempts")
        .update({
          deadline_at: timing.deadlineAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", attemptId);
    }

    if (timing.isExpired) {
      return NextResponse.json(
        {
          success: false,
          expired: true,
          error: "Allotted examination time has expired.",
          durationMinutes: timing.durationMinutes,
          deadlineAt: timing.deadlineAt,
          remainingSeconds: 0,
        },
        { status: 400 }
      );
    }

    // Parse numerical value if provided
    let numVal: number | null = null;
    if (numericalValue !== undefined && numericalValue !== null && String(numericalValue).trim() !== "") {
      const parsed = parseFloat(String(numericalValue).trim());
      if (!isNaN(parsed)) {
        numVal = parsed;
      }
    }

    // 2. Upsert into attempt_responses
    const validStatus = [
      "not_visited",
      "visited",
      "answered",
      "marked_for_review",
      "answered_marked_for_review",
    ].includes(responseStatus)
      ? responseStatus
      : "visited";

    const { error: upsertErr } = await supabase.from("attempt_responses").upsert(
      {
        attempt_id: attemptId,
        question_id: questionId,
        selected_option_id: selectedOptionId || null,
        selected_option_letter: selectedOptionLetter || null,
        numerical_value: numVal,
        response_status: validStatus,
        saved_at: new Date().toISOString(),
      },
      { onConflict: "attempt_id,question_id" }
    );

    if (upsertErr) {
      return NextResponse.json({ success: false, error: upsertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      savedAt: new Date().toISOString(),
      durationMinutes: timing.durationMinutes,
      deadlineAt: timing.deadlineAt,
      remainingSeconds: timing.remainingSeconds,
      configVersion: linkedTest?.updated_at || null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
