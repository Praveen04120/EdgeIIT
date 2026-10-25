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
    const { data: courses, error } = await supabase
      .from("courses")
      .select(
        `
        id,
        code,
        name,
        exam_category,
        description,
        is_active,
        created_at,
        batches (
          id,
          name,
          academic_year,
          is_active
        )
      `
      )
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, courses: courses || [] });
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
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const examCategory = String(body.examCategory || "JEE").toUpperCase();
    const description = String(body.description || "").trim();

    if (!code || !name) {
      return NextResponse.json({ success: false, error: "Course code and name are required" }, { status: 400 });
    }

    const { data: newCourse, error } = await supabase
      .from("courses")
      .insert({
        code,
        name,
        exam_category: examCategory,
        description: description || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_COURSE",
      entity_type: "courses",
      entity_id: newCourse.id,
      details: { code, name, exam_category: examCategory },
    });

    return NextResponse.json({ success: true, course: newCourse });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create course";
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
      return NextResponse.json({ success: false, error: "Course ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name) updates.name = body.name.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.exam_category) updates.exam_category = body.exam_category;
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: updatedCourse, error } = await supabase
      .from("courses")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, course: updatedCourse });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update course";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
