// Pure server-authoritative scheduling & IST window evaluation engine for EdgeIIT AITS
// Does not depend on client clocks or external cron delivery delays.

export const FIRST_AITS_DATE = "2026-12-13"; // First AITS Sunday: 13 December 2026
export const AITS_REQUIRED_PAPER_COUNT = 20;
export const AITS_WEEKLY_TESTS_COUNT = 20;
export const FIXED_MOCK_TESTS_COUNT = 9;
export const TOTAL_BATCH_TESTS_COUNT = FIXED_MOCK_TESTS_COUNT + AITS_WEEKLY_TESTS_COUNT; // 29

export const AITS_WINDOW_START_HOUR_IST = 9; // 09:00 AM IST
export const AITS_WINDOW_END_HOUR_IST = 15; // 03:00 PM IST
export const AITS_DURATION_MINUTES = 180; // 3 hours fixed exam duration

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // Asia/Kolkata = UTC+05:30 (no DST)

export type AitsTrackKey =
  | "JEE_11"
  | "JEE_12_DROPPER"
  | "NEET_11"
  | "NEET_12_DROPPER"
  | "CUSTOM";

export interface DefaultAitsFolderSpec {
  id: string;
  name: string;
  description: string;
  trackKey: AitsTrackKey;
  examCategory: "JEE" | "NEET" | "BOTH";
  displayOrder: number;
}

export const DEFAULT_AITS_FOLDERS: DefaultAitsFolderSpec[] = [
  {
    id: "11111111-a175-4000-8000-000000000001",
    name: "JEE Class 11 AITS",
    description: "20-week All India Test Series for JEE Class 11 students (Sundays 9:00 AM - 3:00 PM IST).",
    trackKey: "JEE_11",
    examCategory: "JEE",
    displayOrder: 1,
  },
  {
    id: "11111111-a175-4000-8000-000000000002",
    name: "JEE Class 12 / Dropper AITS",
    description: "20-week All India Test Series for JEE Class 12 & Dropper batches (Sundays 9:00 AM - 3:00 PM IST).",
    trackKey: "JEE_12_DROPPER",
    examCategory: "JEE",
    displayOrder: 2,
  },
  {
    id: "11111111-a175-4000-8000-000000000003",
    name: "NEET Class 11 AITS",
    description: "20-week All India Test Series for NEET Class 11 students (Sundays 9:00 AM - 3:00 PM IST).",
    trackKey: "NEET_11",
    examCategory: "NEET",
    displayOrder: 3,
  },
  {
    id: "11111111-a175-4000-8000-000000000004",
    name: "NEET Class 12 / Dropper AITS",
    description: "20-week All India Test Series for NEET Class 12 & Dropper batches (Sundays 9:00 AM - 3:00 PM IST).",
    trackKey: "NEET_12_DROPPER",
    examCategory: "NEET",
    displayOrder: 4,
  },
];

export type AitsAttemptSummary = {
  id: string;
  status: string;
  startedAt: string;
  submittedAt?: string | null;
  deadlineAt: string;
};

export type AitsAvailabilityStatus =
  | "live_soon"
  | "live"
  | "in_progress"
  | "completed"
  | "missed";

export interface AitsStatusEvaluation {
  status: AitsAvailabilityStatus;
  canStart: boolean;
  canResume: boolean;
  canViewResult: boolean;
  canViewSolutions: boolean;
  windowStartIso: string | null;
  windowEndIso: string | null;
  windowStartMs: number | null;
  windowEndMs: number | null;
  reason: string;
}

/**
 * Pure calendar arithmetic in UTC for the nth AITS paper (1-indexed).
 * Paper #1 => Sunday 2026-12-13
 * Paper #k => 2026-12-13 + (k - 1) * 7 days (always Sunday)
 */
export function getSundaySequenceDate(sequenceNumber: number): string {
  const seq = Math.floor(Number(sequenceNumber));
  if (!Number.isFinite(seq) || seq < 1) {
    throw new Error(`Invalid AITS sequence number: ${sequenceNumber}`);
  }

  const [y, m, d] = FIRST_AITS_DATE.split("-").map(Number);
  const utcMs = Date.UTC(y, m - 1, d + (seq - 1) * 7);
  const dt = new Date(utcMs);

  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const day = String(dt.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Compute authoritative UTC epoch ms bounds for the 09:00 AM - 03:00 PM IST window on a YYYY-MM-DD date.
 */
export function getAitsWindowBoundsUtc(scheduledDate: string): {
  startMs: number;
  endMs: number;
  startIso: string;
  endIso: string;
} {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
    throw new Error(`Invalid AITS scheduled date format: ${scheduledDate}`);
  }
  const startDate = new Date(`${scheduledDate}T09:00:00+05:30`);
  const endDate = new Date(`${scheduledDate}T15:00:00+05:30`);

  return {
    startMs: startDate.getTime(),
    endMs: endDate.getTime(),
    startIso: startDate.toISOString(),
    endIso: endDate.toISOString(),
  };
}

/**
 * Format an authoritative IST display label for YYYY-MM-DD (e.g., "Sun, 13 Dec 2026").
 */
export function formatAitsIstDate(scheduledDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) return scheduledDate;
  const dt = new Date(`${scheduledDate}T09:00:00+05:30`);
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dt);
}

/**
 * Return current date string (YYYY-MM-DD) in IST for any epoch ms.
 */
export function getIstDateString(nowMs: number = Date.now()): string {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Authoritative AITS status evaluator.
 * Enforces:
 * - Only 1 attempt permitted per student per AITS test (re-attempts forbidden).
 * - If student has an active in_progress attempt whose 180m deadline has NOT elapsed,
 *   they can ALWAYS resume it even after 3:00 PM IST.
 * - New starts require `isPublished && scheduledDate` AND `09:00 AM <= now < 03:00 PM IST`.
 * - Starting before 09:00 AM or on a future date => `live_soon` (blocked).
 * - Past 03:00 PM IST without starting => `missed` (blocked start, solutions unlocked).
 */
export function evaluateAitsStatus(params: {
  scheduledDate?: string | null;
  isSchedulePublished: boolean;
  attempt?: AitsAttemptSummary | null;
  nowMs?: number;
}): AitsStatusEvaluation {
  const nowMs = params.nowMs ?? Date.now();
  const attempt = params.attempt ?? null;

  let bounds: { startMs: number; endMs: number; startIso: string; endIso: string } | null = null;
  if (params.scheduledDate && /^\d{4}-\d{2}-\d{2}$/.test(params.scheduledDate)) {
    bounds = getAitsWindowBoundsUtc(params.scheduledDate);
  }

  // 1. Existing attempt check ALWAYS takes precedence (single attempt rule + active attempt 180m protection)
  if (attempt) {
    const deadlineMs = attempt.deadlineAt ? new Date(attempt.deadlineAt).getTime() : 0;
    const isInProgressActive =
      attempt.status === "in_progress" && (!deadlineMs || deadlineMs > nowMs);

    if (isInProgressActive) {
      return {
        status: "in_progress",
        canStart: true,
        canResume: true,
        canViewResult: false,
        canViewSolutions: false,
        windowStartIso: bounds?.startIso ?? null,
        windowEndIso: bounds?.endIso ?? null,
        windowStartMs: bounds?.startMs ?? null,
        windowEndMs: bounds?.endMs ?? null,
        reason: "Examination attempt is in progress. Resume before your 180-minute timer expires.",
      };
    }

    return {
      status: "completed",
      canStart: false,
      canResume: false,
      canViewResult: true,
      canViewSolutions: true,
      windowStartIso: bounds?.startIso ?? null,
      windowEndIso: bounds?.endIso ?? null,
      windowStartMs: bounds?.startMs ?? null,
      windowEndMs: bounds?.endMs ?? null,
      reason: "Already attempted. Each AITS test permits only a single attempt.",
    };
  }

  // 2. No attempt yet: validate scheduled date & published status
  if (!params.isSchedulePublished || !bounds || !params.scheduledDate) {
    return {
      status: "live_soon",
      canStart: false,
      canResume: false,
      canViewResult: false,
      canViewSolutions: false,
      windowStartIso: bounds?.startIso ?? null,
      windowEndIso: bounds?.endIso ?? null,
      windowStartMs: bounds?.startMs ?? null,
      windowEndMs: bounds?.endMs ?? null,
      reason: "AITS schedule date will go live soon.",
    };
  }

  // Before 09:00 AM IST on scheduled Sunday (or before scheduled Sunday date)
  if (nowMs < bounds.startMs) {
    return {
      status: "live_soon",
      canStart: false,
      canResume: false,
      canViewResult: false,
      canViewSolutions: false,
      windowStartIso: bounds.startIso,
      windowEndIso: bounds.endIso,
      windowStartMs: bounds.startMs,
      windowEndMs: bounds.endMs,
      reason: `Opens on ${formatAitsIstDate(params.scheduledDate)} between 9:00 AM and 3:00 PM IST.`,
    };
  }

  // At or after 03:00 PM IST without starting -> Missed
  if (nowMs >= bounds.endMs) {
    return {
      status: "missed",
      canStart: false,
      canResume: false,
      canViewResult: false,
      canViewSolutions: true,
      windowStartIso: bounds.startIso,
      windowEndIso: bounds.endIso,
      windowStartMs: bounds.startMs,
      windowEndMs: bounds.endMs,
      reason: "The 9:00 AM - 3:00 PM IST attempt window has closed. You can review questions & solutions.",
    };
  }

  // Within [09:00 AM, 03:00 PM) IST -> LIVE
  return {
    status: "live",
    canStart: true,
    canResume: false,
    canViewResult: false,
    canViewSolutions: false,
    windowStartIso: bounds.startIso,
    windowEndIso: bounds.endIso,
    windowStartMs: bounds.startMs,
    windowEndMs: bounds.endMs,
    reason: "AITS Live Window active (9:00 AM - 3:00 PM IST). Click Start Now for a full 180-minute CBT session.",
  };
}

/**
 * Deterministic mapping from batch/course/targetExam to standard AITS Track Key.
 * Matches:
 * - JEE 11 -> JEE_11
 * - JEE 12 / JEE Dropper -> JEE_12_DROPPER
 * - NEET 11 -> NEET_11
 * - NEET 12 / NEET Dropper -> NEET_12_DROPPER
 */
export function mapBatchToAitsTrack(params: {
  batchName?: string | null;
  batchSlug?: string | null;
  courseName?: string | null;
  targetExam?: string | null;
}): AitsTrackKey | null {
  const combined = [
    params.batchSlug || "",
    params.batchName || "",
    params.courseName || "",
    params.targetExam || "",
  ]
    .join(" ")
    .toLowerCase();

  if (!combined.trim()) return null;

  const isNeet = combined.includes("neet");
  const isJee = combined.includes("jee");
  const isClass11 = combined.includes("11") || combined.includes("xi");
  const isClass12OrDropper =
    combined.includes("12") ||
    combined.includes("xii") ||
    combined.includes("dropper") ||
    combined.includes("repeater");

  if (isNeet) {
    if (isClass11 && !isClass12OrDropper) return "NEET_11";
    if (isClass12OrDropper) return "NEET_12_DROPPER";
    return "NEET_12_DROPPER";
  }

  if (isJee) {
    if (isClass11 && !isClass12OrDropper) return "JEE_11";
    if (isClass12OrDropper) return "JEE_12_DROPPER";
    return "JEE_12_DROPPER";
  }

  return null;
}

/**
 * Check whether an AITS folder matches a student's enrolled batch/course/track.
 */
export function doesAitsFolderMatchStudent(
  folder: { id: string; trackKey: string; examCategory: string; name?: string },
  studentTracks: Set<AitsTrackKey>,
  assignedFolderIds: Set<string>
): boolean {
  if (assignedFolderIds.has(folder.id)) return true;
  if (folder.trackKey !== "CUSTOM" && studentTracks.has(folder.trackKey as AitsTrackKey)) {
    return true;
  }
  return false;
}
