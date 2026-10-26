import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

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
    if (!batchId) {
      return NextResponse.json({
        success: true,
        counselling: {
          hasBatch: false,
          batchName: null,
          calendlyLink: null,
          message: "You are not assigned to an active batch yet. Please contact your coordinator.",
        },
      });
    }

    const { data: batch, error } = await supabase
      .from("batches")
      .select("id, name, academic_year, calendly_link, is_active")
      .eq("id", batchId)
      .single();

    if (error || !batch) {
      return NextResponse.json({
        success: true,
        counselling: {
          hasBatch: false,
          batchName: null,
          calendlyLink: null,
          message: "Batch information not found.",
        },
      });
    }

    return NextResponse.json({
      success: true,
      counselling: {
        hasBatch: true,
        batchId: batch.id,
        batchName: batch.name,
        academicYear: batch.academic_year,
        calendlyLink: batch.calendly_link || null,
        message: batch.calendly_link
          ? "Your batch-exclusive 1-on-1 IITian counselling calendar is active."
          : "Your batch coordinator has not assigned a Calendly booking link yet.",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
