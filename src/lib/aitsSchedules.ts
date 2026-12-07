import { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "./supabaseServer";
import { batchKeyToSlug, normalizeBatchKey } from "./batchPosters";

export interface BatchAitsScheduleRecord {
  batchId: string;
  batchName: string;
  courseCode: string;
  fileUrl: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  updatedAt: string;
}

const AUDIT_ENTITY_TYPE = "aits_batch_schedules";
const STORAGE_BUCKET = "batch-posters";

let scheduleCache: {
  data: Record<string, BatchAitsScheduleRecord>;
  timestamp: number;
} | null = null;
const CACHE_TTL_MS = 60 * 1000;

export function invalidateAitsSchedulesCache(): void {
  scheduleCache = null;
}

/**
 * Ensures Supabase `batch-posters` storage bucket accepts PDF as well as PNG/JPEG/WEBP files.
 */
export async function ensureAitsScheduleBucketSupport(
  supabase: SupabaseClient
): Promise<void> {
  try {
    await supabase.storage.updateBucket(STORAGE_BUCKET, {
      public: true,
      allowedMimeTypes: [
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp",
        "application/pdf",
      ],
      fileSizeLimit: 20 * 1024 * 1024,
    });
  } catch (err) {
    console.warn("[AITS Schedules] Notice updating storage bucket MIME list:", (err as Error)?.message);
  }
}

export async function getAllAitsSchedules(
  supabaseClient?: SupabaseClient,
  forceRefresh: boolean = false
): Promise<Record<string, BatchAitsScheduleRecord>> {
  if (!forceRefresh && scheduleCache && Date.now() - scheduleCache.timestamp < CACHE_TTL_MS) {
    return scheduleCache.data;
  }

  const supabase = supabaseClient || getSupabaseServerClient();
  const resultMap: Record<string, BatchAitsScheduleRecord> = {};
  if (!supabase) return resultMap;

  const setKeys = (record: BatchAitsScheduleRecord) => {
    if (!record.batchId || !record.fileUrl) return;
    resultMap[record.batchId] = record;
    if (record.courseCode) {
      resultMap[normalizeBatchKey(record.courseCode)] = record;
      resultMap[batchKeyToSlug(record.courseCode)] = record;
    }
    if (record.batchName) {
      const n = normalizeBatchKey(record.batchName);
      resultMap[n] = record;
      resultMap[batchKeyToSlug(n)] = record;
    }
  };

  try {
    // 1. Check dedicated table first if present
    const { data: tableRows, error: tErr } = await supabase
      .from("aits_batch_schedules")
      .select("*")
      .order("updated_at", { ascending: true });

    if (!tErr && tableRows) {
      for (const row of tableRows) {
        setKeys({
          batchId: row.batch_id,
          batchName: row.batch_name,
          courseCode: normalizeBatchKey(row.batch_name || ""),
          fileUrl: row.file_url,
          storagePath: row.storage_path,
          fileName: row.file_name,
          mimeType: row.mime_type,
          fileSizeBytes: Number(row.file_size_bytes) || 0,
          updatedAt: row.updated_at,
        });
      }
      scheduleCache = { data: resultMap, timestamp: Date.now() };
      return resultMap;
    }

    // 2. Fallback/dual-storage via admin_audit_logs
    const { data: logs, error: logErr } = await supabase
      .from("admin_audit_logs")
      .select("action, entity_id, details, created_at")
      .eq("entity_type", AUDIT_ENTITY_TYPE)
      .order("created_at", { ascending: true });

    if (!logErr && logs) {
      const byBatchId = new Map<string, BatchAitsScheduleRecord | null>();
      for (const row of logs) {
        const d = (row.details || {}) as Record<string, any>;
        const bId = row.entity_id || d.batch_id;
        if (!bId) continue;
        if (row.action === "REMOVE_AITS_SCHEDULE") {
          byBatchId.set(bId, null);
        } else if (d.file_url) {
          byBatchId.set(bId, {
            batchId: bId,
            batchName: d.batch_name || "",
            courseCode: d.course_code || normalizeBatchKey(d.batch_name || ""),
            fileUrl: d.file_url,
            storagePath: d.storage_path || "",
            fileName: d.file_name || "AITS-Schedule.pdf",
            mimeType: d.mime_type || "application/pdf",
            fileSizeBytes: Number(d.file_size_bytes) || 0,
            updatedAt: d.updated_at || row.created_at,
          });
        }
      }

      for (const [, rec] of byBatchId.entries()) {
        if (rec) setKeys(rec);
      }
    }

    scheduleCache = { data: resultMap, timestamp: Date.now() };
  } catch (err) {
    console.warn("[AITS Schedules] Error loading schedules:", (err as Error)?.message);
  }

  return resultMap;
}

export async function saveBatchAitsScheduleRecord(
  params: BatchAitsScheduleRecord,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; schedule?: BatchAitsScheduleRecord; error?: string }> {
  invalidateAitsSchedulesCache();
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  try {
    const { error: upsertErr } = await supabase.from("aits_batch_schedules").upsert(
      {
        batch_id: params.batchId,
        batch_name: params.batchName,
        file_url: params.fileUrl,
        storage_path: params.storagePath,
        file_name: params.fileName,
        mime_type: params.mimeType,
        file_size_bytes: params.fileSizeBytes,
        updated_at: params.updatedAt,
      },
      { onConflict: "batch_id" }
    );
    if (!upsertErr) {
      return { success: true, schedule: params };
    }
  } catch {
    // Fallback to admin_audit_logs
  }

  const { error: logErr } = await supabase.from("admin_audit_logs").insert({
    action: "UPSERT_AITS_SCHEDULE",
    entity_type: AUDIT_ENTITY_TYPE,
    entity_id: params.batchId,
    details: {
      batch_id: params.batchId,
      batch_name: params.batchName,
      course_code: params.courseCode,
      file_url: params.fileUrl,
      storage_path: params.storagePath,
      file_name: params.fileName,
      mime_type: params.mimeType,
      file_size_bytes: params.fileSizeBytes,
      updated_at: params.updatedAt,
    },
  });

  if (logErr) {
    return { success: false, error: `Failed persisting AITS schedule: ${logErr.message}` };
  }
  return { success: true, schedule: params };
}

export async function removeBatchAitsScheduleRecord(
  batchId: string,
  batchName: string,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  invalidateAitsSchedulesCache();
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const currentMap = await getAllAitsSchedules(supabase, true);
  const existing = currentMap[batchId];

  if (existing?.storagePath) {
    await supabase.storage.from(STORAGE_BUCKET).remove([existing.storagePath]);
  }

  try {
    const { error: delErr } = await supabase
      .from("aits_batch_schedules")
      .delete()
      .eq("batch_id", batchId);
    if (!delErr) {
      return { success: true };
    }
  } catch {
    // Fallback to audit log marker
  }

  const { error: logErr } = await supabase.from("admin_audit_logs").insert({
    action: "REMOVE_AITS_SCHEDULE",
    entity_type: AUDIT_ENTITY_TYPE,
    entity_id: batchId,
    details: {
      batch_id: batchId,
      batch_name: batchName,
      removed_at: new Date().toISOString(),
    },
  });

  if (logErr) {
    return { success: false, error: `Failed removing AITS schedule: ${logErr.message}` };
  }
  return { success: true };
}
