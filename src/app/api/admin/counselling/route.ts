import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

function isValidCalendlyUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname === "calendly.com" || parsed.hostname.endsWith(".calendly.com");
  } catch {
    return false;
  }
}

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
        name,
        academic_year,
        calendly_link,
        is_active,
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

    const STANDARD_ORDER = [
      "JEE 11",
      "JEE 12",
      "JEE Dropper",
      "NEET 11",
      "NEET 12",
      "NEET Dropper",
    ];

    const formatted = (batches || []).map((b) => ({
      ...b,
      enrolled_count: b.student_enrollments?.filter((e: { status: string }) => e.status === "active").length || 0,
    })).sort((a, b) => {
      const idxA = STANDARD_ORDER.indexOf(a.name);
      const idxB = STANDARD_ORDER.indexOf(b.name);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({ success: true, batches: formatted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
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
    const batchId = body.batchId;
    const calendlyUrl = body.calendlyUrl?.trim() || "";

    if (!batchId) {
      return NextResponse.json({ success: false, error: "Batch ID is required" }, { status: 400 });
    }

    if (calendlyUrl && !isValidCalendlyUrl(calendlyUrl)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Calendly URL (e.g. https://calendly.com/...)" },
        { status: 400 }
      );
    }

    const { data: updatedBatch, error } = await supabase
      .from("batches")
      .update({
        calendly_link: calendlyUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", batchId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "UPDATE_BATCH_CALENDLY",
      entity_type: "batches",
      entity_id: batchId,
      details: { calendly_link: calendlyUrl },
    });

    return NextResponse.json({
      success: true,
      batch: updatedBatch,
      message: "Batch Calendly counselling link updated successfully.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update counselling link";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
