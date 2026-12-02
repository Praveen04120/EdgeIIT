/**
 * Authoritative Exam Timer Synchronization Utilities
 * --------------------------------------------------
 * Remaining time is always derived server-side from:
 *   deadlineMs = startedAtMs + durationMinutes * 60 * 1000
 *   remainingSeconds = max(0, floor((deadlineMs - nowMs) / 1000))
 *
 * Guarantees that admin duration edits apply seamlessly to ongoing attempts
 * without restarting the timer or altering elapsed time.
 */

export interface AuthoritativeExamTiming {
  startedAt: string;
  deadlineAt: string;
  deadlineMs: number;
  durationMinutes: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  isExpired: boolean;
}

export function computeAuthoritativeTiming(params: {
  startedAt: string;
  durationMinutes: number;
  nowMs?: number;
}): AuthoritativeExamTiming {
  const nowMs = params.nowMs ?? Date.now();
  const parsedStart = new Date(params.startedAt).getTime();
  const startedMs = Number.isFinite(parsedStart) ? parsedStart : nowMs;
  const durationMinutes = Math.max(1, Math.round(Number(params.durationMinutes) || 180));
  const durationMs = durationMinutes * 60 * 1000;
  const deadlineMs = startedMs + durationMs;
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - startedMs) / 1000));
  const remainingSeconds = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));

  return {
    startedAt: new Date(startedMs).toISOString(),
    deadlineAt: new Date(deadlineMs).toISOString(),
    deadlineMs,
    durationMinutes,
    elapsedSeconds,
    remainingSeconds,
    isExpired: nowMs >= deadlineMs,
  };
}
