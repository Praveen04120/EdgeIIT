import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllCoursePricing, normalizeCourseCode } from "@/lib/coursePricing";

const STANDARD_BATCHES_CONFIG = [
  { name: "JEE 11", courseCode: "JEE_11" },
  { name: "JEE 12", courseCode: "JEE_12" },
  { name: "JEE Dropper", courseCode: "JEE_DROPPER" },
  { name: "NEET 11", courseCode: "NEET_11" },
  { name: "NEET 12", courseCode: "NEET_12" },
  { name: "NEET Dropper", courseCode: "NEET_DROPPER" },
];

const STANDARD_ORDER = ["JEE 11", "JEE 12", "JEE Dropper", "NEET 11", "NEET 12", "NEET Dropper"];

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    let { data: batches, error } = await supabase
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

    // Verify all 6 standard batches exist; self-heal if any are missing
    const existingNames = new Set((batches || []).map((b) => b.name));
    const missingStandard = STANDARD_BATCHES_CONFIG.filter((s) => !existingNames.has(s.name));

    if (missingStandard.length > 0) {
      const { data: courses } = await supabase.from("courses").select("id, code");
      const courseMap = new Map((courses || []).map((c) => [c.code, c.id]));

      for (const std of missingStandard) {
        const courseId = courseMap.get(std.courseCode);
        if (courseId) {
          await supabase.from("batches").insert({
            course_id: courseId,
            name: std.name,
            academic_year: "2026-2027",
            calendly_link: "https://calendly.com/edgeiit/iitian-couselling-edgeiit",
            is_active: true,
          });
        }
      }

      // Re-query after inserting missing standard batches
      const refetched = await supabase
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

      if (refetched.data) {
        batches = refetched.data;
      }
    }

    const allPricing = await getAllCoursePricing(supabase);

    // Attach enrolled student count and authentic selling pricing
    const formatted = (batches || []).map((b) => {
      const code = normalizeCourseCode((b as any).courses?.code || b.name);
      const priceInfo = allPricing[code];
      return {
        ...b,
        selling_price: priceInfo?.sellingPrice ?? 999,
        actual_price: priceInfo?.actualPrice ?? 1499,
        discounted_price: priceInfo?.discountedPrice ?? 999,
        enrolled_count:
          b.student_enrollments?.filter((e: { status: string }) => e.status === "active").length || 0,
      };
    });

    // Sort standard batches in exact required order, followed by custom batches
    formatted.sort((a, b) => {
      const idxA = STANDARD_ORDER.indexOf(a.name);
      const idxB = STANDARD_ORDER.indexOf(b.name);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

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
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Management." },
      { status: 403 }
    );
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
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Management." },
      { status: 403 }
    );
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
