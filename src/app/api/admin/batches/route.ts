import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { data: batches, error } = await supabase
      .from("batches")
      .select(
        `
        id,
        course_id,
        name,
        academic_year,
        start_date,
        calendly_link,
        is_active,
        created_at,
        courses (
          id,
          code,
          name,
          exam_category
        ),
        student_enrollments (
          id,
          status
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Attach student count
    const formatted = (batches || []).map((b) => ({
      ...b,
      enrolled_count: b.student_enrollments?.filter((e: { status: string }) => e.status === "active").length || 0,
    }));

    return NextResponse.json({ success: true, batches: formatted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const courseId = body.courseId;
    const name = String(body.name || "").trim();
    const academicYear = String(body.academicYear || "2026-2027").trim();
    const startDate = body.startDate || null;
    const calendlyLink = body.calendlyLink?.trim() || null;

    if (!courseId || !name) {
      return NextResponse.json({ success: false, error: "Course and batch name are required" }, { status: 400 });
    }

    const { data: newBatch, error } = await supabase
      .from("batches")
      .insert({
        course_id: courseId,
        name,
        academic_year: academicYear,
        start_date: startDate,
        calendly_link: calendlyLink,
        is_active: true,
      })
      .select(
        `
        id,
        course_id,
        name,
        academic_year,
        start_date,
        calendly_link,
        is_active,
        courses (
          id,
          code,
          name
        )
      `
      )
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_BATCH",
      entity_type: "batches",
      entity_id: newBatch.id,
      details: { name, course_id: courseId, academic_year: academicYear },
    });

    return NextResponse.json({ success: true, batch: newBatch });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create batch";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const id = body.id;
    if (!id) {
      return NextResponse.json({ success: false, error: "Batch ID required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name) updates.name = body.name.trim();
    if (body.academic_year) updates.academic_year = body.academic_year.trim();
    if (body.start_date !== undefined) updates.start_date = body.start_date;
    if (body.calendly_link !== undefined) updates.calendly_link = body.calendly_link?.trim() || null;
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: updatedBatch, error } = await supabase
      .from("batches")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, batch: updatedBatch });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update batch";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
