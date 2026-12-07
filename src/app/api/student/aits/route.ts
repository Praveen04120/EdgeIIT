import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getStudentAitsFeed } from "@/lib/aits";
import { getAllAitsSchedules } from "@/lib/aitsSchedules";
import { batchKeyToSlug, normalizeBatchKey } from "@/lib/batchPosters";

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

  try {
    const batchId = student.enrollment?.batch_id || null;
    const batchName = student.enrollment?.batches?.name || null;
    const courseName = (student.enrollment?.batches as any)?.courses?.name || null;

    const [{ folders, tests }, scheduleMap] = await Promise.all([
      getStudentAitsFeed(
        {
          studentDbId: student.id,
          batchId,
          batchName,
          courseName,
          targetExam: student.target_exam,
        },
        supabase
      ),
      getAllAitsSchedules(supabase),
    ]);

    const normalizedKey = batchName ? normalizeBatchKey(batchName) : "";
    const slugKey = batchName ? batchKeyToSlug(batchName) : "";
    const batchSchedule =
      (batchId && scheduleMap[batchId]) ||
      (normalizedKey && scheduleMap[normalizedKey]) ||
      (slugKey && scheduleMap[slugKey]) ||
      null;

    return NextResponse.json({
      success: true,
      serverNowIso: new Date().toISOString(),
      folders,
      tests,
      schedule: batchSchedule
        ? {
            fileUrl: batchSchedule.fileUrl,
            downloadUrl: `/api/batches/${encodeURIComponent(
              slugKey || batchId || normalizedKey
            )}/aits-schedule?download=1`,
            fileName: batchSchedule.fileName,
            mimeType: batchSchedule.mimeType,
            batchName: batchSchedule.batchName,
            updatedAt: batchSchedule.updatedAt,
          }
        : null,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading student AITS feed.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
