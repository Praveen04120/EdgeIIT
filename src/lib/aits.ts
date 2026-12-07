import { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "./supabaseServer";
import {
  AITS_DURATION_MINUTES,
  AITS_REQUIRED_PAPER_COUNT,
  AitsTrackKey,
  DEFAULT_AITS_FOLDERS,
  doesAitsFolderMatchStudent,
  evaluateAitsStatus,
  formatAitsIstDate,
  getAitsWindowBoundsUtc,
  getSundaySequenceDate,
  mapBatchToAitsTrack,
} from "./aitsSchedule";

export interface AitsFolderRecord {
  id: string;
  name: string;
  description: string | null;
  trackKey: AitsTrackKey;
  examCategory: "JEE" | "NEET" | "BOTH";
  isActive: boolean;
  displayOrder: number;
  schedulePublishedAt: string | null;
  assignedBatchIds: string[];
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AitsPaperRecord {
  testId: string;
  aitsFolderId: string;
  sequenceNumber: number;
  scheduledDate: string | null;
  windowStartIst: string;
  windowEndIst: string;
  isSchedulePublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AitsHydratedPaper extends AitsPaperRecord {
  title: string;
  description: string | null;
  instructions: string | null;
  examType: "JEE" | "NEET";
  durationMinutes: number;
  totalMarks: number;
  defaultPositiveMarks: number;
  defaultNegativeMarks: number;
  testStatus: string;
  isTestPublished: boolean;
  questionCount: number;
  attemptCount: number;
  projectedDate: string;
}

const AUDIT_FOLDER_ENTITY = "aits_folder_record";
const AUDIT_PAPER_ENTITY = "aits_paper_record";

let aitsTablesAvailableCache: boolean | null = null;

async function hasDedicatedAitsTables(supabase: SupabaseClient): Promise<boolean> {
  if (aitsTablesAvailableCache !== null) return aitsTablesAvailableCache;
  try {
    const { error } = await supabase
      .from("aits_folders")
      .select("id")
      .limit(1);
    if (error) {
      aitsTablesAvailableCache = false;
      return false;
    }
    aitsTablesAvailableCache = true;
    return true;
  } catch {
    aitsTablesAvailableCache = false;
    return false;
  }
}

function defaultFoldersMap(): Map<string, AitsFolderRecord> {
  const now = new Date("2026-12-01T00:00:00.000Z").toISOString();
  const map = new Map<string, AitsFolderRecord>();
  for (const spec of DEFAULT_AITS_FOLDERS) {
    map.set(spec.id, {
      id: spec.id,
      name: spec.name,
      description: spec.description,
      trackKey: spec.trackKey,
      examCategory: spec.examCategory,
      isActive: true,
      displayOrder: spec.displayOrder,
      schedulePublishedAt: null,
      assignedBatchIds: [],
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    });
  }
  return map;
}

/**
 * Loads all AITS folders and paper metadata from Supabase (dedicated tables if migrated,
 * or dual-storage `admin_audit_logs` snapshots with full durability).
 */
export async function loadAitsRegistry(supabaseClient?: SupabaseClient): Promise<{
  folders: AitsFolderRecord[];
  papers: AitsPaperRecord[];
  aitsTestIdSet: Set<string>;
}> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) {
    const defaults = Array.from(defaultFoldersMap().values());
    return { folders: defaults, papers: [], aitsTestIdSet: new Set() };
  }

  const useDedicated = await hasDedicatedAitsTables(supabase);
  const folderMap = defaultFoldersMap();
  const paperMap = new Map<string, AitsPaperRecord>();

  if (useDedicated) {
    const [fRes, pRes] = await Promise.all([
      supabase.from("aits_folders").select("*").order("display_order", { ascending: true }),
      supabase.from("aits_papers").select("*").order("sequence_number", { ascending: true }),
    ]);

    if (!fRes.error && fRes.data) {
      for (const row of fRes.data) {
        const existing = folderMap.get(row.id);
        folderMap.set(row.id, {
          id: row.id,
          name: row.name,
          description: row.description ?? null,
          trackKey: (row.track_key || "CUSTOM") as AitsTrackKey,
          examCategory: (row.exam_category || "BOTH") as "JEE" | "NEET" | "BOTH",
          isActive: row.is_active !== false,
          displayOrder: Number(row.display_order) || 0,
          schedulePublishedAt: row.schedule_published_at || null,
          assignedBatchIds: Array.isArray((row as any).assigned_batch_ids)
            ? (row as any).assigned_batch_ids
            : [],
          isDefault: Boolean(existing?.isDefault),
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        });
      }
    }

    if (!pRes.error && pRes.data) {
      for (const row of pRes.data) {
        paperMap.set(row.test_id, {
          testId: row.test_id,
          aitsFolderId: row.aits_folder_id,
          sequenceNumber: Number(row.sequence_number),
          scheduledDate: row.scheduled_date || null,
          windowStartIst: row.window_start_ist || "09:00:00",
          windowEndIst: row.window_end_ist || "15:00:00",
          isSchedulePublished: Boolean(row.is_schedule_published),
          publishedAt: row.published_at || null,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        });
      }
    }
  } else {
    // Load persisted AITS registry snapshots from admin_audit_logs ordered chronologically ascending
    const { data: logs, error } = await supabase
      .from("admin_audit_logs")
      .select("action, entity_type, entity_id, details, created_at")
      .in("entity_type", [AUDIT_FOLDER_ENTITY, AUDIT_PAPER_ENTITY])
      .order("created_at", { ascending: true });

    if (!error && logs) {
      for (const row of logs) {
        const d = (row.details || {}) as Record<string, any>;
        if (row.entity_type === AUDIT_FOLDER_ENTITY) {
          const fid = row.entity_id || d.id;
          if (!fid) continue;
          if (row.action === "DELETE_AITS_FOLDER") {
            folderMap.delete(fid);
          } else {
            const existing = folderMap.get(fid);
            folderMap.set(fid, {
              id: fid,
              name: d.name || existing?.name || "AITS Folder",
              description: d.description ?? existing?.description ?? null,
              trackKey: (d.trackKey || existing?.trackKey || "CUSTOM") as AitsTrackKey,
              examCategory: (d.examCategory || existing?.examCategory || "BOTH") as
                | "JEE"
                | "NEET"
                | "BOTH",
              isActive: d.isActive !== undefined ? Boolean(d.isActive) : true,
              displayOrder:
                typeof d.displayOrder === "number"
                  ? d.displayOrder
                  : existing?.displayOrder ?? 100,
              schedulePublishedAt:
                d.schedulePublishedAt !== undefined
                  ? d.schedulePublishedAt
                  : existing?.schedulePublishedAt ?? null,
              assignedBatchIds: Array.isArray(d.assignedBatchIds)
                ? d.assignedBatchIds
                : existing?.assignedBatchIds ?? [],
              isDefault: Boolean(existing?.isDefault || d.isDefault),
              createdAt: d.createdAt || existing?.createdAt || row.created_at,
              updatedAt: d.updatedAt || row.created_at,
            });
          }
        } else if (row.entity_type === AUDIT_PAPER_ENTITY) {
          const tid = row.entity_id || d.testId;
          if (!tid) continue;
          if (row.action === "DELETE_AITS_PAPER") {
            paperMap.delete(tid);
          } else {
            const existing = paperMap.get(tid);
            paperMap.set(tid, {
              testId: tid,
              aitsFolderId: d.aitsFolderId || existing?.aitsFolderId,
              sequenceNumber: Number(d.sequenceNumber ?? existing?.sequenceNumber ?? 1),
              scheduledDate:
                d.scheduledDate !== undefined ? d.scheduledDate : existing?.scheduledDate ?? null,
              windowStartIst: d.windowStartIst || existing?.windowStartIst || "09:00:00",
              windowEndIst: d.windowEndIst || existing?.windowEndIst || "15:00:00",
              isSchedulePublished:
                d.isSchedulePublished !== undefined
                  ? Boolean(d.isSchedulePublished)
                  : Boolean(existing?.isSchedulePublished),
              publishedAt:
                d.publishedAt !== undefined ? d.publishedAt : existing?.publishedAt ?? null,
              createdAt: d.createdAt || existing?.createdAt || row.created_at,
              updatedAt: d.updatedAt || row.created_at,
            });
          }
        }
      }
    }
  }

  const folders = Array.from(folderMap.values()).sort(
    (a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name)
  );
  const papers = Array.from(paperMap.values()).sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber || a.createdAt.localeCompare(b.createdAt)
  );
  const aitsTestIdSet = new Set(papers.map((p) => p.testId));

  return { folders, papers, aitsTestIdSet };
}

export async function getAitsPaperByTestId(
  testId: string,
  supabaseClient?: SupabaseClient
): Promise<{ paper: AitsPaperRecord; folder: AitsFolderRecord | null } | null> {
  const { folders, papers } = await loadAitsRegistry(supabaseClient);
  const paper = papers.find((p) => p.testId === testId);
  if (!paper) return null;
  const folder = folders.find((f) => f.id === paper.aitsFolderId) || null;
  return { paper, folder };
}

async function persistAitsFolder(
  supabase: SupabaseClient,
  folder: AitsFolderRecord
): Promise<{ success: boolean; error?: string }> {
  const useDedicated = await hasDedicatedAitsTables(supabase);
  if (useDedicated) {
    const { error } = await supabase.from("aits_folders").upsert({
      id: folder.id,
      name: folder.name,
      description: folder.description,
      track_key: folder.trackKey,
      exam_category: folder.examCategory,
      is_active: folder.isActive,
      display_order: folder.displayOrder,
      schedule_published_at: folder.schedulePublishedAt,
      created_at: folder.createdAt,
      updated_at: folder.updatedAt,
    });
    if (error) return { success: false, error: error.message };
    return { success: true };
  }

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "UPSERT_AITS_FOLDER",
    entity_type: AUDIT_FOLDER_ENTITY,
    entity_id: folder.id,
    details: folder,
  });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

async function persistAitsPaper(
  supabase: SupabaseClient,
  paper: AitsPaperRecord
): Promise<{ success: boolean; error?: string }> {
  const useDedicated = await hasDedicatedAitsTables(supabase);
  if (useDedicated) {
    const { error } = await supabase.from("aits_papers").upsert({
      test_id: paper.testId,
      aits_folder_id: paper.aitsFolderId,
      sequence_number: paper.sequenceNumber,
      scheduled_date: paper.scheduledDate,
      window_start_ist: paper.windowStartIst,
      window_end_ist: paper.windowEndIst,
      is_schedule_published: paper.isSchedulePublished,
      published_at: paper.publishedAt,
      created_at: paper.createdAt,
      updated_at: paper.updatedAt,
    });
    if (error) return { success: false, error: error.message };
    return { success: true };
  }

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "UPSERT_AITS_PAPER",
    entity_type: AUDIT_PAPER_ENTITY,
    entity_id: paper.testId,
    details: paper,
  });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function createAitsFolder(
  params: {
    name: string;
    description?: string | null;
    trackKey?: AitsTrackKey;
    examCategory?: "JEE" | "NEET" | "BOTH";
    assignedBatchIds?: string[];
  },
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; folder?: AitsFolderRecord; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const cleanName = params.name.trim();
  if (!cleanName) return { success: false, error: "Folder name is required" };

  const { folders } = await loadAitsRegistry(supabase);
  const dup = folders.find((f) => f.name.toLowerCase() === cleanName.toLowerCase());
  if (dup) {
    return { success: false, error: `An AITS folder named "${cleanName}" already exists.` };
  }

  const now = new Date().toISOString();
  const folder: AitsFolderRecord = {
    id: crypto.randomUUID(),
    name: cleanName,
    description: params.description?.trim() || null,
    trackKey: params.trackKey || "CUSTOM",
    examCategory: params.examCategory || "BOTH",
    isActive: true,
    displayOrder: folders.length + 1,
    schedulePublishedAt: null,
    assignedBatchIds: params.assignedBatchIds || [],
    isDefault: false,
    createdAt: now,
    updatedAt: now,
  };

  const res = await persistAitsFolder(supabase, folder);
  if (!res.success) return { success: false, error: res.error };
  return { success: true, folder };
}

export async function updateAitsFolder(
  folderId: string,
  updates: {
    name?: string;
    description?: string | null;
    examCategory?: "JEE" | "NEET" | "BOTH";
    assignedBatchIds?: string[];
    isActive?: boolean;
  },
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; folder?: AitsFolderRecord; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { folders } = await loadAitsRegistry(supabase);
  const existing = folders.find((f) => f.id === folderId);
  if (!existing) return { success: false, error: "AITS folder not found" };

  const updated: AitsFolderRecord = {
    ...existing,
    name: updates.name !== undefined ? updates.name.trim() || existing.name : existing.name,
    description:
      updates.description !== undefined ? updates.description : existing.description,
    examCategory: updates.examCategory || existing.examCategory,
    assignedBatchIds:
      updates.assignedBatchIds !== undefined
        ? updates.assignedBatchIds
        : existing.assignedBatchIds,
    isActive: updates.isActive !== undefined ? updates.isActive : existing.isActive,
    updatedAt: new Date().toISOString(),
  };

  const res = await persistAitsFolder(supabase, updated);
  if (!res.success) return { success: false, error: res.error };
  return { success: true, folder: updated };
}

export async function deleteAitsFolder(
  folderId: string,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { folders, papers } = await loadAitsRegistry(supabase);
  const existing = folders.find((f) => f.id === folderId);
  if (!existing) return { success: false, error: "AITS folder not found" };
  if (existing.isDefault) {
    return {
      success: false,
      error: "Default track AITS folders cannot be deleted.",
    };
  }
  const hasPapers = papers.some((p) => p.aitsFolderId === folderId);
  if (hasPapers) {
    return {
      success: false,
      error: "Cannot delete an AITS folder that still contains tests.",
    };
  }

  const useDedicated = await hasDedicatedAitsTables(supabase);
  if (useDedicated) {
    const { error } = await supabase.from("aits_folders").delete().eq("id", folderId);
    if (error) return { success: false, error: error.message };
    return { success: true };
  }

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "DELETE_AITS_FOLDER",
    entity_type: AUDIT_FOLDER_ENTITY,
    entity_id: folderId,
    details: { id: folderId, deletedAt: new Date().toISOString() },
  });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

/**
 * Hydrate full AITS papers for admin portal (joined with tests, question counts & attempt counts).
 */
export async function getHydratedAitsData(supabaseClient?: SupabaseClient): Promise<{
  folders: AitsFolderRecord[];
  papers: AitsHydratedPaper[];
}> {
  const supabase = supabaseClient || getSupabaseServerClient();
  const { folders, papers } = await loadAitsRegistry(supabase || undefined);
  if (!supabase || papers.length === 0) {
    return { folders, papers: [] };
  }

  const testIds = papers.map((p) => p.testId);
  const [testsRes, tqRes, attRes] = await Promise.all([
    supabase
      .from("tests")
      .select(
        "id, title, description, instructions, exam_type, duration_minutes, total_marks, default_positive_marks, default_negative_marks, status, is_published"
      )
      .in("id", testIds),
    supabase.from("test_questions").select("test_id").in("test_id", testIds),
    supabase.from("exam_attempts").select("test_id").in("test_id", testIds),
  ]);

  const testsMap = new Map<string, any>();
  (testsRes.data || []).forEach((t: any) => testsMap.set(t.id, t));

  const qCountMap = new Map<string, number>();
  (tqRes.data || []).forEach((q: any) =>
    qCountMap.set(q.test_id, (qCountMap.get(q.test_id) || 0) + 1)
  );

  const aCountMap = new Map<string, number>();
  (attRes.data || []).forEach((a: any) =>
    aCountMap.set(a.test_id, (aCountMap.get(a.test_id) || 0) + 1)
  );

  const hydrated: AitsHydratedPaper[] = [];
  for (const p of papers) {
    const t = testsMap.get(p.testId);
    if (!t) continue;
    hydrated.push({
      ...p,
      title: t.title,
      description: t.description ?? null,
      instructions: t.instructions ?? null,
      examType: t.exam_type === "NEET" ? "NEET" : "JEE",
      durationMinutes: Number(t.duration_minutes) || AITS_DURATION_MINUTES,
      totalMarks: Number(t.total_marks) || 300,
      defaultPositiveMarks: Number(t.default_positive_marks) || 4,
      defaultNegativeMarks: Number(t.default_negative_marks) ?? 1,
      testStatus: t.status || "draft",
      isTestPublished: Boolean(t.is_published),
      questionCount: qCountMap.get(p.testId) || 0,
      attemptCount: aCountMap.get(p.testId) || 0,
      projectedDate: getSundaySequenceDate(p.sequenceNumber),
    });
  }

  return { folders, papers: hydrated };
}

/**
 * Create a new AITS paper inside an AITS folder without modifying any regular test_folders.
 */
export async function createAitsPaper(
  params: {
    aitsFolderId: string;
    title: string;
    description?: string | null;
    instructions?: string | null;
    examType?: "JEE" | "NEET";
    durationMinutes?: number;
    totalMarks?: number;
    defaultPositiveMarks?: number;
    defaultNegativeMarks?: number;
    sequenceNumber?: number;
  },
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; paper?: AitsPaperRecord; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { folders, papers } = await loadAitsRegistry(supabase);
  const folder = folders.find((f) => f.id === params.aitsFolderId);
  if (!folder) {
    return { success: false, error: "Selected AITS folder not found." };
  }

  const folderPapers = papers.filter((p) => p.aitsFolderId === params.aitsFolderId);
  if (folderPapers.length >= AITS_REQUIRED_PAPER_COUNT) {
    return {
      success: false,
      error: `This AITS folder already has ${AITS_REQUIRED_PAPER_COUNT} papers (maximum 20 weekly AITS papers per series).`,
    };
  }

  const usedSequences = new Set(folderPapers.map((p) => p.sequenceNumber));
  let seq = params.sequenceNumber;
  if (seq !== undefined) {
    if (!Number.isInteger(seq) || seq < 1 || seq > AITS_REQUIRED_PAPER_COUNT) {
      return {
        success: false,
        error: `AITS sequence number must be between 1 and ${AITS_REQUIRED_PAPER_COUNT}.`,
      };
    }
    if (usedSequences.has(seq)) {
      return {
        success: false,
        error: `Sequence #${seq} is already taken in "${folder.name}".`,
      };
    }
  } else {
    seq = 1;
    // Always append monotonically after existing sequence numbers so earlier papers are never shifted
    const maxSeq = folderPapers.reduce((acc, p) => Math.max(acc, p.sequenceNumber), 0);
    if (maxSeq < AITS_REQUIRED_PAPER_COUNT && !usedSequences.has(maxSeq + 1)) {
      seq = maxSeq + 1;
    } else {
      while (usedSequences.has(seq) && seq <= AITS_REQUIRED_PAPER_COUNT) {
        seq++;
      }
    }
  }

  const examType =
    params.examType || (folder.examCategory === "NEET" ? "NEET" : "JEE");
  const cleanTitle = params.title.trim();
  if (!cleanTitle) {
    return { success: false, error: "AITS test title is required." };
  }

  let resolvedDuration = examType === "NEET" ? 200 : AITS_DURATION_MINUTES;
  if (params.durationMinutes !== undefined && params.durationMinutes !== null) {
    const parsedDur = parseInt(String(params.durationMinutes), 10);
    if (isNaN(parsedDur) || parsedDur < 1 || parsedDur > 720) {
      return {
        success: false,
        error: "Duration must be between 1 and 720 minutes.",
      };
    }
    resolvedDuration = parsedDur;
  }

  // Insert real test row in Supabase `tests` (folder_id = null so completely isolated from regular test_folders)
  const { data: insertedTest, error: tErr } = await supabase
    .from("tests")
    .insert({
      title: cleanTitle,
      description: params.description?.trim() || null,
      instructions:
        params.instructions?.trim() ||
        `All India Test Series (AITS) CBT Paper. Window: Sunday 9:00 AM - 3:00 PM IST. Duration: ${resolvedDuration} minutes.`,
      exam_type: examType,
      duration_minutes: resolvedDuration,
      total_marks:
        params.totalMarks !== undefined && Number.isFinite(Number(params.totalMarks))
          ? Number(params.totalMarks)
          : examType === "NEET"
            ? 720
            : 300,
      default_positive_marks:
        params.defaultPositiveMarks !== undefined &&
        Number.isFinite(Number(params.defaultPositiveMarks))
          ? Number(params.defaultPositiveMarks)
          : 4,
      default_negative_marks:
        params.defaultNegativeMarks !== undefined &&
        params.defaultNegativeMarks !== null &&
        Number.isFinite(Number(params.defaultNegativeMarks))
          ? Number(params.defaultNegativeMarks)
          : 1,
      folder_id: null,
      status: "draft",
      is_published: false,
    })
    .select()
    .single();

  if (tErr || !insertedTest) {
    return {
      success: false,
      error: tErr?.message || "Failed to create AITS paper record in tests table.",
    };
  }

  const now = new Date().toISOString();
  const paper: AitsPaperRecord = {
    testId: insertedTest.id,
    aitsFolderId: folder.id,
    sequenceNumber: seq,
    scheduledDate: null,
    windowStartIst: "09:00:00",
    windowEndIst: "15:00:00",
    isSchedulePublished: false,
    publishedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  const pSave = await persistAitsPaper(supabase, paper);
  if (!pSave.success) {
    // Clean up orphaned test row
    await supabase.from("tests").delete().eq("id", insertedTest.id);
    return { success: false, error: pSave.error || "Failed to register AITS metadata." };
  }

  return { success: true, paper };
}

/**
 * Reorder an AITS paper inside its folder before attempts/live publication.
 */
export async function reorderAitsPaperSequence(
  testId: string,
  direction: "up" | "down",
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { papers } = await loadAitsRegistry(supabase);
  const current = papers.find((p) => p.testId === testId);
  if (!current) return { success: false, error: "AITS paper not found." };

  const folderPapers = papers
    .filter((p) => p.aitsFolderId === current.aitsFolderId)
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  const idx = folderPapers.findIndex((p) => p.testId === testId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= folderPapers.length) {
    return { success: false, error: "Paper is already at the boundary." };
  }

  const target = folderPapers[swapIdx];

  // Guard: do not change order of already live or attempted papers
  const nowMs = Date.now();
  const checkProtected = async (p: AitsPaperRecord) => {
    const { count } = await supabase
      .from("exam_attempts")
      .select("id", { head: true, count: "exact" })
      .eq("test_id", p.testId);
    if ((count || 0) > 0) return true;
    if (p.isSchedulePublished && p.scheduledDate) {
      const bounds = getAitsWindowBoundsUtc(p.scheduledDate);
      if (nowMs >= bounds.startMs) return true;
    }
    return false;
  };

  if ((await checkProtected(current)) || (await checkProtected(target))) {
    return {
      success: false,
      error: "Cannot reorder AITS papers that have already gone live or have student attempts.",
    };
  }

  const now = new Date().toISOString();
  const seqA = current.sequenceNumber;
  const seqB = target.sequenceNumber;

  const res1 = await persistAitsPaper(supabase, {
    ...current,
    sequenceNumber: seqB,
    scheduledDate: current.isSchedulePublished ? getSundaySequenceDate(seqB) : null,
    updatedAt: now,
  });
  const res2 = await persistAitsPaper(supabase, {
    ...target,
    sequenceNumber: seqA,
    scheduledDate: target.isSchedulePublished ? getSundaySequenceDate(seqA) : null,
    updatedAt: now,
  });

  if (!res1.success || !res2.success) {
    return { success: false, error: res1.error || res2.error || "Failed to reorder papers." };
  }
  return { success: true };
}

export async function deleteAitsPaper(
  testId: string,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { papers } = await loadAitsRegistry(supabase);
  const paper = papers.find((p) => p.testId === testId);
  if (!paper) return { success: false, error: "AITS paper not found." };

  const { count } = await supabase
    .from("exam_attempts")
    .select("id", { head: true, count: "exact" })
    .eq("test_id", testId);

  if ((count || 0) > 0) {
    return {
      success: false,
      error: "Cannot delete an AITS test that already has student attempts.",
    };
  }

  const useDedicated = await hasDedicatedAitsTables(supabase);
  if (useDedicated) {
    await supabase.from("aits_papers").delete().eq("test_id", testId);
  } else {
    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_AITS_PAPER",
      entity_type: AUDIT_PAPER_ENTITY,
      entity_id: testId,
      details: { testId, deletedAt: new Date().toISOString() },
    });
  }

  const { error } = await supabase.from("tests").delete().eq("id", testId);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export interface AitsSchedulePublishPlanItem {
  sequenceNumber: number;
  testId: string;
  title: string;
  questionCount: number;
  attemptCount: number;
  scheduledDate: string;
  formattedDate: string;
  windowLabel: string;
  alreadyPublished: boolean;
}

/**
 * Publish a single AITS paper independently without requiring all 20 papers to exist.
 * Assigns its Sunday release date from its sequence number (#1 => 2026-12-13, #2 => 2026-12-20, ...)
 * or preserves an explicit date while guaranteeing no Sunday collisions in the same folder.
 */
export async function publishSingleAitsPaper(
  testId: string,
  options: { scheduledDate?: string | null; preserveExistingDate?: boolean } = {},
  supabaseClient?: SupabaseClient
): Promise<{
  success: boolean;
  paper?: AitsPaperRecord;
  scheduledDate?: string;
  error?: string;
}> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { folders, papers } = await loadAitsRegistry(supabase);
  const existing = papers.find((p) => p.testId === testId);
  if (!existing) return { success: false, error: "AITS paper not found." };

  const folder = folders.find((f) => f.id === existing.aitsFolderId);
  if (!folder) return { success: false, error: "Parent AITS folder not found." };

  let targetDate = existing.scheduledDate;
  if (options.scheduledDate && /^\d{4}-\d{2}-\d{2}$/.test(options.scheduledDate)) {
    targetDate = options.scheduledDate;
  } else if (!options.preserveExistingDate || !targetDate) {
    targetDate = getSundaySequenceDate(existing.sequenceNumber);
  }

  // Collision guard: never publish two papers in the same folder on the exact same Sunday
  const collision = papers.find(
    (p) =>
      p.aitsFolderId === existing.aitsFolderId &&
      p.testId !== existing.testId &&
      p.isSchedulePublished &&
      p.scheduledDate === targetDate
  );
  if (collision) {
    return {
      success: false,
      error: `Another published AITS paper (#${collision.sequenceNumber}) is already scheduled on ${formatAitsIstDate(targetDate)}.`,
    };
  }

  const now = new Date().toISOString();
  const { error: pubErr } = await supabase
    .from("tests")
    .update({ status: "published", is_published: true, updated_at: now })
    .eq("id", testId);

  if (pubErr) {
    return { success: false, error: `Failed publishing AITS test: ${pubErr.message}` };
  }

  const updatedPaper: AitsPaperRecord = {
    ...existing,
    scheduledDate: targetDate,
    windowStartIst: "09:00:00",
    windowEndIst: "15:00:00",
    isSchedulePublished: true,
    publishedAt: existing.publishedAt || now,
    updatedAt: now,
  };

  const pSave = await persistAitsPaper(supabase, updatedPaper);
  if (!pSave.success) {
    return { success: false, error: pSave.error || "Failed saving AITS paper publication status." };
  }

  if (!folder.schedulePublishedAt) {
    await persistAitsFolder(supabase, {
      ...folder,
      schedulePublishedAt: now,
      updatedAt: now,
    });
  }

  return { success: true, paper: updatedPaper, scheduledDate: targetDate };
}

/**
 * Unpublish an AITS paper safely (only permitted if it has 0 student attempts).
 */
export async function unpublishSingleAitsPaper(
  testId: string,
  supabaseClient?: SupabaseClient
): Promise<{ success: boolean; error?: string }> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { papers } = await loadAitsRegistry(supabase);
  const existing = papers.find((p) => p.testId === testId);
  if (!existing) return { success: false, error: "AITS paper not found." };

  const { count } = await supabase
    .from("exam_attempts")
    .select("id", { head: true, count: "exact" })
    .eq("test_id", testId);

  if ((count || 0) > 0) {
    return {
      success: false,
      error: "Cannot unpublish an AITS test that already has student attempts.",
    };
  }

  const now = new Date().toISOString();
  const { error: updErr } = await supabase
    .from("tests")
    .update({ status: "draft", is_published: false, updated_at: now })
    .eq("id", testId);

  if (updErr) return { success: false, error: updErr.message };

  const pSave = await persistAitsPaper(supabase, {
    ...existing,
    isSchedulePublished: false,
    updatedAt: now,
  });
  if (!pSave.success) return { success: false, error: pSave.error };

  return { success: true };
}

/**
 * Preview or incrementally publish all currently uploaded AITS papers in a folder (1..20).
 * Works cleanly with any count from 1 up to 20 — never blocks the 1st paper waiting for remaining 19.
 * Assigns consecutive Sundays starting Sunday, 13 December 2026 (`2026-12-13`).
 * Preserves existing published dates for historical/attempted slots and is idempotent on re-run.
 */
export async function publishAitsSchedule(
  folderId: string,
  options: { previewOnly?: boolean } = {},
  supabaseClient?: SupabaseClient
): Promise<{
  success: boolean;
  folder?: AitsFolderRecord;
  plan?: AitsSchedulePublishPlanItem[];
  alreadyPublished?: boolean;
  warnings?: string[];
  error?: string;
}> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { success: false, error: "Database not configured" };

  const { folders, papers } = await getHydratedAitsData(supabase);
  const folder = folders.find((f) => f.id === folderId);
  if (!folder) return { success: false, error: "AITS folder not found." };

  const folderPapers = papers
    .filter((p) => p.aitsFolderId === folderId)
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  if (folderPapers.length === 0) {
    return {
      success: false,
      error: `No AITS papers uploaded in "${folder.name}" yet. Upload at least 1 AITS paper before publishing.`,
    };
  }

  if (folderPapers.length > AITS_REQUIRED_PAPER_COUNT) {
    return {
      success: false,
      error: `Cannot publish schedule: "${folder.name}" has ${folderPapers.length} papers, exceeding the strict ${AITS_REQUIRED_PAPER_COUNT}-paper AITS series limit.`,
    };
  }

  // Validate no duplicate sequence numbers or duplicate Sunday dates inside this folder
  const seenSeq = new Set<number>();
  const seenDates = new Set<string>();
  for (let i = 0; i < folderPapers.length; i++) {
    const seq = folderPapers[i].sequenceNumber;
    if (seenSeq.has(seq)) {
      return {
        success: false,
        error: `Duplicate sequence #${seq} detected in "${folder.name}". Please resolve numbering before publishing.`,
      };
    }
    seenSeq.add(seq);
  }

  const warnings: string[] = [];
  const plan: AitsSchedulePublishPlanItem[] = [];
  let allAlreadyPublished = true;

  for (let idx = 0; idx < folderPapers.length; idx++) {
    const p = folderPapers[idx];
    const effectiveSeq = idx + 1;
    const preserveExisting =
      p.isSchedulePublished && Boolean(p.scheduledDate) && (p.attemptCount > 0 || folder.schedulePublishedAt !== null);
    const assignedDate =
      preserveExisting && p.scheduledDate
        ? p.scheduledDate
        : getSundaySequenceDate(p.sequenceNumber || effectiveSeq);

    if (seenDates.has(assignedDate)) {
      return {
        success: false,
        error: `Two papers in "${folder.name}" cannot share the same release Sunday (${assignedDate}).`,
      };
    }
    seenDates.add(assignedDate);

    if (p.questionCount === 0) {
      warnings.push(`AITS #${p.sequenceNumber} ("${p.title}") currently has 0 questions.`);
    }

    const alreadyPublished = p.isSchedulePublished && p.scheduledDate === assignedDate && p.isTestPublished;
    if (!alreadyPublished) {
      allAlreadyPublished = false;
    }

    plan.push({
      sequenceNumber: p.sequenceNumber,
      testId: p.testId,
      title: p.title,
      questionCount: p.questionCount,
      attemptCount: p.attemptCount,
      scheduledDate: assignedDate,
      formattedDate: formatAitsIstDate(assignedDate),
      windowLabel: `9:00 AM – 3:00 PM IST (${p.durationMinutes} min)`,
      alreadyPublished,
    });
  }

  if (options.previewOnly) {
    return {
      success: true,
      folder,
      plan,
      alreadyPublished: allAlreadyPublished,
      warnings,
    };
  }

  if (allAlreadyPublished && folder.schedulePublishedAt) {
    return {
      success: true,
      folder,
      plan,
      alreadyPublished: true,
      warnings,
    };
  }

  const now = new Date().toISOString();

  // Persist published schedule onto each paper and set tests rows to published
  for (const item of plan) {
    const existing = folderPapers.find((p) => p.testId === item.testId)!;
    const pSave = await persistAitsPaper(supabase, {
      testId: existing.testId,
      aitsFolderId: existing.aitsFolderId,
      sequenceNumber: existing.sequenceNumber,
      scheduledDate: item.scheduledDate,
      windowStartIst: "09:00:00",
      windowEndIst: "15:00:00",
      isSchedulePublished: true,
      publishedAt: existing.publishedAt || now,
      createdAt: existing.createdAt,
      updatedAt: now,
    });
    if (!pSave.success) {
      return { success: false, error: pSave.error || "Failed persisting AITS schedule entry." };
    }
  }

  // Publish all 20 tests in `tests` table cleanly in one update
  const { error: pubErr } = await supabase
    .from("tests")
    .update({ status: "published", is_published: true, updated_at: now })
    .in(
      "id",
      plan.map((item) => item.testId)
    );

  if (pubErr) {
    return { success: false, error: `Failed publishing AITS tests: ${pubErr.message}` };
  }

  const updatedFolder: AitsFolderRecord = {
    ...folder,
    schedulePublishedAt: folder.schedulePublishedAt || now,
    updatedAt: now,
  };
  await persistAitsFolder(supabase, updatedFolder);

  return {
    success: true,
    folder: updatedFolder,
    plan,
    alreadyPublished: false,
    warnings,
  };
}

/**
 * Resolve all AITS tests visible to an authenticated student based on batch/course enrollment.
 */
export async function getStudentAitsFeed(
  params: {
    studentDbId: string;
    batchId?: string | null;
    batchName?: string | null;
    courseName?: string | null;
    targetExam?: string | null;
    nowMs?: number;
  },
  supabaseClient?: SupabaseClient
): Promise<{
  folders: AitsFolderRecord[];
  tests: any[];
}> {
  const supabase = supabaseClient || getSupabaseServerClient();
  if (!supabase) return { folders: [], tests: [] };

  const [{ folders, papers }, { data: enrollments }] = await Promise.all([
    getHydratedAitsData(supabase),
    supabase
      .from("student_enrollments")
      .select("batch_id, batches(id, name, courses(name, exam_category))")
      .eq("student_id", params.studentDbId)
      .eq("status", "active"),
  ]);

  const studentTracks = new Set<AitsTrackKey>();
  const batchIds = new Set<string>();
  if (params.batchId) batchIds.add(params.batchId);

  const primaryTrack = mapBatchToAitsTrack({
    batchName: params.batchName,
    courseName: params.courseName,
    targetExam: params.targetExam,
  });
  if (primaryTrack) studentTracks.add(primaryTrack);

  for (const enr of (enrollments || []) as any[]) {
    if (enr.batch_id) batchIds.add(enr.batch_id);
    const t = mapBatchToAitsTrack({
      batchName: enr.batches?.name,
      courseName: enr.batches?.courses?.name,
      targetExam: enr.batches?.courses?.exam_category,
    });
    if (t) studentTracks.add(t);
  }

  const assignedFolderIds = new Set<string>();
  for (const f of folders) {
    if (f.assignedBatchIds.some((id) => batchIds.has(id))) {
      assignedFolderIds.add(f.id);
    }
  }

  const matchingFolders = folders.filter(
    (f) => f.isActive && doesAitsFolderMatchStudent(f, studentTracks, assignedFolderIds)
  );
  const matchingFolderMap = new Map(matchingFolders.map((f) => [f.id, f]));

  const visiblePapers = papers.filter(
    (p) => matchingFolderMap.has(p.aitsFolderId) && p.isSchedulePublished && p.isTestPublished
  );

  if (visiblePapers.length === 0) {
    return { folders: matchingFolders, tests: [] };
  }

  const testIds = visiblePapers.map((p) => p.testId);
  const { data: attempts } = await supabase
    .from("exam_attempts")
    .select(
      "id, test_id, status, started_at, submitted_at, deadline_at, total_score, max_marks, percentage, created_at"
    )
    .eq("student_id", params.studentDbId)
    .in("test_id", testIds)
    .order("created_at", { ascending: true });

  const attemptByTest = new Map<string, any>();
  (attempts || []).forEach((att: any) => {
    attemptByTest.set(att.test_id, att);
  });

  const nowMs = params.nowMs ?? Date.now();

  const tests = visiblePapers.map((p) => {
    const folder = matchingFolderMap.get(p.aitsFolderId)!;
    const rawAtt = attemptByTest.get(p.testId);
    const attemptSummary = rawAtt
      ? {
          id: rawAtt.id,
          status: rawAtt.status,
          startedAt: rawAtt.started_at,
          submittedAt: rawAtt.submitted_at,
          deadlineAt: rawAtt.deadline_at,
        }
      : null;

    const evalRes = evaluateAitsStatus({
      scheduledDate: p.scheduledDate,
      isSchedulePublished: p.isSchedulePublished,
      attempt: attemptSummary,
      nowMs,
    });

    return {
      id: p.testId,
      aitsFolderId: p.aitsFolderId,
      aitsFolderName: folder.name,
      sequenceNumber: p.sequenceNumber,
      title: p.title,
      description: p.description,
      examType: p.examType,
      durationMinutes: p.durationMinutes,
      totalMarks: p.totalMarks,
      questionCount: p.questionCount,
      scheduledDate: p.scheduledDate,
      formattedDate: p.scheduledDate ? formatAitsIstDate(p.scheduledDate) : "TBA",
      windowLabel: "9:00 AM – 3:00 PM IST",
      availabilityStatus: evalRes.status,
      canStart: evalRes.canStart,
      canResume: evalRes.canResume,
      canViewResult: evalRes.canViewResult,
      canViewSolutions: evalRes.canViewSolutions,
      windowStartIso: evalRes.windowStartIso,
      windowEndIso: evalRes.windowEndIso,
      statusReason: evalRes.reason,
      attempt: rawAtt
        ? {
            id: rawAtt.id,
            status: rawAtt.status,
            startedAt: rawAtt.started_at,
            submittedAt: rawAtt.submitted_at,
            deadlineAt: rawAtt.deadline_at,
            totalScore: rawAtt.total_score,
            maxMarks: rawAtt.max_marks ?? p.totalMarks,
            percentage: rawAtt.percentage,
          }
        : null,
    };
  });

  return { folders: matchingFolders, tests };
}
