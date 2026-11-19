import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  fetchAllCounsellingBookings,
  fetchBlockedSlots,
  updateCounsellingBookingStatus,
  toggleSlotBlock,
  CounsellingBookingStatus,
  getSlotsForDate,
  getISTDayOfWeek,
  getTodayISTDateString,
} from "@/lib/counsellingSchedule";

function isValidCalendlyUrl(url: string): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname === "calendly.com" || parsed.hostname.endsWith(".calendly.com");
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Counselling Links." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    // 1. Fetch batches
    const { data: batches, error } = await supabase
      .from("batches")
      .select(
        `
        id,
        name,
        academic_year,
        calendly_link,
        is_active,
        courses (
          id,
          code,
          name,
          exam_category
        ),
        student_enrollments (
          id,
          status
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const STANDARD_ORDER = [
      "JEE 11",
      "JEE 12",
      "JEE Dropper",
      "NEET 11",
      "NEET 12",
      "NEET Dropper",
    ];

    const formattedBatches = (batches || [])
      .map((b) => ({
        ...b,
        enrolled_count:
          b.student_enrollments?.filter((e: { status: string }) => e.status === "active").length || 0,
      }))
      .sort((a, b) => {
        const idxA = STANDARD_ORDER.indexOf(a.name);
        const idxB = STANDARD_ORDER.indexOf(b.name);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.name.localeCompare(b.name);
      });

    // 2. Fetch real counselling bookings & blocked slots
    const bookings = await fetchAllCounsellingBookings(supabase);
    const blockedSlots = await fetchBlockedSlots(supabase);

    // 3. Optional: Date-specific schedule slots & genuine availability check
    const dateParam = request.nextUrl.searchParams.get("date")?.trim();
    let dateSlots: any = null;

    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const todayIST = getTodayISTDateString();
      const isPastDate = dateParam < todayIST;
      const dayOfWeek = getISTDayOfWeek(dateParam);
      const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dayOfWeek];
      const isSunday = dayOfWeek === 0;

      const scheduleSlots = getSlotsForDate(dateParam);
      const isDateBlocked = blockedSlots.some((b) => b.date === dateParam && !b.slot_time);

      const activeDateBookings = bookings.filter(
        (b) =>
          b.booking_date === dateParam &&
          b.status !== "cancelled" &&
          b.status !== "rescheduled"
      );

      const bookedSlotsSet = new Set(activeDateBookings.map((b) => b.slot_time));
      const blockedSlotsSet = new Set(
        blockedSlots
          .filter((b) => b.date === dateParam && b.slot_time)
          .map((b) => b.slot_time)
      );

      const formattedSlots = scheduleSlots.map((slot) => {
        const isBooked = bookedSlotsSet.has(slot.timeString);
        const isBlocked = isDateBlocked || blockedSlotsSet.has(slot.timeString);
        const isAvailable = !isPastDate && !isBooked && !isBlocked;

        return {
          index: slot.index,
          timeString: slot.timeString,
          startTime: slot.startTime,
          endTime: slot.endTime,
          period: slot.period,
          isBooked,
          isBlocked,
          isPast: isPastDate,
          isAvailable,
        };
      });

      dateSlots = {
        date: dateParam,
        dayName,
        isSunday,
        isPastDate,
        totalSlots: formattedSlots.length,
        availableSlots: formattedSlots.filter((s) => s.isAvailable),
        allSlots: formattedSlots,
      };
    }

    return NextResponse.json({
      success: true,
      batches: formattedBatches,
      bookings,
      blockedSlots,
      ...(dateSlots ? { dateSlots } : {}),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Counselling Links." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();

    // Case 1: Update booking status
    if (body.bookingId) {
      const validStatuses: CounsellingBookingStatus[] = [
        "requested",
        "confirmed",
        "completed",
        "cancelled",
        "rescheduled",
      ];
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ success: false, error: "Invalid booking status" }, { status: 400 });
      }

      const result = await updateCounsellingBookingStatus(supabase, body.bookingId, body.status, {
        admin_notes: body.admin_notes,
      });

      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      await supabase.from("admin_audit_logs").insert({
        action: "UPDATE_COUNSELLING_STATUS",
        entity_type: "counselling_booking_audit",
        entity_id: body.bookingId,
        details: { status: body.status, admin_notes: body.admin_notes },
      });

      return NextResponse.json({
        success: true,
        message: `Appointment status updated to "${body.status}".`,
      });
    }

    // Case 2: Update batch Calendly link
    const batchId = body.batchId;
    const calendlyUrl = body.calendlyUrl?.trim() || "";

    if (!batchId) {
      return NextResponse.json({ success: false, error: "Batch ID or Booking ID is required" }, { status: 400 });
    }

    if (calendlyUrl && !isValidCalendlyUrl(calendlyUrl)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid Calendly URL (e.g. https://calendly.com/...)" },
        { status: 400 }
      );
    }

    const { data: updatedBatch, error } = await supabase
      .from("batches")
      .update({
        calendly_link: calendlyUrl || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", batchId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "UPDATE_BATCH_CALENDLY",
      entity_type: "batches",
      entity_id: batchId,
      details: { calendly_link: calendlyUrl },
    });

    return NextResponse.json({
      success: true,
      batch: updatedBatch,
      message: "Batch Calendly counselling link updated successfully.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update counselling record";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Counselling Links." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const action = body.action === "unblock" ? "unblock" : "block";
    const date = String(body.date || "").trim();
    const slotTime = body.slot_time ? String(body.slot_time).trim() : undefined;
    const reason = body.reason ? String(body.reason).trim() : "Administrative block";

    if (action === "block") {
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json({ success: false, error: "Valid date (YYYY-MM-DD) is required" }, { status: 400 });
      }

      // 1. Verify slot against schedule for that date
      if (slotTime) {
        const scheduleSlots = getSlotsForDate(date);
        const validSlot = scheduleSlots.find((s) => s.timeString === slotTime);
        if (!validSlot) {
          return NextResponse.json(
            { success: false, error: `Invalid slot time "${slotTime}" for the selected date schedule.` },
            { status: 400 }
          );
        }
      }

      // 2. Concurrency Safety: Check if slot has already been booked by a student
      const allBookings = await fetchAllCounsellingBookings(supabase);
      const activeBooking = allBookings.find(
        (b) =>
          b.booking_date === date &&
          (!slotTime || b.slot_time === slotTime) &&
          b.status !== "cancelled" &&
          b.status !== "rescheduled"
      );
      if (activeBooking) {
        return NextResponse.json(
          {
            success: false,
            error: `This slot has already been booked by student ${activeBooking.student_name} (${activeBooking.batch_name}) and cannot be blocked.`,
          },
          { status: 409 }
        );
      }

      // 3. Concurrency Safety: Check if already blocked
      const blockedSlots = await fetchBlockedSlots(supabase);
      const alreadyBlocked = blockedSlots.find(
        (b) => b.date === date && (!b.slot_time || b.slot_time === slotTime || !slotTime)
      );
      if (alreadyBlocked) {
        return NextResponse.json(
          {
            success: false,
            error: "This slot is already blocked.",
          },
          { status: 409 }
        );
      }

      const result = await toggleSlotBlock(supabase, {
        date,
        slot_time: slotTime,
        reason,
        action: "block",
      });

      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `Slot successfully blocked: ${slotTime ? slotTime + " on " : ""}${date}. Students will no longer see or book this slot.`,
      });
    } else {
      // Unblock: support direct delete by entity_id if provided
      if (body.id) {
        await supabase
          .from("admin_audit_logs")
          .delete()
          .eq("entity_type", "counselling_blocked_slots")
          .eq("entity_id", body.id);
      }

      const result = await toggleSlotBlock(supabase, {
        date,
        slot_time: slotTime,
        action: "unblock",
      });

      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: "Slot/Date successfully unblocked",
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to toggle slot block";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
