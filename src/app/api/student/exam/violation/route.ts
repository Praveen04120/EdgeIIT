import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function POST(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);
  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized session" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const attemptId = body.attemptId;
    const violationType = body.violationType || "tab_switch";

    if (!attemptId) {
      return NextResponse.json({ success: false, error: "attemptId is required" }, { status: 400 });
    }

    // 1. Fetch attempt
    const { data: attempt, error: aErr } = await supabase
      .from("exam_attempts")
      .select("*")
      .eq("id", attemptId)
      .eq("student_id", student.id)
      .single();

    if (aErr || !attempt) {
      return NextResponse.json({ success: false, error: "Attempt session not found" }, { status: 404 });
    }

    if (attempt.status !== "in_progress") {
      return NextResponse.json({
        success: true,
        isTerminated: true,
        violationCount: 3,
        message: "Attempt already concluded.",
      });
    }

    // Extract current violation count
    const currentSnapshot = (attempt.marking_snapshot as Record<string, any>) || {};
    const existingCount = typeof attempt.violation_count === "number"
      ? attempt.violation_count
      : (currentSnapshot.violationCount || 0);

    // De-duplicate rapid visibility change / window blur jitter within 3 seconds
    const lastAt = currentSnapshot.lastViolationAt ? new Date(currentSnapshot.lastViolationAt).getTime() : 0;
    const nowTime = Date.now();
    if (lastAt && (nowTime - lastAt) < 3000) {
      return NextResponse.json({
        success: true,
        violationCount: existingCount,
        isTerminated: existingCount >= 3,
        remainingWarnings: Math.max(0, 3 - existingCount),
        message: `Warning: Window or tab switch detected (${existingCount}/3). Please remain on the examination window.`,
      });
    }

    const newCount = existingCount + 1;
    const isTerminated = newCount >= 3;
    const terminationReason = isTerminated
      ? "Your examination was automatically terminated because the permitted window/tab switch violation limit (3 strikes) was exceeded."
      : null;

    const updatedSnapshot = {
      ...currentSnapshot,
      violationCount: newCount,
      isTerminated,
      terminationReason,
      lastViolationAt: new Date().toISOString(),
      violations: [
        ...(currentSnapshot.violations || []),
        { type: violationType, timestamp: new Date().toISOString(), strike: newCount }
      ]
    };

    const updatePayload: Record<string, any> = {
      marking_snapshot: updatedSnapshot,
      updated_at: new Date().toISOString(),
    };

    // If top-level columns exist in DB, set them
    if ("violation_count" in attempt) {
      updatePayload.violation_count = newCount;
    }
    if ("termination_reason" in attempt && isTerminated) {
      updatePayload.termination_reason = terminationReason;
    }

    if (isTerminated) {
      updatePayload.submitted_at = new Date().toISOString();
      // Try setting status to 'terminated', fallback to 'expired' if constraint requires
      updatePayload.status = "terminated";
      let { error: uErr } = await supabase
        .from("exam_attempts")
        .update(updatePayload)
        .eq("id", attemptId);

      if (uErr) {
        updatePayload.status = "expired";
        await supabase
          .from("exam_attempts")
          .update(updatePayload)
          .eq("id", attemptId);
      }
    } else {
      await supabase
        .from("exam_attempts")
        .update(updatePayload)
        .eq("id", attemptId);
    }

    return NextResponse.json({
      success: true,
      violationCount: newCount,
      isTerminated,
      remainingWarnings: Math.max(0, 3 - newCount),
      message: isTerminated
        ? "Your examination has been automatically ended because the permitted violation limit was exceeded."
        : `Warning: Window or tab switch detected (${newCount}/3). Please remain on the examination window.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

