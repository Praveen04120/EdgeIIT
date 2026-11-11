import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getResourceFolderMemberships,
  getResourceIdsForFolders,
  addResourceToFolderMembership,
} from "@/lib/mindMapFolders";

/**
 * GET /api/admin/resources/extract?batch_id=...
 * Fetches all mind maps assigned to a specific source batch (via folder assignments or direct resource assignments).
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
  const batchId = searchParams.get("batch_id")?.trim();

  if (!batchId) {
    return NextResponse.json(
      { success: false, error: "Source batch ID is required." },
      { status: 400 }
    );
  }

  try {
    // 1. Verify batch exists
    const { data: batch, error: bErr } = await supabase
      .from("batches")
      .select("id, name, academic_year")
      .eq("id", batchId)
      .maybeSingle();

    if (bErr || !batch) {
      return NextResponse.json({ success: false, error: "Source batch not found." }, { status: 404 });
    }

    // 2. Fetch active resource assignments for this batch
    const { data: assignments, error: aErr } = await supabase
      .from("resource_assignments")
      .select("id, assignment_type, folder_id, resource_id, status")
      .eq("target_type", "BATCH")
      .eq("batch_id", batchId)
      .eq("status", "active");

    if (aErr) {
      return NextResponse.json({ success: false, error: aErr.message }, { status: 500 });
    }

    const folderIds = (assignments || [])
      .filter((a) => a.assignment_type === "FOLDER" && a.folder_id)
      .map((a) => a.folder_id as string);

    const directResourceIds = (assignments || [])
      .filter((a) => a.assignment_type === "RESOURCE" && a.resource_id)
      .map((a) => a.resource_id as string);

    // Also get membership resource IDs for any assigned folders
    const membershipResourceIds = await getResourceIdsForFolders(supabase, folderIds);

    const allAllowedResourceIds = Array.from(
      new Set([...directResourceIds, ...membershipResourceIds])
    );

    const conditions: string[] = [];
    if (folderIds.length > 0) {
      conditions.push(`folder_id.in.(${folderIds.join(",")})`);
    }
    if (allAllowedResourceIds.length > 0) {
      conditions.push(`id.in.(${allAllowedResourceIds.join(",")})`);
    }

    if (conditions.length === 0) {
      return NextResponse.json({
        success: true,
        batch,
        mindMaps: [],
      });
    }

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
      .eq("resource_type", "MIND_MAP")
      .eq("is_active", true)
      .or(conditions.join(","))
      .order("subject", { ascending: true })
      .order("chapter", { ascending: true });

    if (rErr) {
      return NextResponse.json({ success: false, error: rErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      batch,
      mindMaps: resources || [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * POST /api/admin/resources/extract
 * Copies / extracts selected mind maps from a source batch into a destination folder.
 * Preserves all original source resources, original folders, and source assignments (copy, not move).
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
    const sourceBatchId = String(body.sourceBatchId || "").trim();
    const destinationFolderId = String(body.destinationFolderId || "").trim();
    const resourceIds: string[] = Array.isArray(body.resourceIds)
      ? Array.from(new Set(body.resourceIds.map((id: unknown) => String(id).trim()).filter(Boolean)))
      : [];

    if (!sourceBatchId) {
      return NextResponse.json({ success: false, error: "Source batch is required." }, { status: 400 });
    }

    if (!destinationFolderId) {
      return NextResponse.json({ success: false, error: "Destination folder is required." }, { status: 400 });
    }

    if (resourceIds.length === 0) {
      return NextResponse.json({ success: false, error: "Please select at least one mind map to extract." }, { status: 400 });
    }

    // 1. Verify Destination Folder exists
    const { data: destFolder, error: dfErr } = await supabase
      .from("resource_folders")
      .select("id, name, exam_category, subject")
      .eq("id", destinationFolderId)
      .maybeSingle();

    if (dfErr || !destFolder) {
      return NextResponse.json({ success: false, error: "Destination folder not found." }, { status: 404 });
    }

    // 2. Verify Source Batch exists
    const { data: sourceBatch, error: sbErr } = await supabase
      .from("batches")
      .select("id, name")
      .eq("id", sourceBatchId)
      .maybeSingle();

    if (sbErr || !sourceBatch) {
      return NextResponse.json({ success: false, error: "Source batch not found." }, { status: 404 });
    }

    // 3. Find if destination folder is assigned to a batch
    const { data: destAssignments } = await supabase
      .from("resource_assignments")
      .select("batch_id, batches(id, name)")
      .eq("assignment_type", "FOLDER")
      .eq("folder_id", destinationFolderId)
      .eq("status", "active")
      .maybeSingle();

    const destinationBatchId = destAssignments?.batch_id || null;
    const destinationBatchName = (destAssignments?.batches as any)?.name || "Folder Assignment";

    // 4. Fetch the selected resources from database to ensure they are valid
    const { data: validResources, error: vrErr } = await supabase
      .from("study_resources")
      .select("id, title, subject, chapter, google_drive_url, folder_id")
      .in("id", resourceIds);

    if (vrErr || !validResources || validResources.length === 0) {
      return NextResponse.json({ success: false, error: "No valid mind maps found for the provided IDs." }, { status: 400 });
    }

    let addedCount = 0;
    let alreadyPresentCount = 0;
    let failedCount = 0;

    for (const res of validResources) {
      try {
        // Check if resource is already a member of destination folder
        const existingFolderMemberships = await getResourceFolderMemberships(supabase, res.id);
        const isAlreadyInFolder = existingFolderMemberships.includes(destinationFolderId);

        // Check if resource is already directly assigned to destination batch
        let isAlreadyAssignedToBatch = false;
        if (destinationBatchId) {
          const { data: dupAssoc } = await supabase
            .from("resource_assignments")
            .select("id")
            .eq("target_type", "BATCH")
            .eq("batch_id", destinationBatchId)
            .eq("resource_id", res.id)
            .eq("status", "active")
            .maybeSingle();

          if (dupAssoc?.id) {
            isAlreadyAssignedToBatch = true;
          }
        }

        if (isAlreadyInFolder && (isAlreadyAssignedToBatch || !destinationBatchId)) {
          alreadyPresentCount++;
          continue;
        }

        // Add resource to destination folder membership (preserves original folder)
        if (!isAlreadyInFolder) {
          await addResourceToFolderMembership(supabase, res.id, destinationFolderId);
        }

        // If destination folder has an active batch, add direct assignment for seamless student portal access
        if (destinationBatchId && !isAlreadyAssignedToBatch) {
          await supabase.from("resource_assignments").insert({
            assignment_type: "RESOURCE",
            target_type: "BATCH",
            folder_id: null,
            resource_id: res.id,
            batch_id: destinationBatchId,
            status: "active",
            notes: `Extracted from batch '${sourceBatch.name}' into folder '${destFolder.name}'`,
          });
        }

        addedCount++;
      } catch (itemErr) {
        console.error(`Failed to extract resource ${res.id}:`, itemErr);
        failedCount++;
      }
    }

    // 5. Audit Log
    try {
      await supabase.from("admin_audit_logs").insert({
        action: "EXTRACT_MIND_MAPS",
        entity_type: "resource_folders",
        entity_id: destinationFolderId,
        details: {
          source_batch_id: sourceBatchId,
          source_batch_name: sourceBatch.name,
          destination_folder_id: destinationFolderId,
          destination_folder_name: destFolder.name,
          destination_batch_id: destinationBatchId,
          destination_batch_name: destinationBatchName,
          selected_count: resourceIds.length,
          added_count: addedCount,
          already_present_count: alreadyPresentCount,
          failed_count: failedCount,
          extracted_at: new Date().toISOString(),
        },
      });
    } catch {
      // Non-fatal
    }

    return NextResponse.json({
      success: true,
      sourceBatchName: sourceBatch.name,
      destinationFolderName: destFolder.name,
      destinationBatchName,
      selectedCount: resourceIds.length,
      addedCount,
      alreadyPresentCount,
      failedCount,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
