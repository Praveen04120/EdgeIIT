import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getResourceIdsForFolders } from "@/lib/mindMapFolders";

function isValidDriveUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.hostname === "drive.google.com" ||
      parsed.hostname === "docs.google.com" ||
      parsed.hostname.endsWith(".google.com")
    );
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

  const { searchParams } = new URL(request.url);
  const folderId = searchParams.get("folder_id")?.trim();
  const resourceType = searchParams.get("resource_type")?.trim();
  const examCategory = searchParams.get("exam_category")?.trim();
  const subject = searchParams.get("subject")?.trim();

  try {
    let query = supabase
      .from("study_resources")
      .select(
        `
        id,
        folder_id,
        title,
        resource_type,
        google_drive_url,
        exam_category,
        subject,
        chapter,
        description,
        display_order,
        is_active,
        created_at,
        resource_folders (
          id,
          name
        )
      `
      )
      .order("created_at", { ascending: false });

    if (folderId) {
      const memberResourceIds = await getResourceIdsForFolders(supabase, [folderId]);
      if (memberResourceIds.length > 0) {
        query = query.or(`folder_id.eq.${folderId},id.in.(${memberResourceIds.join(",")})`);
      } else {
        query = query.eq("folder_id", folderId);
      }
    }
    if (resourceType) query = query.eq("resource_type", resourceType);
    if (examCategory) query = query.eq("exam_category", examCategory);
    if (subject) query = query.eq("subject", subject);

    const { data: resources, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, resources: resources || [] });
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
    const title = String(body.title || "").trim();
    const resourceType = String(body.resourceType || "MIND_MAP").toUpperCase();
    const googleDriveUrl = String(body.googleDriveUrl || "").trim();
    const examCategory = String(body.examCategory || "JEE").toUpperCase();
    const subject = String(body.subject || "").trim();
    const chapter = String(body.chapter || "").trim();
    const folderId = body.folderId || null;
    const description = String(body.description || "").trim();

    if (!title) {
      return NextResponse.json({ success: false, error: "Resource title is required" }, { status: 400 });
    }

    if (!googleDriveUrl) {
      return NextResponse.json({ success: false, error: "Google Drive URL is required" }, { status: 400 });
    }

    if (!isValidDriveUrl(googleDriveUrl)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Google Drive URL (e.g. drive.google.com/...)" },
        { status: 400 }
      );
    }

    if (!subject || !chapter) {
      return NextResponse.json({ success: false, error: "Subject and Chapter are required" }, { status: 400 });
    }

    const { data: newResource, error } = await supabase
      .from("study_resources")
      .insert({
        folder_id: folderId,
        title,
        resource_type: resourceType,
        google_drive_url: googleDriveUrl,
        exam_category: examCategory,
        subject,
        chapter,
        description: description || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_RESOURCE",
      entity_type: "study_resources",
      entity_id: newResource.id,
      details: { title, resource_type: resourceType, subject, chapter },
    });

    return NextResponse.json({ success: true, resource: newResource });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to add resource";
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
      return NextResponse.json({ success: false, error: "Resource ID required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title) updates.title = String(body.title).trim();
    if (body.resource_type) updates.resource_type = body.resource_type;
    if (body.exam_category) updates.exam_category = String(body.exam_category).trim().toUpperCase();
    if (body.google_drive_url) {
      if (!isValidDriveUrl(body.google_drive_url)) {
        return NextResponse.json({ success: false, error: "Invalid Google Drive URL" }, { status: 400 });
      }
      updates.google_drive_url = body.google_drive_url.trim();
    }
    if (body.subject) updates.subject = String(body.subject).trim();
    if (body.chapter) updates.chapter = String(body.chapter).trim();
    if (body.folder_id !== undefined) updates.folder_id = body.folder_id || null;
    if (body.description !== undefined) updates.description = String(body.description || "").trim() || null;
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: updatedResource, error } = await supabase
      .from("study_resources")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, resource: updatedResource });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update resource";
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
      return NextResponse.json({ success: false, error: "Missing resource ID" }, { status: 400 });
    }

    const { data: resource, error: fetchErr } = await supabase
      .from("study_resources")
      .select("id, title, resource_type")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !resource) {
      return NextResponse.json({ success: false, error: "Study resource not found or already deleted." }, { status: 404 });
    }

    // 1. Remove assignments for this resource
    await supabase.from("resource_assignments").delete().eq("resource_id", id);

    // 2. Delete resource
    const { error: delErr } = await supabase.from("study_resources").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_STUDY_RESOURCE",
      entity_type: "study_resources",
      entity_id: id,
      details: { title: resource.title, resource_type: resource.resource_type, timestamp: new Date().toISOString() },
    });

    return NextResponse.json({
      success: true,
      message: `${resource.resource_type === "MIND_MAP" ? "Mind Map" : "Resource"} "${resource.title}" deleted successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete resource";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
