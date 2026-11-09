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
      .from("test_folders")
      .select(
        `
        id,
        name,
        description,
        exam_category,
        is_active,
        display_order,
        created_at,
        tests (
          id,
          status,
          is_published
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const formatted = (folders || []).map((f) => ({
      ...f,
      test_count: f.tests?.length || 0,
      published_count: f.tests?.filter((t: { is_published: boolean }) => t.is_published).length || 0,
    }));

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

    if (!name) {
      return NextResponse.json({ success: false, error: "Test folder name is required" }, { status: 400 });
    }

    const { data: newFolder, error } = await supabase
      .from("test_folders")
      .insert({
        name,
        description: description || null,
        exam_category: examCategory,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_TEST_FOLDER",
      entity_type: "test_folders",
      entity_id: newFolder.id,
      details: { name, exam_category: examCategory },
    });

    return NextResponse.json({ success: true, folder: newFolder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create test folder";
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
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: updatedFolder, error } = await supabase
      .from("test_folders")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, folder: updatedFolder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update test folder";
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
      .from("test_folders")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !folder) {
      return NextResponse.json({ success: false, error: "Test folder not found or already deleted." }, { status: 404 });
    }

    // 1. Unlink tests from this folder (preserving all tests, questions, and attempt history)
    const { error: unlinkErr } = await supabase
      .from("tests")
      .update({ folder_id: null, updated_at: new Date().toISOString() })
      .eq("folder_id", id);

    if (unlinkErr) {
      return NextResponse.json({ success: false, error: "Failed to unlink tests: " + unlinkErr.message }, { status: 500 });
    }

    // 2. Remove folder memberships for this folder (tests themselves remain 100% intact)
    try {
      await supabase.from("test_folder_memberships").delete().eq("folder_id", id);
    } catch {
      // Table may not exist or DB foreign key already cascaded
    }

    // 3. Remove folder-level assignments (test-level assignments remain 100% intact)
    const { error: assignDelErr } = await supabase
      .from("test_assignments")
      .delete()
      .eq("folder_id", id);

    if (assignDelErr) {
      return NextResponse.json({ success: false, error: "Failed to remove folder assignments: " + assignDelErr.message }, { status: 500 });
    }

    // 4. Delete folder container record
    const { error: delErr } = await supabase.from("test_folders").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    // 5. Admin audit log
    try {
      await supabase.from("admin_audit_logs").insert({
        action: "DELETE_TEST_FOLDER",
        entity_type: "test_folders",
        entity_id: id,
        details: { name: folder.name, timestamp: new Date().toISOString() },
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      success: true,
      message: `Test folder "${folder.name}" deleted successfully. Tests inside have been safely unlinked.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete test folder";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
