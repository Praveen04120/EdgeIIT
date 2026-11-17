import { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "./supabaseServer";

export interface BatchPosterData {
  batchId: string;
  batchName: string;
  courseCode: string;
  posterUrl: string;
  storagePath?: string;
  fit: "cover" | "contain";
  position: string;
  updatedAt: string;
}

/**
 * Normalizes batch or course identifier to standard uppercase code (e.g., "JEE_11", "NEET_DROPPER")
 */
export function normalizeBatchKey(identifier: string): string {
  const clean = (identifier || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (clean.includes("JEE") && clean.includes("11")) return "JEE_11";
  if (clean.includes("JEE") && clean.includes("12")) return "JEE_12";
  if (clean.includes("JEE") && clean.includes("DROPPER")) return "JEE_DROPPER";
  if (clean.includes("NEET") && clean.includes("11")) return "NEET_11";
  if (clean.includes("NEET") && clean.includes("12")) return "NEET_12";
  if (clean.includes("NEET") && clean.includes("DROPPER")) return "NEET_DROPPER";
  return clean;
}

/**
 * Normalizes batch key to URL slug (e.g., "jee-11", "neet-dropper")
 */
export function batchKeyToSlug(key: string): string {
  const normalized = normalizeBatchKey(key);
  return normalized.toLowerCase().replace(/_/g, "-");
}

// In-memory cache to prevent repeated sequential database queries on every render
let inMemoryCache: {
  data: Record<string, BatchPosterData>;
  timestamp: number;
} | null = null;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds TTL

/**
 * Invalidates the in-memory poster cache so changes immediately take effect
 */
export function invalidateBatchPostersCache(): void {
  inMemoryCache = null;
}

/**
 * Retrieves all custom batch posters from Supabase.
 * Dual-storage implementation with in-memory caching:
 * 1. Returns cached poster lookup if within TTL.
 * 2. Checks admin_audit_logs for latest UPDATE_BATCH_POSTER overrides.
 * 3. Checks batches table columns (if configured).
 * Returns a lookup dictionary accessible by batchId, courseKey, or slug.
 */
export async function getAllBatchPosters(
  supabaseClient?: SupabaseClient,
  forceRefresh: boolean = false
): Promise<Record<string, BatchPosterData>> {
  if (!forceRefresh && inMemoryCache && Date.now() - inMemoryCache.timestamp < CACHE_TTL_MS) {
    return inMemoryCache.data;
  }

  const supabase = supabaseClient || getSupabaseServerClient();
  const posterMap: Record<string, BatchPosterData> = {};

  if (!supabase) return posterMap;

  try {
    // 1. Try querying batches table directly
    const { data: batchesData, error: batchError } = await supabase
      .from("batches")
      .select(
        `
        id,
        name,
        poster_url,
        poster_storage_path,
        poster_fit,
        poster_position,
        poster_updated_at,
        courses (
          code
        )
      `
      );

    if (!batchError && batchesData) {
      for (const b of batchesData as any[]) {
        if (b.poster_url && typeof b.poster_url === "string" && b.poster_url.trim() !== "") {
          const courseCode = normalizeBatchKey(b.courses?.code || b.name || "");
          const slug = batchKeyToSlug(courseCode || b.name || "");
          const posterRecord: BatchPosterData = {
            batchId: b.id,
            batchName: b.name || courseCode,
            courseCode: courseCode,
            posterUrl: b.poster_url.trim(),
            storagePath: b.poster_storage_path || undefined,
            fit: b.poster_fit === "contain" ? "contain" : "cover",
            position: b.poster_position || "center",
            updatedAt: b.poster_updated_at || new Date().toISOString(),
          };

          // Index by batchId, courseCode, and slug
          posterMap[b.id] = posterRecord;
          if (courseCode) posterMap[courseCode] = posterRecord;
          if (slug) posterMap[slug] = posterRecord;
          if (b.name) posterMap[b.name.trim()] = posterRecord;
        }
      }
    }
  } catch (err) {
    // Schema column might not exist yet; gracefully proceed to audit log check
    console.warn("[BatchPosters] Direct batches query notice:", (err as Error)?.message);
  }

  try {
    // 2. Query admin_audit_logs for latest batch poster operations
    const { data: auditLogs, error: auditError } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, action, details, created_at")
      .in("action", ["UPDATE_BATCH_POSTER", "REMOVE_BATCH_POSTER"])
      .order("created_at", { ascending: false });

    if (!auditError && auditLogs && auditLogs.length > 0) {
      const processedBatches = new Set<string>();

      for (const log of auditLogs) {
        const batchId = log.entity_id;
        const details = (log.details as Record<string, any>) || {};
        const courseCode = normalizeBatchKey(details.course_code || details.batch_name || "");
        const slug = batchKeyToSlug(courseCode || details.batch_name || "");

        const trackerKey = batchId || courseCode;
        if (!trackerKey || processedBatches.has(trackerKey)) {
          continue;
        }
        processedBatches.add(trackerKey);

        if (log.action === "REMOVE_BATCH_POSTER") {
          // Explicitly removed by admin: remove any previous mapping
          if (batchId && posterMap[batchId]) delete posterMap[batchId];
          if (courseCode && posterMap[courseCode]) delete posterMap[courseCode];
          if (slug && posterMap[slug]) delete posterMap[slug];
          if (details.batch_name && posterMap[details.batch_name]) delete posterMap[details.batch_name];
        } else if (log.action === "UPDATE_BATCH_POSTER" && details.poster_url) {
          const posterRecord: BatchPosterData = {
            batchId: batchId || details.batch_id || "",
            batchName: details.batch_name || courseCode,
            courseCode: courseCode,
            posterUrl: String(details.poster_url).trim(),
            storagePath: details.storage_path || undefined,
            fit: details.fit === "contain" ? "contain" : "cover",
            position: details.position || "center",
            updatedAt: details.updated_at || log.created_at || new Date().toISOString(),
          };

          if (batchId) posterMap[batchId] = posterRecord;
          if (courseCode) posterMap[courseCode] = posterRecord;
          if (slug) posterMap[slug] = posterRecord;
          if (details.batch_name) posterMap[details.batch_name.trim()] = posterRecord;
        }
      }
    }
  } catch (auditErr) {
    console.warn("[BatchPosters] Audit logs query notice:", (auditErr as Error)?.message);
  }

  // Cache in memory for 60 seconds
  inMemoryCache = {
    data: posterMap,
    timestamp: Date.now(),
  };

  return posterMap;
}

/**
 * Saves a new or updated poster for a batch.
 */
export async function saveBatchPosterRecord(
  params: {
    batchId: string;
    batchName: string;
    courseCode: string;
    posterUrl: string;
    storagePath: string;
    fit?: "cover" | "contain";
    position?: string;
  },
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; poster?: BatchPosterData; error?: string }> {
  invalidateBatchPostersCache();
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database client not available" };
  }

  const now = new Date().toISOString();
  const fit = params.fit === "contain" ? "contain" : "cover";
  const position = params.position || "center";

  // 1. Try updating batches table directly
  try {
    await supabase
      .from("batches")
      .update({
        poster_url: params.posterUrl,
        poster_storage_path: params.storagePath,
        poster_fit: fit,
        poster_position: position,
        poster_updated_at: now,
      })
      .eq("id", params.batchId);
  } catch (err) {
    // If column doesn't exist, ignore; audit log will maintain source of truth
    console.warn("[BatchPosters] Direct batches update notice:", (err as Error)?.message);
  }

  // 2. Insert into admin_audit_logs for durable persistence and audit trail
  const { error: logError } = await supabase.from("admin_audit_logs").insert({
    action: "UPDATE_BATCH_POSTER",
    entity_type: "batches",
    entity_id: params.batchId,
    details: {
      batch_id: params.batchId,
      batch_name: params.batchName,
      course_code: params.courseCode,
      poster_url: params.posterUrl,
      storage_path: params.storagePath,
      fit,
      position,
      updated_at: now,
    },
  });

  if (logError) {
    console.error("[BatchPosters] Failed to write audit record:", logError);
    return { success: false, error: `Database persistence failed: ${logError.message}` };
  }

  const poster: BatchPosterData = {
    batchId: params.batchId,
    batchName: params.batchName,
    courseCode: params.courseCode,
    posterUrl: params.posterUrl,
    storagePath: params.storagePath,
    fit,
    position,
    updatedAt: now,
  };

  return { success: true, poster };
}

/**
 * Removes an existing poster for a batch, safely clearing records and deleting storage object.
 */
export async function removeBatchPosterRecord(
  params: {
    batchId: string;
    batchName?: string;
    courseCode?: string;
    storagePath?: string;
  },
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  invalidateBatchPostersCache();
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) {
    return { success: false, error: "Database client not available" };
  }

  const now = new Date().toISOString();

  // 1. If storage path provided or found, remove from Supabase bucket
  if (params.storagePath) {
    try {
      await supabase.storage.from("batch-posters").remove([params.storagePath]);
    } catch (storageErr) {
      console.warn("[BatchPosters] Storage removal notice:", (storageErr as Error)?.message);
    }
  }

  // 2. Try updating batches table directly
  try {
    await supabase
      .from("batches")
      .update({
        poster_url: null,
        poster_storage_path: null,
        poster_fit: null,
        poster_position: null,
        poster_updated_at: now,
      })
      .eq("id", params.batchId);
  } catch (err) {
    console.warn("[BatchPosters] Direct batches nullify notice:", (err as Error)?.message);
  }

  // 3. Insert audit log record for deletion
  const { error: logError } = await supabase.from("admin_audit_logs").insert({
    action: "REMOVE_BATCH_POSTER",
    entity_type: "batches",
    entity_id: params.batchId,
    details: {
      batch_id: params.batchId,
      batch_name: params.batchName || "",
      course_code: params.courseCode || "",
      removed_storage_path: params.storagePath || null,
      poster_url: null,
      removed_at: now,
    },
  });

  if (logError) {
    return { success: false, error: `Failed to record removal: ${logError.message}` };
  }

  return { success: true };
}
