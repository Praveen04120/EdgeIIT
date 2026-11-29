import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getTodayISTDateString,
  getSlotsForDate,
  rescheduleCounsellingBooking,
} from "@/lib/counsellingSchedule";

export async function POST(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);
  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const existingBookingId = String(body.existingBookingId || "").trim();
    const newDate = String(body.newDate || "").trim();
    const newSlotTime = String(body.newSlotTime || "").trim();
    const newSlotIndex = typeof body.newSlotIndex === "number" ? body.newSlotIndex : parseInt(body.newSlotIndex, 10);
    const motto = body.motto ? String(body.motto).trim() : undefined;

    if (!existingBookingId) {
      return NextResponse.json({ success: false, error: "Existing booking ID is required." }, { status: 400 });
    }

    if (!newDate || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      return NextResponse.json(
        { success: false, error: "Valid new appointment date (YYYY-MM-DD) is required." },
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

    const result = await rescheduleCounsellingBooking(supabase, student.id, existingBookingId, {
      booking_date: newDate,
      slot_time: newSlotTime,
      slot_index: isNaN(newSlotIndex) ? matchedSlot.index : newSlotIndex,
      motto,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mentorship session successfully rescheduled!",
      booking: result.newBooking,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

