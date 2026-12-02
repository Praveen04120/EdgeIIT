export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { computeAuthoritativeTiming } from "@/lib/examTimer";

/**
 * Lightweight live configuration & authoritative timer sync endpoint
 * called on student exam navigation, focus recovery, or periodic heartbeat.
 */
export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);
  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const attemptId = request.nextUrl.searchParams.get("attemptId")?.trim();
  if (!attemptId) {
    return NextResponse.json({ success: false, error: "Missing attemptId" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { data: attempt, error } = await supabase
      .from("exam_attempts")
      .select("id, student_id, test_id, status, started_at, deadline_at, tests(id, duration_minutes, updated_at)")
      .eq("id", attemptId)
      .eq("student_id", student.id)
      .maybeSingle();

    if (error || !attempt) {
      return NextResponse.json({ success: false, error: "Attempt not found" }, { status: 404 });
    }

    const linkedTest = (attempt as any).tests;
    const durationMinutes = Number(linkedTest?.duration_minutes) || 180;
    const timing = computeAuthoritativeTiming({
      startedAt: attempt.started_at,
      durationMinutes,
    });

    if (attempt.status === "in_progress" && attempt.deadline_at !== timing.deadlineAt) {
      await supabase
        .from("exam_attempts")
        .update({
          deadline_at: timing.deadlineAt,
          updated_at: new Date().toISOString(),
        })
        .eq("id", attempt.id);
    }

    return NextResponse.json(
      {
        success: true,
        status: attempt.status,
        durationMinutes: timing.durationMinutes,
        startedAt: timing.startedAt,
        deadlineAt: timing.deadlineAt,
        remainingSeconds: timing.remainingSeconds,
        elapsedSeconds: timing.elapsedSeconds,
        isExpired: timing.isExpired,
        configVersion: linkedTest?.updated_at || null,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Sync failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
