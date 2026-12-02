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
  createCounsellingBooking,
  fetchSlotCapacities,
  setSlotCapacity,
  getSlotCapacityKey,
  DEFAULT_SLOT_CAPACITY,
  isBookingOccupyingSlot,
} from "@/lib/counsellingSchedule";
import {
  getAllMentors,
  getAllStudentMentorAssignments,
  resolveEffectiveMentor,
} from "@/lib/mentors";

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

    // 2. Fetch real counselling bookings, blocked slots & slot capacities
    const [bookings, blockedSlots, slotCapacitiesMap] = await Promise.all([
      fetchAllCounsellingBookings(supabase),
      fetchBlockedSlots(supabase),
      fetchSlotCapacities(supabase),
    ]);

    const slotCapacitiesList = Array.from(slotCapacitiesMap.entries()).map(([key, capacity]) => {
      const [date, ...rest] = key.split("::");
      const slot_time = rest.join("::");
      const bookedCount = bookings.filter(
        (b) => b.booking_date === date && b.slot_time === slot_time && isBookingOccupyingSlot(b)
      ).length;
      return {
        date,
        slot_time,
        capacity,
        bookedCount,
        remainingCapacity: Math.max(0, capacity - bookedCount),
      };
    });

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
        (b) => b.booking_date === dateParam && isBookingOccupyingSlot(b)
      );

      const bookedCountMap = new Map<string, number>();
      activeDateBookings.forEach((b) => {
        bookedCountMap.set(b.slot_time, (bookedCountMap.get(b.slot_time) || 0) + 1);
      });

      const blockedSlotsSet = new Set(
        blockedSlots
          .filter((b) => b.date === dateParam && b.slot_time)
          .map((b) => b.slot_time)
      );

      const formattedSlots = scheduleSlots.map((slot) => {
        const capacity = slotCapacitiesMap.get(getSlotCapacityKey(dateParam, slot.timeString)) ?? DEFAULT_SLOT_CAPACITY;
        const bookedCount = bookedCountMap.get(slot.timeString) || 0;
        const isBlocked = isDateBlocked || blockedSlotsSet.has(slot.timeString);
        const remainingCapacity = isBlocked ? 0 : Math.max(0, capacity - bookedCount);
        const isBooked = remainingCapacity <= 0;
        const isAvailable = !isPastDate && !isBooked && !isBlocked;

        return {
          index: slot.index,
          timeString: slot.timeString,
          startTime: slot.startTime,
          endTime: slot.endTime,
          period: slot.period,
          capacity,
          bookedCount,
          remainingCapacity,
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

    // Part 7.1: Enrich bookings with assigned & effective mentor
    const mentors = await getAllMentors(supabase);
    const mentorAssignments = await getAllStudentMentorAssignments(supabase);

    const enrichedBookings = bookings.map((b) => {
      const assignedMentorId = mentorAssignments.get(b.student_id) || "anyone";
      const resolution = resolveEffectiveMentor(assignedMentorId, mentors);
      return {
        ...b,
        assigned_mentor_id: assignedMentorId,
        assigned_mentor_name: resolution.assignedMentor?.name || "Anyone",
        effective_mentor_name: resolution.displayEffectiveName,
        is_mentor_substituted: resolution.isSubstituted,
      };
    });

    return NextResponse.json({
      success: true,
      batches: formattedBatches,
      bookings: enrichedBookings,
      blockedSlots,
      slotCapacities: slotCapacitiesList,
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

    // Part 1.2: Admin Slot Capacity Management Action
    if (body.action === "set_capacity") {
      const date = String(body.date || "").trim();
      const slotTime = String(body.slot_time || "").trim();
      const capacity = Number(body.capacity);

      const capResult = await setSlotCapacity(supabase, {
        date,
        slotTime,
        capacity,
      });

      if (!capResult.success) {
        const status = capResult.bookedCount !== undefined ? 409 : 400;
        return NextResponse.json({ success: false, error: capResult.error }, { status });
      }

      return NextResponse.json({
        success: true,
        message: `Slot capacity updated to ${capResult.capacity} for ${slotTime} on ${date}.`,
        capacity: capResult.capacity,
        bookedCount: capResult.bookedCount,
        remainingCapacity: capResult.remainingCapacity,
      });
    }

    // Part 5: Admin Rescheduling Action
    if (body.action === "reschedule") {
      const bookingId = String(body.bookingId || "").trim();
      const newDate = String(body.newDate || "").trim();
      const newSlotTime = String(body.newSlotTime || "").trim();
      const adminNotes = body.adminNotes ? String(body.adminNotes).trim() : "";

      if (!bookingId) {
        return NextResponse.json({ success: false, error: "Booking ID is required." }, { status: 400 });
      }

      if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
        return NextResponse.json(
          { success: false, error: "Valid date (YYYY-MM-DD) is required." },
          { status: 400 }
        );
      }

      const todayIST = getTodayISTDateString();
      if (newDate <= todayIST) {
        return NextResponse.json(
          { success: false, error: "Counselling sessions cannot be rescheduled for today. Please select tomorrow or a later date." },
          { status: 400 }
        );
      }

      const validSlots = getSlotsForDate(newDate);
      const matchedSlot = validSlots.find((s) => s.timeString === newSlotTime);
      if (!matchedSlot) {
        return NextResponse.json(
          { success: false, error: `Invalid slot timing "${newSlotTime}" for ${newDate}.` },
          { status: 400 }
        );
      }

      const [allBookings, slotCapacitiesMap] = await Promise.all([
        fetchAllCounsellingBookings(supabase),
        fetchSlotCapacities(supabase),
      ]);
      const existing = allBookings.find((b) => b.id === bookingId);
      if (!existing) {
        return NextResponse.json({ success: false, error: "Booking record not found." }, { status: 404 });
      }

      // Capacity-aware concurrency check on target slot
      const targetCapacity =
        slotCapacitiesMap.get(getSlotCapacityKey(newDate, newSlotTime)) ?? DEFAULT_SLOT_CAPACITY;
      const targetOccupying = allBookings.filter(
        (b) =>
          b.id !== bookingId &&
          b.booking_date === newDate &&
          b.slot_time === newSlotTime &&
          isBookingOccupyingSlot(b)
      );
      if (targetOccupying.length >= targetCapacity) {
        return NextResponse.json(
          {
            success: false,
            error: `This slot is already at full capacity (${targetOccupying.length}/${targetCapacity} booked).`,
          },
          { status: 409 }
        );
      }

      // Check blocked slots
      const blockedRecords = await fetchBlockedSlots(supabase);
      const isDateBlocked = blockedRecords.some((b) => b.date === newDate && !b.slot_time);
      const isSlotBlocked = blockedRecords.some((b) => b.date === newDate && b.slot_time === newSlotTime);
      if (isDateBlocked || isSlotBlocked) {
        return NextResponse.json(
          { success: false, error: "This slot is administratively blocked and unavailable." },
          { status: 409 }
        );
      }

      // Mark existing booking as rescheduled
      const now = new Date().toISOString();
      await updateCounsellingBookingStatus(supabase, bookingId, "rescheduled", {
        admin_notes: `Rescheduled by admin to ${newDate} at ${newSlotTime}. ${adminNotes}`.trim(),
        updated_at: now,
      });

      // Create new booking record for the new slot
      const result = await createCounsellingBooking(supabase, {
        student_id: existing.student_id,
        student_code: existing.student_code,
        student_name: existing.student_name,
        student_phone: existing.student_phone,
        student_email: existing.student_email,
        batch_id: existing.batch_id,
        batch_name: existing.batch_name,
        booking_date: newDate,
        slot_time: newSlotTime,
        slot_index: matchedSlot.index,
        motto: existing.motto,
        rescheduled_from_id: bookingId,
      });

      if (!result.success) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      // Log admin action in admin_audit_logs
      await supabase.from("admin_audit_logs").insert({
        action: "ADMIN_RESCHEDULE_COUNSELLING",
        entity_type: "counselling_bookings",
        entity_id: result.booking?.id || bookingId,
        details: {
          previous_booking_id: bookingId,
          previous_date: existing.booking_date,
          previous_slot: existing.slot_time,
          new_date: newDate,
          new_slot: newSlotTime,
          student_id: existing.student_id,
          student_name: existing.student_name,
          admin_notes: adminNotes,
          rescheduled_at: now,
        },
      });

      return NextResponse.json({
        success: true,
        message: `Successfully rescheduled appointment for ${existing.student_name} to ${newDate} at ${newSlotTime}.`,
        booking: result.booking,
      });
    }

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
