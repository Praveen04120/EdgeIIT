import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getResourceIdsForFolders,
  addResourcesToFolderMembership,
} from "@/lib/mindMapFolders";

/**
 * GET /api/admin/resources/extract?folder_id=...&destination_folder_id=...
 * Fetches every active mind map belonging to a source folder regardless of subject.
 */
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
  const destinationFolderId = searchParams.get("destination_folder_id")?.trim();

  if (!folderId) {
    return NextResponse.json(
      { success: false, error: "Source folder ID is required." },
      { status: 400 }
    );
  }

  if (destinationFolderId && destinationFolderId === folderId) {
    return NextResponse.json(
      { success: false, error: "Source and destination folders cannot be the same." },
      { status: 400 }
    );
  }

  try {
    // 1. Verify source folder exists
    const { data: sourceFolder, error: fErr } = await supabase
      .from("resource_folders")
      .select("id, name, exam_category, subject, is_active")
      .eq("id", folderId)
      .maybeSingle();

    if (fErr || !sourceFolder) {
      return NextResponse.json({ success: false, error: "Source folder not found." }, { status: 404 });
    }

    // 2. Fetch all resource IDs belonging to this folder (direct folder_id + extracted memberships)
    const sourceResourceIds = await getResourceIdsForFolders(supabase, [folderId]);

    if (sourceResourceIds.length === 0) {
      return NextResponse.json({
        success: true,
        sourceFolder,
        mindMaps: [],
      });
    }

    // 3. Fetch every active MIND_MAP in the source folder across all subjects (no subject restriction)
    const { data: resources, error: rErr } = await supabase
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
        is_active,
        created_at,
        resource_folders (
          id,
          name
        )
      `
      )
      .in("id", sourceResourceIds)
      .eq("resource_type", "MIND_MAP")
      .eq("is_active", true)
      .order("subject", { ascending: true })
      .order("chapter", { ascending: true })
      .order("title", { ascending: true });

    if (rErr) {
      return NextResponse.json({ success: false, error: rErr.message }, { status: 500 });
    }

    // Optionally annotate items already present in destination folder
    let destResourceSet = new Set<string>();
    if (destinationFolderId) {
      const destIds = await getResourceIdsForFolders(supabase, [destinationFolderId]);
      destResourceSet = new Set(destIds);
    }

    const enrichedMindMaps = (resources || []).map((r) => {
      const rf = r.resource_folders as { id?: string; name?: string } | null;
      return {
        ...r,
        folder_name: rf?.name || sourceFolder.name,
        already_in_destination: destinationFolderId ? destResourceSet.has(r.id) : false,
      };
    });

    return NextResponse.json({
      success: true,
      sourceFolder,
      mindMaps: enrichedMindMaps,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * POST /api/admin/resources/extract
 * Safely copies/links selected mind maps from a source folder into a destination folder.
 * Preserves original resource IDs, Google Drive URLs, subjects, original folders, and assignments.
 */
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
    const sourceFolderId = String(body.sourceFolderId || "").trim();
    const destinationFolderId = String(body.destinationFolderId || "").trim();
    const resourceIds: string[] = Array.isArray(body.resourceIds)
      ? Array.from(new Set(body.resourceIds.map((id: unknown) => String(id).trim()).filter(Boolean)))
      : [];

    if (!sourceFolderId) {
      return NextResponse.json({ success: false, error: "Source folder is required." }, { status: 400 });
    }

    if (!destinationFolderId) {
      return NextResponse.json({ success: false, error: "Destination folder is required." }, { status: 400 });
    }

    if (sourceFolderId === destinationFolderId) {
      return NextResponse.json(
        { success: false, error: "Source and destination folders cannot be the same." },
        { status: 400 }
      );
    }

    if (resourceIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select at least one mind map to extract." },
        { status: 400 }
      );
    }

    // 1. Verify both folders exist
    const [srcRes, dstRes] = await Promise.all([
      supabase
        .from("resource_folders")
        .select("id, name, exam_category, subject")
        .eq("id", sourceFolderId)
        .maybeSingle(),
      supabase
        .from("resource_folders")
        .select("id, name, exam_category, subject")
        .eq("id", destinationFolderId)
        .maybeSingle(),
    ]);

    if (srcRes.error || !srcRes.data) {
      return NextResponse.json({ success: false, error: "Source folder not found." }, { status: 404 });
    }

    if (dstRes.error || !dstRes.data) {
      return NextResponse.json({ success: false, error: "Destination folder not found." }, { status: 404 });
    }

    const sourceFolder = srcRes.data;
    const destFolder = dstRes.data;

    // 2. Verify selected resources are active mind maps belonging to sourceFolderId
    const [sourceMemberIds, queriedResourcesRes] = await Promise.all([
      getResourceIdsForFolders(supabase, [sourceFolderId]),
      supabase
        .from("study_resources")
        .select("id, title, subject, chapter, google_drive_url, folder_id, resource_type, is_active")
        .in("id", resourceIds)
        .eq("resource_type", "MIND_MAP")
        .eq("is_active", true),
    ]);

    if (queriedResourcesRes.error) {
      return NextResponse.json({ success: false, error: queriedResourcesRes.error.message }, { status: 500 });
    }

    const sourceMemberSet = new Set(sourceMemberIds);
    const validResources = (queriedResourcesRes.data || []).filter(
      (res) => res.folder_id === sourceFolderId || sourceMemberSet.has(res.id)
    );

    if (validResources.length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid active mind maps found in the selected source folder." },
        { status: 400 }
      );
    }

    const invalidOrMissingCount = resourceIds.length - validResources.length;

    // 3. Add non-destructive destination folder membership (idempotent + batched)
    const batchResult = await addResourcesToFolderMembership(
      supabase,
      validResources,
      destinationFolderId
    );

    if (batchResult.addedCount === 0 && batchResult.failedCount > 0) {
      return NextResponse.json(
        { success: false, error: batchResult.error || "Failed to extract selected mind maps." },
        { status: 500 }
      );
    }

    const totalFailed = batchResult.failedCount + invalidOrMissingCount;

    // 4. Audit log
    try {
      await supabase.from("admin_audit_logs").insert({
        action: "EXTRACT_MIND_MAPS",
        entity_type: "resource_folders",
        entity_id: destinationFolderId,
        details: {
          source_folder_id: sourceFolderId,
          source_folder_name: sourceFolder.name,
          destination_folder_id: destinationFolderId,
          destination_folder_name: destFolder.name,
          selected_count: resourceIds.length,
          added_count: batchResult.addedCount,
          already_present_count: batchResult.alreadyPresentCount,
          failed_count: totalFailed,
          extracted_at: new Date().toISOString(),
        },
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      success: true,
      sourceFolderName: sourceFolder.name,
      destinationFolderName: destFolder.name,
      selectedCount: resourceIds.length,
      addedCount: batchResult.addedCount,
      alreadyPresentCount: batchResult.alreadyPresentCount,
      failedCount: totalFailed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
