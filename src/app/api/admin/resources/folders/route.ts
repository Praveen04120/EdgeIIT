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
    const { data: folders, error } = await supabase
      .from("resource_folders")
      .select(
        `
        id,
        name,
        description,
        exam_category,
        subject,
        is_active,
        display_order,
        created_at,
        study_resources (
          id,
          is_active
        )
      `
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Fetch active assignments for these folders to show assigned batch
    const { data: assignments } = await supabase
      .from("resource_assignments")
      .select("folder_id, batch_id, batches(id, name)")
      .eq("assignment_type", "FOLDER")
      .eq("status", "active");

    const formatted = (folders || []).map((f) => {
      const match = (assignments || []).find((a) => a.folder_id === f.id);
      const batchName = (match?.batches as any)?.name || null;
      const batchId = match?.batch_id || null;
      return {
        ...f,
        batch_id: batchId,
        batch_name: batchName,
        resource_count: f.study_resources?.filter((r: { is_active: boolean }) => r.is_active).length || 0,
      };
    });

    return NextResponse.json({ success: true, folders: formatted });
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
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const examCategory = String(body.examCategory || "JEE").toUpperCase();
    const subject = String(body.subject || "").trim();

    if (!name) {
      return NextResponse.json({ success: false, error: "Folder name is required" }, { status: 400 });
    }

    const { data: newFolder, error } = await supabase
      .from("resource_folders")
      .insert({
        name,
        description: description || null,
        exam_category: examCategory,
        subject: subject || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_RESOURCE_FOLDER",
      entity_type: "resource_folders",
      entity_id: newFolder.id,
      details: { name, exam_category: examCategory },
    });

    return NextResponse.json({ success: true, folder: newFolder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create folder";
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
      return NextResponse.json({ success: false, error: "Folder ID required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name) updates.name = body.name.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.exam_category) updates.exam_category = body.exam_category;
    if (body.subject !== undefined) updates.subject = body.subject.trim();
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: updatedFolder, error } = await supabase
      .from("resource_folders")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, folder: updatedFolder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update folder";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing folder ID" }, { status: 400 });
    }

    const { data: folder, error: fetchErr } = await supabase
      .from("resource_folders")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !folder) {
      return NextResponse.json({ success: false, error: "Resource folder not found or already deleted." }, { status: 404 });
    }

    // 1. Unlink resources from this folder so they are preserved
    await supabase.from("study_resources").update({ folder_id: null }).eq("folder_id", id);

    // 2. Remove folder assignments
    await supabase.from("resource_assignments").delete().eq("folder_id", id);

    // 3. Delete folder
    const { error: delErr } = await supabase.from("resource_folders").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_RESOURCE_FOLDER",
      entity_type: "resource_folders",
      entity_id: id,
      details: { name: folder.name, timestamp: new Date().toISOString() },
    });

    return NextResponse.json({
      success: true,
      message: `Resource folder "${folder.name}" deleted successfully. Resources inside have been unlinked safely.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete folder";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
