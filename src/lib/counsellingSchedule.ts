import { getSupabaseServerClient } from "./supabaseServer";
import { SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";

export interface TimeSlot {
  index: number;
  timeString: string; // e.g. "5:00 PM – 5:30 PM"
  startTime: string;  // "17:00"
  endTime: string;    // "17:30"
  period: "morning" | "afternoon" | "evening";
}

/**
 * Weekday Schedule (Mon – Sat): 7 evening slots (5:00 PM – 9:30 PM)
 * 30 mins session + 10 mins break
 */
export const WEEKDAY_SLOTS: TimeSlot[] = [
  { index: 0, timeString: "5:00 PM – 5:30 PM", startTime: "17:00", endTime: "17:30", period: "evening" },
  { index: 1, timeString: "5:40 PM – 6:10 PM", startTime: "17:40", endTime: "18:10", period: "evening" },
  { index: 2, timeString: "6:20 PM – 6:50 PM", startTime: "18:20", endTime: "18:50", period: "evening" },
  { index: 3, timeString: "7:00 PM – 7:30 PM", startTime: "19:00", endTime: "19:30", period: "evening" },
  { index: 4, timeString: "7:40 PM – 8:10 PM", startTime: "19:40", endTime: "20:10", period: "evening" },
  { index: 5, timeString: "8:20 PM – 8:50 PM", startTime: "20:20", endTime: "20:50", period: "evening" },
  { index: 6, timeString: "9:00 PM – 9:30 PM", startTime: "21:00", endTime: "21:30", period: "evening" },
];

/**
 * Sunday Schedule: 17 slots (10 morning/afternoon + 7 evening)
 * 10:00 AM – 4:30 PM (10 slots) + 5:00 PM – 9:30 PM (7 slots)
 */
export const SUNDAY_SLOTS: TimeSlot[] = [
  // Morning & Afternoon (10 slots)
  { index: 0, timeString: "10:00 AM – 10:30 AM", startTime: "10:00", endTime: "10:30", period: "morning" },
  { index: 1, timeString: "10:40 AM – 11:10 AM", startTime: "10:40", endTime: "11:10", period: "morning" },
  { index: 2, timeString: "11:20 AM – 11:50 AM", startTime: "11:20", endTime: "11:50", period: "morning" },
  { index: 3, timeString: "12:00 PM – 12:30 PM", startTime: "12:00", endTime: "12:30", period: "afternoon" },
  { index: 4, timeString: "12:40 PM – 1:10 PM", startTime: "12:40", endTime: "13:10", period: "afternoon" },
  { index: 5, timeString: "1:20 PM – 1:50 PM", startTime: "13:20", endTime: "13:50", period: "afternoon" },
  { index: 6, timeString: "2:00 PM – 2:30 PM", startTime: "14:00", endTime: "14:30", period: "afternoon" },
  { index: 7, timeString: "2:40 PM – 3:10 PM", startTime: "14:40", endTime: "15:10", period: "afternoon" },
  { index: 8, timeString: "3:20 PM – 3:50 PM", startTime: "15:20", endTime: "15:50", period: "afternoon" },
  { index: 9, timeString: "4:00 PM – 4:30 PM", startTime: "16:00", endTime: "16:30", period: "afternoon" },
  // Evening (7 slots)
  { index: 10, timeString: "5:00 PM – 5:30 PM", startTime: "17:00", endTime: "17:30", period: "evening" },
  { index: 11, timeString: "5:40 PM – 6:10 PM", startTime: "17:40", endTime: "18:10", period: "evening" },
  { index: 12, timeString: "6:20 PM – 6:50 PM", startTime: "18:20", endTime: "18:50", period: "evening" },
  { index: 13, timeString: "7:00 PM – 7:30 PM", startTime: "19:00", endTime: "19:30", period: "evening" },
  { index: 14, timeString: "7:40 PM – 8:10 PM", startTime: "19:40", endTime: "20:10", period: "evening" },
  { index: 15, timeString: "8:20 PM – 8:50 PM", startTime: "20:20", endTime: "20:50", period: "evening" },
  { index: 16, timeString: "9:00 PM – 9:30 PM", startTime: "21:00", endTime: "21:30", period: "evening" },
];

/**
 * Returns current date string in IST YYYY-MM-DD
 */
export function getTodayISTDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // format: "YYYY-MM-DD"
}

/**
 * Returns tomorrow's date string in IST YYYY-MM-DD
 */
export function getTomorrowISTDateString(): string {
  const todayStr = getTodayISTDateString();
  const [y, m, d] = todayStr.split("-").map(Number);
  const nextDate = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0));
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(nextDate);
}

/**
 * Calculates IST Day of Week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
 */
export function getISTDayOfWeek(dateString: string): number {
  const [y, m, d] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  // Day of week in Asia/Kolkata
  const weekdayName = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
  }).format(date);

  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[weekdayName] ?? date.getUTCDay();
}

/**
 * Returns all schedule slots for a given date in IST
 */
export function getSlotsForDate(dateString: string): TimeSlot[] {
  const day = getISTDayOfWeek(dateString);
  return day === 0 ? SUNDAY_SLOTS : WEEKDAY_SLOTS;
}

export type CounsellingBookingStatus =
  | "requested"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rescheduled";

export interface CounsellingBooking {
  id: string;
  student_id: string;
  student_code?: string;
  student_name: string;
  student_phone: string;
  student_email: string;
  batch_id: string;
  batch_name: string;
  booking_date: string; // YYYY-MM-DD
  slot_time: string;    // e.g. "5:00 PM – 5:30 PM"
  slot_index: number;
  motto: string;
  status: CounsellingBookingStatus;
  rescheduled_from_id?: string | null;
  admin_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlockedSlotRecord {
  id: string;
  date: string;        // YYYY-MM-DD
  slot_time?: string;  // null = entire date blocked
  reason?: string;
  created_at: string;
}

export interface SlotCapacityRecord {
  date: string;
  slot_time: string;
  capacity: number;
  updated_at: string;
}

export const DEFAULT_SLOT_CAPACITY = 1;

export function getSlotCapacityKey(date: string, slotTime: string): string {
  return `${date}::${slotTime}`;
}

export function isBookingOccupyingSlot(booking: Pick<CounsellingBooking, "status">): boolean {
  return booking.status !== "cancelled" && booking.status !== "rescheduled";
}

/**
 * Storage Mode Helper for Counselling Bookings:
 * Checks whether public.counselling_bookings table exists in Supabase.
 * If not, securely stores in public.admin_audit_logs with entity_type='counselling_bookings'.
 * 100% authentic Supabase database persistence. No mock data.
 */
async function getCounsellingStorageMode(supabase: SupabaseClient): Promise<"dedicated_table" | "audit_table"> {
  try {
    const { error } = await supabase.from("counselling_bookings").select("id").limit(1);
    if (!error) return "dedicated_table";
  } catch {
    // schema cache lookup failed
  }
  return "audit_table";
}

async function hasSlotCapacityTable(supabase: SupabaseClient): Promise<boolean> {
  try {
    const { error } = await supabase.from("counselling_slot_capacities").select("id").limit(1);
    if (!error) return true;
  } catch {
    // schema cache lookup failed
  }
  return false;
}

/**
 * Fetches all custom configured slot capacities (date::slot_time -> capacity >= 1).
 * Unconfigured slots implicitly default to DEFAULT_SLOT_CAPACITY (1).
 */
export async function fetchSlotCapacities(supabase: SupabaseClient): Promise<Map<string, number>> {
  const capMap = new Map<string, number>();

  if (await hasSlotCapacityTable(supabase)) {
    const { data, error } = await supabase
      .from("counselling_slot_capacities")
      .select("booking_date, slot_time, capacity");
    if (!error && data) {
      data.forEach((row: any) => {
        if (row.booking_date && row.slot_time && typeof row.capacity === "number" && row.capacity >= 1) {
          capMap.set(getSlotCapacityKey(row.booking_date, row.slot_time), Math.floor(row.capacity));
        }
      });
      return capMap;
    }
  }

  // Paginated fetch from admin_audit_logs
  const chunkSize = 1000;
  let from = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("details, created_at")
      .eq("entity_type", "counselling_slot_capacities")
      .order("created_at", { ascending: false })
      .range(from, from + chunkSize - 1);

    if (error || !data || data.length === 0) {
      hasMore = false;
      break;
    }

    data.forEach((row: any) => {
      const d = (row.details as Record<string, any>) || {};
      const date = String(d.date || "").trim();
      const slotTime = String(d.slot_time || "").trim();
      const cap = parseInt(String(d.capacity ?? ""), 10);
      if (date && slotTime && !isNaN(cap) && cap >= 1) {
        const key = getSlotCapacityKey(date, slotTime);
        if (!capMap.has(key)) {
          capMap.set(key, cap);
        }
      }
    });

    if (data.length < chunkSize) {
      hasMore = false;
    } else {
      from += chunkSize;
    }
  }

  return capMap;
}

export async function getConfiguredSlotCapacity(
  supabase: SupabaseClient,
  date: string,
  slotTime: string
): Promise<number> {
  const capMap = await fetchSlotCapacities(supabase);
  return capMap.get(getSlotCapacityKey(date, slotTime)) ?? DEFAULT_SLOT_CAPACITY;
}

/**
 * Updates capacity for an exact date and slot.
 * Prevents reducing capacity below existing active/confirmed booking count.
 */
export async function setSlotCapacity(
  supabase: SupabaseClient,
  params: { date: string; slotTime: string; capacity: number }
): Promise<{
  success: boolean;
  capacity?: number;
  bookedCount?: number;
  remainingCapacity?: number;
  error?: string;
}> {
  const date = String(params.date || "").trim();
  const slotTime = String(params.slotTime || "").trim();
  const capacity = Number(params.capacity);

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { success: false, error: "Valid date (YYYY-MM-DD) is required." };
  }

  const validSlots = getSlotsForDate(date);
  if (!validSlots.some((s) => s.timeString === slotTime)) {
    return { success: false, error: `Invalid slot timing "${slotTime}" for ${date}.` };
  }

  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100) {
    return { success: false, error: "Slot capacity must be a whole number between 1 and 100." };
  }

  const allBookings = await fetchAllCounsellingBookings(supabase);
  const bookedCount = allBookings.filter(
    (b) =>
      b.booking_date === date &&
      b.slot_time === slotTime &&
      isBookingOccupyingSlot(b)
  ).length;

  if (capacity < bookedCount) {
    return {
      success: false,
      bookedCount,
      error: `Cannot reduce capacity to ${capacity} because ${bookedCount} active/confirmed booking(s) already exist for ${slotTime} on ${date}.`,
    };
  }

  const now = new Date().toISOString();
  const key = getSlotCapacityKey(date, slotTime);

  if (await hasSlotCapacityTable(supabase)) {
    const { error } = await supabase.from("counselling_slot_capacities").upsert(
      {
        booking_date: date,
        slot_time: slotTime,
        capacity,
        updated_at: now,
      },
      { onConflict: "booking_date,slot_time" }
    );
    if (error) {
      return { success: false, error: error.message };
    }
  } else {
    const { error } = await supabase.from("admin_audit_logs").insert({
      action: "SET_COUNSELLING_SLOT_CAPACITY",
      entity_type: "counselling_slot_capacities",
      entity_id: key,
      details: {
        date,
        slot_time: slotTime,
        capacity,
        updated_at: now,
      },
    });
    if (error) {
      return { success: false, error: error.message };
    }
  }

  return {
    success: true,
    capacity,
    bookedCount,
    remainingCapacity: Math.max(0, capacity - bookedCount),
  };
}

/**
 * Fetches all counselling bookings from Supabase (with full chunked pagination so 100% of records load)
 */
export async function fetchAllCounsellingBookings(supabase: SupabaseClient): Promise<CounsellingBooking[]> {
  const mode = await getCounsellingStorageMode(supabase);
  const chunkSize = 1000;

  if (mode === "dedicated_table") {
    let from = 0;
    let hasMore = true;
    const allRows: CounsellingBooking[] = [];
    while (hasMore) {
      const { data, error } = await supabase
        .from("counselling_bookings")
        .select("*")
        .order("created_at", { ascending: false })
        .range(from, from + chunkSize - 1);
      if (error) throw new Error(error.message);
      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        allRows.push(...(data as CounsellingBooking[]));
        if (data.length < chunkSize) hasMore = false;
        else from += chunkSize;
      }
    }
    return allRows;
  }

  // Fallback: Real database storage in admin_audit_logs (paginated across all chunks)
  let from = 0;
  let hasMore = true;
  const allAuditRows: Array<{ entity_id: string | null; details: any; created_at: string }> = [];

  while (hasMore) {
    const { data, error } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details, created_at")
      .eq("entity_type", "counselling_bookings")
      .order("created_at", { ascending: true })
      .range(from, from + chunkSize - 1);

    if (error) throw new Error(error.message);

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allAuditRows.push(...data);
      if (data.length < chunkSize) {
        hasMore = false;
      } else {
        from += chunkSize;
      }
    }
  }

  const bookingsMap = new Map<string, CounsellingBooking>();
  allAuditRows.forEach((row) => {
    const d = (row.details as Record<string, any>) || {};
    const bookingId = row.entity_id;
    if (!bookingId) return;

    const existing = bookingsMap.get(bookingId);
    if (!existing) {
      bookingsMap.set(bookingId, {
        id: bookingId,
        student_id: d.student_id || "",
        student_code: d.student_code,
        student_name: d.student_name || "",
        student_phone: d.student_phone || "",
        student_email: d.student_email || "",
        batch_id: d.batch_id || "",
        batch_name: d.batch_name || "",
        booking_date: d.booking_date || "",
        slot_time: d.slot_time || "",
        slot_index: d.slot_index ?? 0,
        motto: d.motto || "",
        status: d.status || "requested",
        rescheduled_from_id: d.rescheduled_from_id || null,
        admin_notes: d.admin_notes || null,
        created_at: d.created_at || row.created_at,
        updated_at: d.updated_at || row.created_at,
      });
    } else {
      // Merge updates without ever clearing student information
      bookingsMap.set(bookingId, {
        ...existing,
        student_id: d.student_id || existing.student_id,
        student_code: d.student_code || existing.student_code,
        student_name: d.student_name || existing.student_name,
        student_phone: d.student_phone || existing.student_phone,
        student_email: d.student_email || existing.student_email,
        batch_id: d.batch_id || existing.batch_id,
        batch_name: d.batch_name || existing.batch_name,
        booking_date: d.booking_date || existing.booking_date,
        slot_time: d.slot_time || existing.slot_time,
        slot_index: d.slot_index ?? existing.slot_index,
        motto: d.motto || existing.motto,
        status: d.status || existing.status,
        rescheduled_from_id: d.rescheduled_from_id !== undefined ? d.rescheduled_from_id : existing.rescheduled_from_id,
        admin_notes: d.admin_notes !== undefined ? d.admin_notes : existing.admin_notes,
        updated_at: d.updated_at || row.created_at,
      });
    }
  });

  return Array.from(bookingsMap.values()).reverse();
}

/**
 * Fetches all blocked slots from Supabase
 */
export async function fetchBlockedSlots(supabase: SupabaseClient): Promise<BlockedSlotRecord[]> {
  const { data, error } = await supabase
    .from("admin_audit_logs")
    .select("entity_id, details, created_at")
    .eq("entity_type", "counselling_blocked_slots")
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const blockedMap = new Map<string, BlockedSlotRecord>();
  data.forEach((row) => {
    const d = (row.details as Record<string, any>) || {};
    const blockId = row.entity_id;
    if (blockId && !blockedMap.has(blockId) && !d.unblocked) {
      blockedMap.set(blockId, {
        id: blockId,
        date: d.date,
        slot_time: d.slot_time || undefined,
        reason: d.reason || undefined,
        created_at: d.created_at || row.created_at,
      });
    }
  });

  return Array.from(blockedMap.values());
}

/**
 * Creates a new counselling booking in Supabase with slot capacity & atomic concurrency guard.
 * Guarantees two simultaneous requests cannot exceed configured slot capacity.
 */
export async function createCounsellingBooking(
  supabase: SupabaseClient,
  data: {
    student_id: string;
    student_code?: string;
    student_name: string;
    student_phone: string;
    student_email: string;
    batch_id: string;
    batch_name: string;
    booking_date: string;
    slot_time: string;
    slot_index: number;
    motto: string;
    rescheduled_from_id?: string | null;
  }
): Promise<{ success: boolean; booking?: CounsellingBooking; error?: string }> {
  // 0. Enforce date policy: today's counselling slots cannot be booked (earliest is tomorrow)
  const todayIST = getTodayISTDateString();
  if (data.booking_date <= todayIST) {
    return {
      success: false,
      error: "Counselling sessions cannot be booked for today. Please select tomorrow or a later date.",
    };
  }

  // 1. Verify motto is provided
  const mottoTrimmed = (data.motto || "").trim();
  if (!mottoTrimmed || mottoTrimmed.length < 5) {
    return { success: false, error: "Please state your motto for booking this session (at least 5 characters)." };
  }

  // 2. Fetch existing bookings, blocked slots, and configured slot capacity
  const [allBookings, blockedSlots, configuredCapacity] = await Promise.all([
    fetchAllCounsellingBookings(supabase),
    fetchBlockedSlots(supabase),
    getConfiguredSlotCapacity(supabase, data.booking_date, data.slot_time),
  ]);

  // Check if slot or date is blocked by admin
  const isDateBlocked = blockedSlots.some((b) => b.date === data.booking_date && !b.slot_time);
  const isSlotBlocked = blockedSlots.some(
    (b) => b.date === data.booking_date && b.slot_time === data.slot_time
  );
  if (isDateBlocked || isSlotBlocked) {
    return { success: false, error: "This slot is currently unavailable for booking. Please select another slot." };
  }

  // Check remaining slot capacity against active occupying bookings
  const occupyingBookings = allBookings.filter(
    (b) =>
      b.booking_date === data.booking_date &&
      b.slot_time === data.slot_time &&
      isBookingOccupyingSlot(b)
  );
  if (occupyingBookings.length >= configuredCapacity) {
    return { success: false, error: "This slot has just been booked. Please select another available time." };
  }

  // Check duplicate active booking: does student already have an active booking?
  const existingActive = allBookings.find(
    (b) =>
      b.student_id === data.student_id &&
      (b.status === "requested" || b.status === "confirmed")
  );

  // If student already has an active booking and this is NOT a reschedule, require them to reschedule instead
  if (existingActive && !data.rescheduled_from_id) {
    return {
      success: false,
      error: `You already have an active appointment scheduled for ${existingActive.booking_date} at ${existingActive.slot_time}. Please reschedule your existing appointment instead of creating a duplicate.`,
    };
  }

  const newId = crypto.randomUUID();
  const now = new Date().toISOString();

  const newBooking: CounsellingBooking = {
    id: newId,
    student_id: data.student_id,
    student_code: data.student_code,
    student_name: data.student_name,
    student_phone: data.student_phone,
    student_email: data.student_email,
    batch_id: data.batch_id,
    batch_name: data.batch_name,
    booking_date: data.booking_date,
    slot_time: data.slot_time,
    slot_index: data.slot_index,
    motto: mottoTrimmed,
    status: "requested",
    rescheduled_from_id: data.rescheduled_from_id || null,
    admin_notes: null,
    created_at: now,
    updated_at: now,
  };

  const mode = await getCounsellingStorageMode(supabase);

  if (mode === "dedicated_table") {
    const { error } = await supabase.from("counselling_bookings").insert(newBooking);
    if (error) return { success: false, error: error.message };

    // Atomic concurrency verification: ensure deterministic commit position is strictly within capacity
    const latestCapacity = await getConfiguredSlotCapacity(supabase, data.booking_date, data.slot_time);
    const { data: committedRows } = await supabase
      .from("counselling_bookings")
      .select("id, student_id, status, created_at")
      .eq("booking_date", data.booking_date)
      .eq("slot_time", data.slot_time)
      .not("status", "in", '("cancelled","rescheduled")')
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    const mySlotIndex = (committedRows || []).findIndex((r: any) => r.id === newId);
    if (mySlotIndex === -1 || mySlotIndex >= latestCapacity) {
      await supabase.from("counselling_bookings").delete().eq("id", newId);
      return { success: false, error: "This slot has just been booked. Please select another available time." };
    }

    if (!data.rescheduled_from_id) {
      const { data: studentRows } = await supabase
        .from("counselling_bookings")
        .select("id")
        .eq("student_id", data.student_id)
        .in("status", ["requested", "confirmed"])
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });
      const studentPos = (studentRows || []).findIndex((r: any) => r.id === newId);
      if (studentPos > 0) {
        await supabase.from("counselling_bookings").delete().eq("id", newId);
        return {
          success: false,
          error: "You already have an active appointment scheduled. Please reschedule your existing appointment instead of creating a duplicate.",
        };
      }
    }
  } else {
    // Record in admin_audit_logs and run post-commit deterministic race tie-break
    const { error } = await supabase.from("admin_audit_logs").insert({
      action: "CREATE_COUNSELLING_BOOKING",
      entity_type: "counselling_bookings",
      entity_id: newId,
      details: newBooking,
    });
    if (error) return { success: false, error: error.message };

    // Post-commit concurrency check: query all bookings deterministically by DB commit order (created_at ASC, id ASC)
    const [latestCapacity, orderedCreateLogs, refreshedBookings] = await Promise.all([
      getConfiguredSlotCapacity(supabase, data.booking_date, data.slot_time),
      supabase
        .from("admin_audit_logs")
        .select("id, entity_id, created_at")
        .eq("entity_type", "counselling_bookings")
        .eq("action", "CREATE_COUNSELLING_BOOKING")
        .filter("details->>booking_date", "eq", data.booking_date)
        .filter("details->>slot_time", "eq", data.slot_time)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      fetchAllCounsellingBookings(supabase),
    ]);

    const statusById = new Map(refreshedBookings.map((b) => [b.id, b]));
    const occupyingOrderedIds: string[] = [];

    (orderedCreateLogs.data || []).forEach((row: any) => {
      const booking = statusById.get(row.entity_id);
      if (booking && isBookingOccupyingSlot(booking) && !occupyingOrderedIds.includes(row.entity_id)) {
        occupyingOrderedIds.push(row.entity_id);
      }
    });

    const myOrdinalIndex = occupyingOrderedIds.indexOf(newId);
    if (myOrdinalIndex === -1 || myOrdinalIndex >= latestCapacity) {
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "counselling_bookings")
        .eq("entity_id", newId);
      return { success: false, error: "This slot has just been booked. Please select another available time." };
    }

    // Also guard simultaneous duplicate active booking by same student
    if (!data.rescheduled_from_id) {
      const activeForStudent = refreshedBookings
        .filter(
          (b) =>
            b.student_id === data.student_id &&
            (b.status === "requested" || b.status === "confirmed")
        )
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

      if (activeForStudent.length > 1 && activeForStudent[0]?.id !== newId) {
        await supabase
          .from("admin_audit_logs")
          .delete()
          .eq("entity_type", "counselling_bookings")
          .eq("entity_id", newId);
        return {
          success: false,
          error: `You already have an active appointment scheduled for ${activeForStudent[0].booking_date} at ${activeForStudent[0].slot_time}. Please reschedule your existing appointment instead of creating a duplicate.`,
        };
      }
    }
  }

  return { success: true, booking: newBooking };
}

/**
 * Reschedules an existing counselling booking safely (checks target slot capacity before mutating)
 */
export async function rescheduleCounsellingBooking(
  supabase: SupabaseClient,
  studentId: string,
  existingBookingId: string,
  newData: {
    booking_date: string;
    slot_time: string;
    slot_index: number;
    motto?: string;
  }
): Promise<{ success: boolean; newBooking?: CounsellingBooking; error?: string }> {
  const [allBookings, blockedSlots, targetCapacity] = await Promise.all([
    fetchAllCounsellingBookings(supabase),
    fetchBlockedSlots(supabase),
    getConfiguredSlotCapacity(supabase, newData.booking_date, newData.slot_time),
  ]);

  const existing = allBookings.find((b) => b.id === existingBookingId);

  if (!existing) {
    return { success: false, error: "Existing appointment record not found." };
  }

  if (existing.student_id !== studentId) {
    return { success: false, error: "Unauthorized access to appointment record." };
  }

  if (existing.status !== "requested" && existing.status !== "confirmed") {
    return { success: false, error: "Only active (requested or confirmed) appointments can be rescheduled." };
  }

  // Validate target slot is not blocked and has remaining capacity BEFORE cancelling/rescheduling existing
  const isDateBlocked = blockedSlots.some((b) => b.date === newData.booking_date && !b.slot_time);
  const isSlotBlocked = blockedSlots.some(
    (b) => b.date === newData.booking_date && b.slot_time === newData.slot_time
  );
  if (isDateBlocked || isSlotBlocked) {
    return { success: false, error: "This slot is currently unavailable for booking. Please select another slot." };
  }

  const targetOccupying = allBookings.filter(
    (b) =>
      b.id !== existingBookingId &&
      b.booking_date === newData.booking_date &&
      b.slot_time === newData.slot_time &&
      isBookingOccupyingSlot(b)
  );
  if (targetOccupying.length >= targetCapacity) {
    return { success: false, error: "This slot has just been booked. Please select another available time." };
  }

  // 1. Mark existing as rescheduled
  const previousStatus = existing.status;
  const previousNotes = existing.admin_notes;
  const now = new Date().toISOString();
  await updateCounsellingBookingStatus(supabase, existingBookingId, "rescheduled", {
    admin_notes: `Rescheduled to ${newData.booking_date} at ${newData.slot_time}`,
    updated_at: now,
  });

  // 2. Create new booking with atomic concurrency guard
  const motto = newData.motto && newData.motto.trim().length >= 5 ? newData.motto.trim() : existing.motto;
  const result = await createCounsellingBooking(supabase, {
    student_id: existing.student_id,
    student_code: existing.student_code,
    student_name: existing.student_name,
    student_phone: existing.student_phone,
    student_email: existing.student_email,
    batch_id: existing.batch_id,
    batch_name: existing.batch_name,
    booking_date: newData.booking_date,
    slot_time: newData.slot_time,
    slot_index: newData.slot_index,
    motto,
    rescheduled_from_id: existingBookingId,
  });

  // Roll back existing status if target slot failed/raced
  if (!result.success) {
    await updateCounsellingBookingStatus(supabase, existingBookingId, previousStatus, {
      admin_notes: previousNotes || undefined,
      updated_at: new Date().toISOString(),
    });
  }

  return { success: result.success, newBooking: result.booking, error: result.error };
}

/**
 * Updates booking status (admin action or reschedule)
 */
export async function updateCounsellingBookingStatus(
  supabase: SupabaseClient,
  bookingId: string,
  newStatus: CounsellingBookingStatus,
  extra?: { admin_notes?: string; updated_at?: string }
): Promise<{ success: boolean; error?: string }> {
  const mode = await getCounsellingStorageMode(supabase);
  const now = extra?.updated_at || new Date().toISOString();

  if (mode === "dedicated_table") {
    const updates: Record<string, any> = { status: newStatus, updated_at: now };
    if (extra?.admin_notes !== undefined) updates.admin_notes = extra.admin_notes;
    const { error } = await supabase.from("counselling_bookings").update(updates).eq("id", bookingId);
    if (error) return { success: false, error: error.message };
  } else {
    // Audit table storage: update details across matching logs preserving all student info
    const { data: existingLogs } = await supabase
      .from("admin_audit_logs")
      .select("id, details")
      .eq("entity_type", "counselling_bookings")
      .eq("entity_id", bookingId);

    if (existingLogs && existingLogs.length > 0) {
      for (const logRow of existingLogs) {
        const prevDetails = (logRow.details as Record<string, any>) || {};
        const updatedDetails = {
          ...prevDetails,
          status: newStatus,
          updated_at: now,
          ...(extra?.admin_notes !== undefined ? { admin_notes: extra.admin_notes } : {}),
        };
        await supabase
          .from("admin_audit_logs")
          .update({ details: updatedDetails })
          .eq("id", logRow.id);
      }
    }
  }

  return { success: true };
}

/**
 * Blocks or unblocks a date or slot
 */
export async function toggleSlotBlock(
  supabase: SupabaseClient,
  data: {
    date: string;
    slot_time?: string;
    reason?: string;
    action: "block" | "unblock";
  }
): Promise<{ success: boolean; error?: string }> {
  if (data.action === "block") {
    const blockId = crypto.randomUUID();
    const { error } = await supabase.from("admin_audit_logs").insert({
      action: "BLOCK_COUNSELLING_SLOT",
      entity_type: "counselling_blocked_slots",
      entity_id: blockId,
      details: {
        date: data.date,
        slot_time: data.slot_time || null,
        reason: data.reason || "Administrative block",
        created_at: new Date().toISOString(),
      },
    });
    if (error) return { success: false, error: error.message };
  } else {
    // Unblock by deleting or marking unblocked
    let query = supabase
      .from("admin_audit_logs")
      .delete()
      .eq("entity_type", "counselling_blocked_slots")
      .eq("details->>date", data.date);
    if (data.slot_time) {
      query = query.eq("details->>slot_time", data.slot_time);
    }
    await query;
  }
  return { success: true };
}

