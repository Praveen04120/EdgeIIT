import { SupabaseClient } from "@supabase/supabase-js";

/**
 * EdgeIIT Mind Map Folder Membership Engine
 * Supports many-to-many folder assignments for study resources (mind maps).
 * Dual-storage architecture: reads/writes to `resource_folder_memberships` table if present
 * and synchronizes with `admin_audit_logs` + `study_resources.folder_id` for backward compatibility.
 */

export interface MindMapFolderItem {
  id: string;
  name: string;
  exam_category: string;
  subject?: string;
}

/**
 * Retrieves all folder IDs for a specific study resource.
 */
export async function getResourceFolderMemberships(
  supabase: SupabaseClient,
  resourceId: string
): Promise<string[]> {
  const folderSet = new Set<string>();

  // 1. Primary study_resources record folder_id
  const { data: resData } = await supabase
    .from("study_resources")
    .select("folder_id")
    .eq("id", resourceId)
    .maybeSingle();

  if (resData?.folder_id) {
    folderSet.add(resData.folder_id);
  }

  // 2. Try querying resource_folder_memberships table
  try {
    const { data: memData, error: memErr } = await supabase
      .from("resource_folder_memberships")
      .select("folder_id")
      .eq("resource_id", resourceId);

    if (!memErr && memData) {
      memData.forEach((row: { folder_id: string }) => {
        if (row.folder_id) folderSet.add(row.folder_id);
      });
      return Array.from(folderSet);
    }
  } catch {
    // Table not created yet, proceed to audit log fallback
  }

  // 3. Resilient fallback: admin_audit_logs
  try {
    const { data: auditLogs } = await supabase
      .from("admin_audit_logs")
      .select("details, created_at")
      .eq("entity_type", "resource_folder_memberships")
      .eq("entity_id", resourceId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (auditLogs && auditLogs.length > 0 && Array.isArray(auditLogs[0].details?.folder_ids)) {
      auditLogs[0].details.folder_ids.forEach((fId: string) => folderSet.add(fId));
    }
  } catch {
    // Ignore fallback read error
  }

  return Array.from(folderSet);
}

/**
 * Retrieves a map of resourceId -> folderIds[] for all resources.
 */
export async function getAllResourceFolderMemberships(
  supabase: SupabaseClient
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();

  // 1. Try querying resource_folder_memberships table
  try {
    const { data: allMemberships, error } = await supabase
      .from("resource_folder_memberships")
      .select("resource_id, folder_id");

    if (!error && allMemberships) {
      allMemberships.forEach((m: { resource_id: string; folder_id: string }) => {
        const existing = map.get(m.resource_id) || [];
        if (!existing.includes(m.folder_id)) {
          existing.push(m.folder_id);
          map.set(m.resource_id, existing);
        }
      });
      return map;
    }
  } catch {
    // Proceed to audit fallback
  }

  // 2. Fallback: query audit logs for latest configured memberships
  try {
    const { data: auditLogs } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details, created_at")
      .eq("entity_type", "resource_folder_memberships")
      .order("created_at", { ascending: true });

    if (auditLogs) {
      auditLogs.forEach((log) => {
        if (log.entity_id && Array.isArray(log.details?.folder_ids)) {
          map.set(log.entity_id, log.details.folder_ids);
        }
      });
    }
  } catch {
    // Ignore fallback error
  }

  return map;
}

/**
 * Retrieves all resource IDs that belong to any of the specified folders.
 */
export async function getResourceIdsForFolders(
  supabase: SupabaseClient,
  folderIds: string[]
): Promise<string[]> {
  if (!folderIds || folderIds.length === 0) return [];

  const resourceIdSet = new Set<string>();

  // 1. Primary study_resources table folder_id match
  const { data: primaryResources } = await supabase
    .from("study_resources")
    .select("id")
    .in("folder_id", folderIds);

  (primaryResources || []).forEach((r: { id: string }) => resourceIdSet.add(r.id));

  // 2. resource_folder_memberships table
  try {
    const { data: mems, error } = await supabase
      .from("resource_folder_memberships")
      .select("resource_id")
      .in("folder_id", folderIds);

    if (!error && mems) {
      mems.forEach((m: { resource_id: string }) => resourceIdSet.add(m.resource_id));
      return Array.from(resourceIdSet);
    }
  } catch {
    // Table not created yet
  }

  // 3. Fallback: audit logs
  try {
    const allMemberships = await getAllResourceFolderMemberships(supabase);
    const targetSet = new Set(folderIds);
    allMemberships.forEach((fIds, rId) => {
      if (fIds.some((f) => targetSet.has(f))) {
        resourceIdSet.add(rId);
      }
    });
  } catch {
    // Ignore fallback error
  }

  return Array.from(resourceIdSet);
}

/**
 * Adds a resource to a destination folder membership without modifying its original folder.
 */
export async function addResourceToFolderMembership(
  supabase: SupabaseClient,
  resourceId: string,
  destinationFolderId: string
): Promise<{ success: boolean; error?: string }> {
  // 1. Verify resource exists
  const { data: resource, error: rErr } = await supabase
    .from("study_resources")
    .select("id, title, folder_id")
    .eq("id", resourceId)
    .maybeSingle();

  if (rErr || !resource) {
    return { success: false, error: "Resource not found." };
  }

  // 2. Fetch existing folder IDs
  const existingFolders = await getResourceFolderMemberships(supabase, resourceId);
  if (existingFolders.includes(destinationFolderId)) {
    return { success: true }; // Already a member, idempotent
  }

  const updatedFolders = [...existingFolders, destinationFolderId];

  // 3. Try inserting into resource_folder_memberships table
  try {
    await supabase.from("resource_folder_memberships").insert({
      resource_id: resourceId,
      folder_id: destinationFolderId,
    });
  } catch {
    // Table not yet available
  }

  // 4. Always record in admin_audit_logs for persistent audit trail and fallback
  try {
    await supabase.from("admin_audit_logs").insert({
      action: "ADD_RESOURCE_FOLDER_MEMBERSHIP",
      entity_type: "resource_folder_memberships",
      entity_id: resourceId,
      details: {
        resource_id: resourceId,
        resource_title: resource.title,
        folder_ids: updatedFolders,
        added_folder_id: destinationFolderId,
        updated_at: new Date().toISOString(),
      },
    });
  } catch {
    // Non-fatal
  }

  return { success: true };
}
