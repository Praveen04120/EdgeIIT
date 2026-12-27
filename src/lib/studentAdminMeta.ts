import { SupabaseClient } from "@supabase/supabase-js";

export const MANUAL_PAYMENT_ENTITY = "student_manual_payment_amount";
export const REASON_FOR_BUYING_ENTITY = "student_reason_for_buying";
export const STUDENT_SESSION_VERSION_ENTITY = "student_session_versions";
export const STUDENT_SUSPENSION_REASON_ENTITY = "student_suspension_reasons";

export type StudentSuspensionReason = "pending_payment" | "refund" | "admin_suspended" | null;
export type CanonicalPaymentStatus = "verified" | "pending" | "refunded" | "partial";

export function normalizePaymentStatus(raw?: string | null): CanonicalPaymentStatus {
  const clean = String(raw || "").trim().toLowerCase();
  if (clean === "verified" || clean === "paid" || clean === "completed") return "verified";
  if (clean === "partial" || clean === "partial_payment") return "partial";
  if (clean === "refund" || clean === "refunded" || clean === "rejected" || clean === "cancelled") {
    return "refunded";
  }
  return "pending";
}

export function isPaymentStatusSuspending(status: CanonicalPaymentStatus): boolean {
  return status === "pending" || status === "refunded";
}

export interface StudentPaymentSummary {
  razorpay_amount_paid: number | null;
  razorpay_payment_count: number;
  razorpay_payment_ids: string[];
  manual_amount_paid: number | null;
  manual_amount_updated_at: string | null;
  amount_paid_display: number | null;
  amount_paid_source: "razorpay" | "manual" | "none";
}

async function fetchAuditEntityLatestMap(
  supabase: SupabaseClient,
  entityType: string
): Promise<Map<string, { details: Record<string, any>; created_at: string }>> {
  const map = new Map<string, { details: Record<string, any>; created_at: string }>();
  const chunkSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details, created_at")
      .eq("entity_type", entityType)
      .order("created_at", { ascending: false })
      .range(from, from + chunkSize - 1);

    if (error || !data || data.length === 0) break;

    for (const row of data) {
      if (row.entity_id && !map.has(row.entity_id)) {
        map.set(row.entity_id, {
          details: (row.details as Record<string, any>) || {},
          created_at: row.created_at,
        });
      }
    }

    if (data.length < chunkSize) break;
    from += chunkSize;
  }

  return map;
}

/**
 * Fetches all verified Razorpay payment amounts (summed per student across deduplicated
 * verified captures) alongside separate admin-entered manual payment amounts.
 * Never counts failed, order-only, or unverified payment logs.
 */
export async function getStudentPaymentSummaries(
  supabase: SupabaseClient,
  students: Array<{ id: string; student_id: string }>
): Promise<Map<string, StudentPaymentSummary>> {
  const result = new Map<string, StudentPaymentSummary>();
  if (students.length === 0) return result;

  const [verifiedLogsRes, enrollLogsRes, manualMap] = await Promise.all([
    supabase
      .from("admin_audit_logs")
      .select("entity_id, action, details, created_at")
      .eq("entity_type", "payments")
      .in("action", ["RAZORPAY_PAYMENT_VERIFIED", "ZERO_PAYMENT_PURCHASE_COMPLETED"]),
    supabase
      .from("admin_audit_logs")
      .select("entity_id, details, created_at")
      .eq("entity_type", "students")
      .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT"),
    fetchAuditEntityLatestMap(supabase, MANUAL_PAYMENT_ENTITY),
  ]);

  // Index verified/zero-payment transactions by payment_id
  const verifiedByPaymentId = new Map<string, number>();
  for (const row of verifiedLogsRes.data || []) {
    const d = (row.details as Record<string, any>) || {};
    const pid = String(d.payment_id || row.entity_id || "").trim();
    if (!pid) continue;

    let amountInr: number | null = null;
    if (typeof d.amount_inr === "number" && Number.isFinite(d.amount_inr)) {
      amountInr = d.amount_inr;
    } else if (typeof d.amount_paise === "number" && Number.isFinite(d.amount_paise)) {
      amountInr = d.amount_paise / 100;
    } else if (row.action === "ZERO_PAYMENT_PURCHASE_COMPLETED") {
      amountInr = 0;
    }

    if (amountInr !== null && amountInr >= 0) {
      if (!verifiedByPaymentId.has(pid)) {
        verifiedByPaymentId.set(pid, Math.round(amountInr * 100) / 100);
      }
    }
  }

  // Group linked verified payment IDs by student DB UUID and student_id code
  const enrollRows = enrollLogsRes.data || [];

  for (const student of students) {
    const seenPaymentIds = new Set<string>();
    let razorpayTotal = 0;

    for (const row of enrollRows) {
      // Strictly match immutable student UUID so recycled EDGE-YYYY-XXXX codes
      // from deleted historical test accounts can never attach to live students.
      if (row.entity_id !== student.id) continue;

      const d = (row.details as Record<string, any>) || {};
      const pid = String(d.payment_id || "").trim();
      if (!pid || seenPaymentIds.has(pid)) continue;
      if (!verifiedByPaymentId.has(pid)) continue;

      seenPaymentIds.add(pid);
      razorpayTotal += verifiedByPaymentId.get(pid) || 0;
    }

    const razorpayCount = seenPaymentIds.size;
    const roundedRazorpay =
      razorpayCount > 0 ? Math.round(razorpayTotal * 100) / 100 : null;

    const manualEntry = manualMap.get(student.id);
    const manualRaw = manualEntry?.details?.manual_amount_paid;
    const manualAmount =
      typeof manualRaw === "number" && Number.isFinite(manualRaw) && manualRaw >= 0
        ? Math.round(manualRaw * 100) / 100
        : null;

    // Administrative editable Amount Paid takes display precedence when explicitly saved,
    // while keeping verified Razorpay transaction records strictly preserved separately.
    const amountDisplay = manualAmount !== null ? manualAmount : roundedRazorpay;
    const source: "razorpay" | "manual" | "none" =
      manualAmount !== null ? "manual" : roundedRazorpay !== null ? "razorpay" : "none";

    result.set(student.id, {
      razorpay_amount_paid: roundedRazorpay,
      razorpay_payment_count: razorpayCount,
      razorpay_payment_ids: Array.from(seenPaymentIds),
      manual_amount_paid: manualAmount,
      manual_amount_updated_at: manualEntry?.details?.updated_at || manualEntry?.created_at || null,
      amount_paid_display: amountDisplay,
      amount_paid_source: source,
    });
  }

  return result;
}

/**
 * Sets or clears a manual INR payment amount for a student without altering any Razorpay transaction.
 */
export async function setStudentManualAmount(
  supabase: SupabaseClient,
  studentId: string,
  amount: number | null
): Promise<{ success: boolean; manualAmount?: number | null; error?: string }> {
  if (amount !== null) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
      return { success: false, error: "Manual amount paid must be a valid non-negative INR number." };
    }
    if (amount > 10_000_000) {
      return { success: false, error: "Manual amount exceeds permitted limit." };
    }
  }

  const rounded = amount === null ? null : Math.round(amount * 100) / 100;
  const now = new Date().toISOString();

  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "SET_MANUAL_PAYMENT_AMOUNT",
    entity_type: MANUAL_PAYMENT_ENTITY,
    entity_id: studentId,
    details: {
      student_id: studentId,
      manual_amount_paid: rounded,
      updated_at: now,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, manualAmount: rounded };
}

export async function getStudentReasonsMap(
  supabase: SupabaseClient
): Promise<Map<string, { reason: string; updated_at: string }>> {
  const rawMap = await fetchAuditEntityLatestMap(supabase, REASON_FOR_BUYING_ENTITY);
  const out = new Map<string, { reason: string; updated_at: string }>();
  for (const [sid, entry] of rawMap.entries()) {
    const r = typeof entry.details.reason === "string" ? entry.details.reason : "";
    if (r) {
      out.set(sid, {
        reason: r,
        updated_at: String(entry.details.updated_at || entry.created_at),
      });
    }
  }
  return out;
}

export async function getStudentReasonById(
  supabase: SupabaseClient,
  studentDbId: string
): Promise<{ reason: string; updated_at: string | null }> {
  const { data } = await supabase
    .from("admin_audit_logs")
    .select("details, created_at")
    .eq("entity_type", REASON_FOR_BUYING_ENTITY)
    .eq("entity_id", studentDbId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!data || !data.details) {
    return { reason: "", updated_at: null };
  }
  const d = data.details as Record<string, any>;
  return {
    reason: typeof d.reason === "string" ? d.reason : "",
    updated_at: typeof d.updated_at === "string" ? d.updated_at : data.created_at,
  };
}

export async function setStudentReasonForBuying(
  supabase: SupabaseClient,
  studentDbId: string,
  reason: string
): Promise<{ success: boolean; reason?: string; updatedAt?: string; error?: string }> {
  const clean = String(reason || "").trim();
  if (clean.length > 5000) {
    return { success: false, error: "Reason for buying cannot exceed 5,000 characters." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("admin_audit_logs").insert({
    action: "SET_REASON_FOR_BUYING",
    entity_type: REASON_FOR_BUYING_ENTITY,
    entity_id: studentDbId,
    details: {
      student_id: studentDbId,
      reason: clean,
      updated_at: now,
    },
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, reason: clean, updatedAt: now };
}

export async function getStudentSessionVersion(
  supabase: SupabaseClient,
  studentDbId: string
): Promise<number> {
  try {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("details")
      .eq("entity_type", STUDENT_SESSION_VERSION_ENTITY)
      .eq("entity_id", studentDbId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data || !data.details) return 1;
    const v = (data.details as Record<string, any>).session_version;
    return typeof v === "number" && Number.isFinite(v) && v >= 1 ? Math.floor(v) : 1;
  } catch {
    return 1;
  }
}

export async function bumpStudentSessionVersion(
  supabase: SupabaseClient,
  studentDbId: string,
  reason: string
): Promise<number> {
  const current = await getStudentSessionVersion(supabase, studentDbId);
  const next = current + 1;
  await supabase.from("admin_audit_logs").insert({
    action: "REVOKE_STUDENT_SESSIONS",
    entity_type: STUDENT_SESSION_VERSION_ENTITY,
    entity_id: studentDbId,
    details: {
      student_id: studentDbId,
      session_version: next,
      reason,
      revoked_at: new Date().toISOString(),
    },
  });
  return next;
}

export async function getStudentSuspensionReason(
  supabase: SupabaseClient,
  studentDbId: string
): Promise<StudentSuspensionReason> {
  try {
    const { data } = await supabase
      .from("admin_audit_logs")
      .select("details")
      .eq("entity_type", STUDENT_SUSPENSION_REASON_ENTITY)
      .eq("entity_id", studentDbId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const r = (data?.details as Record<string, any> | undefined)?.reason;
    if (r === "pending_payment" || r === "refund" || r === "admin_suspended") return r;
    return null;
  } catch {
    return null;
  }
}

export async function setStudentSuspensionReason(
  supabase: SupabaseClient,
  studentDbId: string,
  reason: StudentSuspensionReason
): Promise<void> {
  await supabase.from("admin_audit_logs").insert({
    action: "SET_STUDENT_SUSPENSION_REASON",
    entity_type: STUDENT_SUSPENSION_REASON_ENTITY,
    entity_id: studentDbId,
    details: {
      student_id: studentDbId,
      reason,
      updated_at: new Date().toISOString(),
    },
  });
}
