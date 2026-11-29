import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getSlotsForDate,
  getISTDayOfWeek,
  getTodayISTDateString,
  fetchAllCounsellingBookings,
  fetchBlockedSlots,
} from "@/lib/counsellingSchedule";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);
  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const dateParam = request.nextUrl.searchParams.get("date")?.trim();
  if (!dateParam || !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return NextResponse.json(
      { success: false, error: "Invalid date format. Expected YYYY-MM-DD." },
      { status: 400 }
    );
  }

  try {
    const todayIST = getTodayISTDateString();
    // Strict date policy: today and past dates are not bookable (earliest is tomorrow)
    const isPastDate = dateParam <= todayIST;

    const dayOfWeek = getISTDayOfWeek(dateParam);
    const dayName = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][dayOfWeek];
    const isSunday = dayOfWeek === 0;

    const scheduleSlots = getSlotsForDate(dateParam);

    // Fetch real bookings and blocked slots for this date
    const allBookings = await fetchAllCounsellingBookings(supabase);
    const blockedRecords = await fetchBlockedSlots(supabase);

    const isDateBlocked = blockedRecords.some((b) => b.date === dateParam && !b.slot_time);

    // Real occupied bookings on this date (requested, confirmed, completed)
    const activeDateBookings = allBookings.filter(
      (b) =>
        b.booking_date === dateParam &&
        b.status !== "cancelled" &&
        b.status !== "rescheduled"
    );

    const bookedSlotsSet = new Set(activeDateBookings.map((b) => b.slot_time));
    const blockedSlotsSet = new Set(
      blockedRecords
        .filter((b) => b.date === dateParam && b.slot_time)
        .map((b) => b.slot_time)
    );

    // Part 3.2: Admin-blocked slots must NOT disappear from student interface.
    // All schedule slots remain visible; blocked slots are displayed as Reserved (disabled).
    const formattedSlots = scheduleSlots.map((slot) => {
      const isSlotBlocked = isDateBlocked || blockedSlotsSet.has(slot.timeString);
      const isBooked = bookedSlotsSet.has(slot.timeString);
      const isReserved = isBooked || isSlotBlocked;
      const isAvailable = !isPastDate && !isReserved;

      return {
        index: slot.index,
        timeString: slot.timeString,
        startTime: slot.startTime,
        endTime: slot.endTime,
        period: slot.period,
        isBooked: isReserved,
        isBlocked: isSlotBlocked,
        isPast: isPastDate,
        isAvailable,
      };
    });

    const availableCount = formattedSlots.filter((s) => s.isAvailable).length;

    return NextResponse.json({
      success: true,
      date: dateParam,
      dayName,
      isSunday,
      isPastDate,
      totalSlots: formattedSlots.length,
      availableSlotsCount: availableCount,
      slots: formattedSlots,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load slots";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

