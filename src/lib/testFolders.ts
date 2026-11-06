import { SupabaseClient } from "@supabase/supabase-js";

/**
 * EdgeIIT Test Folder Membership Engine
 * Supports many-to-many folder assignments for tests.
 * Dual-storage architecture: reads/writes to `test_folder_memberships` table
 * and synchronizes with `admin_audit_logs` + `tests.folder_id` for backward compatibility.
 */

export interface TestFolderItem {
  id: string;
  name: string;
  exam_category: string;
}

/**
 * Retrieves all folder IDs for a specific test.
 */
export async function getTestFolderMemberships(
  supabase: SupabaseClient,
  testId: string
): Promise<string[]> {
  const folderSet = new Set<string>();

  // 1. Check primary test record folder_id
  const { data: testData } = await supabase
    .from("tests")
    .select("folder_id")
    .eq("id", testId)
    .maybeSingle();

  if (testData?.folder_id) {
    folderSet.add(testData.folder_id);
  }

  // 2. Try querying test_folder_memberships table
  try {
    const { data: memData, error: memErr } = await supabase
      .from("test_folder_memberships")
      .select("folder_id")
      .eq("test_id", testId);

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
      .eq("entity_type", "test_folder_memberships")
      .eq("entity_id", testId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (auditLogs && auditLogs.length > 0 && Array.isArray(auditLogs[0].details?.folder_ids)) {
      return auditLogs[0].details.folder_ids;
    }
  } catch {
    // Ignore fallback read error
  }

  return Array.from(folderSet);
}

/**
 * Retrieves a map of testId -> folderIds[] for all tests.
 */
export async function getAllTestFolderMemberships(
  supabase: SupabaseClient
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();

  // 1. Try querying test_folder_memberships table
  try {
    const { data: allMemberships, error } = await supabase
      .from("test_folder_memberships")
      .select("test_id, folder_id");

    if (!error && allMemberships) {
      allMemberships.forEach((m: { test_id: string; folder_id: string }) => {
        const existing = map.get(m.test_id) || [];
        if (!existing.includes(m.folder_id)) {
          existing.push(m.folder_id);
          map.set(m.test_id, existing);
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
      .eq("entity_type", "test_folder_memberships")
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
 * Retrieves all test IDs that belong to any of the specified folders.
 */
export async function getTestIdsForFolders(
  supabase: SupabaseClient,
  folderIds: string[]
): Promise<string[]> {
  if (!folderIds || folderIds.length === 0) return [];

  const testIdSet = new Set<string>();

  // 1. Primary tests table folder_id match
  const { data: primaryTests } = await supabase
    .from("tests")
    .select("id")
    .in("folder_id", folderIds);

  (primaryTests || []).forEach((t: { id: string }) => testIdSet.add(t.id));

  // 2. test_folder_memberships table
  try {
    const { data: mems, error } = await supabase
      .from("test_folder_memberships")
      .select("test_id")
      .in("folder_id", folderIds);

    if (!error && mems) {
      mems.forEach((m: { test_id: string }) => testIdSet.add(m.test_id));
      return Array.from(testIdSet);
    }
  } catch {
    // Table not created yet
  }

  // 3. Fallback: audit logs
  try {
    const allMemberships = await getAllTestFolderMemberships(supabase);
    const targetSet = new Set(folderIds);
    allMemberships.forEach((fIds, tId) => {
      if (fIds.some((f) => targetSet.has(f))) {
        testIdSet.add(tId);
      }
    });
  } catch {
    // Ignore fallback error
  }

  return Array.from(testIdSet);
}

/**
 * Updates folder memberships for a test.
 * Preserves all existing questions, solutions, images, attempts, and metadata.
 */
export async function updateTestFolderMemberships(
  supabase: SupabaseClient,
  testId: string,
  newFolderIds: string[]
): Promise<{ success: boolean; folderIds: string[]; error?: string }> {
  const cleanFolderIds = Array.from(
    new Set((newFolderIds || []).map((id) => String(id).trim()).filter(Boolean))
  );

  // 1. Verify test exists
  const { data: test, error: tErr } = await supabase
    .from("tests")
    .select("id, title")
    .eq("id", testId)
    .maybeSingle();

  if (tErr || !test) {
    return { success: false, folderIds: [], error: "Test not found." };
  }

  // 2. Update primary folder_id on tests table for legacy compatibility
  const primaryFolderId = cleanFolderIds.length > 0 ? cleanFolderIds[0] : null;
  await supabase
    .from("tests")
    .update({
      folder_id: primaryFolderId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", testId);

  // 3. Sync to test_folder_memberships table if it exists
  let tableSynced = false;
  try {
    // Delete existing memberships
    const { error: delErr } = await supabase
      .from("test_folder_memberships")
      .delete()
      .eq("test_id", testId);

    if (!delErr) {
      if (cleanFolderIds.length > 0) {
        const rowsToInsert = cleanFolderIds.map((fId) => ({
          test_id: testId,
          folder_id: fId,
        }));
        await supabase.from("test_folder_memberships").insert(rowsToInsert);
      }
      tableSynced = true;
    }
  } catch {
    // Table not yet available
  }

  // 4. Always record in admin_audit_logs for persistent audit trail and fallback
  try {
    await supabase.from("admin_audit_logs").insert({
      action: "UPDATE_TEST_FOLDERS",
      entity_type: "test_folder_memberships",
      entity_id: testId,
      details: {
        test_id: testId,
        test_title: test.title,
        folder_ids: cleanFolderIds,
        primary_folder_id: primaryFolderId,
        table_synced: tableSynced,
        updated_at: new Date().toISOString(),
      },
    });
  } catch {
    // Non-fatal
  }

  return { success: true, folderIds: cleanFolderIds };
}
