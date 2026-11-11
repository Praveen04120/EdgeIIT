import { SupabaseClient } from "@supabase/supabase-js";

/**
 * Standard five-subject list configured for Admin Mind Maps module.
 */
export const MIND_MAP_SUBJECTS = [
  "Physics",
  "Chemistry",
  "Maths",
  "Botany",
  "Zoology",
] as const;

export type MindMapSubject = (typeof MIND_MAP_SUBJECTS)[number];

/**
 * Checks whether a subject string matches one of the 5 standard Admin Mind Maps subjects.
 */
export function isStandardMindMapSubject(subject?: string | null): boolean {
  const normalized = (subject || "").trim();
  return MIND_MAP_SUBJECTS.includes(normalized as MindMapSubject);
}

/**
 * Resolves default subject when adding a new mind map from a given folder context.
 * Uses only the folder's saved `subject` metadata (never infers from folder name).
 * Falls back to "Physics" when outside a folder or when folder subject is unset/unrecognized.
 */
export function getDefaultSubjectForFolder(folder?: { subject?: string | null } | null): MindMapSubject {
  const saved = (folder?.subject || "").trim();
  if (MIND_MAP_SUBJECTS.includes(saved as MindMapSubject)) {
    return saved as MindMapSubject;
  }
  return "Physics";
}

/**
 * Matches a stored subject value against an active Admin filter selection.
 * Preserves legacy "Mathematics" records discoverable under "Maths" without modifying DB rows.
 */
export function matchesSubjectFilter(
  resourceSubject: string | null | undefined,
  selectedFilter: string
): boolean {
  if (!selectedFilter || selectedFilter === "all") return true;
  const normRes = (resourceSubject || "").trim().toLowerCase();
  const normFilter = selectedFilter.trim().toLowerCase();
  if (normRes === normFilter) return true;
  if (normFilter === "maths" && normRes === "mathematics") return true;
  return false;
}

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
  let persisted = false;
  let lastError: string | undefined;

  // 3. Try inserting into resource_folder_memberships table
  try {
    const { error: memErr } = await supabase.from("resource_folder_memberships").insert({
      resource_id: resourceId,
      folder_id: destinationFolderId,
    });
    if (!memErr) {
      persisted = true;
    }
  } catch {
    // Table not yet available
  }

  // 4. Always record in admin_audit_logs for persistent audit trail and fallback
  try {
    const { error: auditErr } = await supabase.from("admin_audit_logs").insert({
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
    if (!auditErr) {
      persisted = true;
    } else {
      lastError = auditErr.message;
    }
  } catch (err: unknown) {
    lastError = err instanceof Error ? err.message : "Failed to write audit membership";
  }

  if (!persisted) {
    return {
      success: false,
      error: lastError || "Failed to persist folder membership to database.",
    };
  }

  return { success: true };
}

/**
 * Bulk-adds multiple resources to a destination folder membership in batched DB calls.
 * Preserves each resource's original `study_resources.folder_id` and existing folder memberships,
 * skips resources already present in destinationFolderId, and confirms persistence.
 */
export async function addResourcesToFolderMembership(
  supabase: SupabaseClient,
  resources: Array<{ id: string; title: string; folder_id?: string | null }>,
  destinationFolderId: string
): Promise<{
  addedCount: number;
  alreadyPresentCount: number;
  failedCount: number;
  addedIds: string[];
  error?: string;
}> {
  if (!resources || resources.length === 0) {
    return { addedCount: 0, alreadyPresentCount: 0, failedCount: 0, addedIds: [] };
  }

  const existingMembershipMap = await getAllResourceFolderMemberships(supabase);
  const nowIso = new Date().toISOString();

  const tableRowsToInsert: Array<{ resource_id: string; folder_id: string }> = [];
  const auditRowsToInsert: Array<{
    action: string;
    entity_type: string;
    entity_id: string;
    details: Record<string, unknown>;
  }> = [];
  const pendingResourceIds: string[] = [];
  let alreadyPresentCount = 0;

  for (const res of resources) {
    const folderSet = new Set<string>(existingMembershipMap.get(res.id) || []);
    if (res.folder_id) {
      folderSet.add(res.folder_id);
    }

    if (folderSet.has(destinationFolderId)) {
      alreadyPresentCount++;
      continue;
    }

    folderSet.add(destinationFolderId);
    const updatedFolders = Array.from(folderSet);

    tableRowsToInsert.push({
      resource_id: res.id,
      folder_id: destinationFolderId,
    });

    auditRowsToInsert.push({
      action: "ADD_RESOURCE_FOLDER_MEMBERSHIP",
      entity_type: "resource_folder_memberships",
      entity_id: res.id,
      details: {
        resource_id: res.id,
        resource_title: res.title,
        folder_ids: updatedFolders,
        added_folder_id: destinationFolderId,
        updated_at: nowIso,
      },
    });

    pendingResourceIds.push(res.id);
  }

  if (pendingResourceIds.length === 0) {
    return {
      addedCount: 0,
      alreadyPresentCount,
      failedCount: 0,
      addedIds: [],
    };
  }

  let persisted = false;
  let lastError: string | undefined;

  try {
    const { error: memErr } = await supabase
      .from("resource_folder_memberships")
      .insert(tableRowsToInsert);
    if (!memErr) {
      persisted = true;
    }
  } catch {
    // Table not created in DB yet; fallback audit log persistence handles it
  }

  try {
    const { error: auditErr } = await supabase
      .from("admin_audit_logs")
      .insert(auditRowsToInsert);
    if (!auditErr) {
      persisted = true;
    } else {
      lastError = auditErr.message;
    }
  } catch (err: unknown) {
    lastError = err instanceof Error ? err.message : "Failed to persist batch memberships";
  }

  if (!persisted) {
    return {
      addedCount: 0,
      alreadyPresentCount,
      failedCount: pendingResourceIds.length,
      addedIds: [],
      error: lastError || "Failed to persist folder memberships in database.",
    };
  }

  return {
    addedCount: pendingResourceIds.length,
    alreadyPresentCount,
    failedCount: 0,
    addedIds: pendingResourceIds,
  };
}
