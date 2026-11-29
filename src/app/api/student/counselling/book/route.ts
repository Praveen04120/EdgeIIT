import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getTodayISTDateString,
  getSlotsForDate,
  createCounsellingBooking,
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
    const bookingDate = String(body.booking_date || "").trim();
    const slotTime = String(body.slot_time || "").trim();
    const slotIndex = typeof body.slot_index === "number" ? body.slot_index : parseInt(body.slot_index, 10);
    const motto = String(body.motto || "").trim();

    if (!bookingDate || !/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
      return NextResponse.json(
        { success: false, error: "Valid appointment date (YYYY-MM-DD) is required." },
        { status: 400 }
      );
    }

    const todayIST = getTodayISTDateString();
    if (bookingDate <= todayIST) {
      return NextResponse.json(
        { success: false, error: "Counselling sessions cannot be booked for today. Please select tomorrow or a later date." },
        { status: 400 }
      );
    }

    const validSlots = getSlotsForDate(bookingDate);
    const matchedSlot = validSlots.find((s) => s.timeString === slotTime);
    if (!matchedSlot) {
      return NextResponse.json(
        { success: false, error: `Invalid slot timing "${slotTime}" for the selected date.` },
        { status: 400 }
      );
    }

    if (!motto || motto.length < 5) {
      return NextResponse.json(
        {
          success: false,
          error: "Please share your motto/objective for booking this mentorship session (at least 5 characters).",
        },
        { status: 400 }
      );
    }

    // Determine batch details
    let batchName = "JEE/NEET Enrolled Cohort";
    const batchId = student.enrollment?.batch_id || "";
    if (batchId) {
      const { data: bData } = await supabase
        .from("batches")
        .select("name")
        .eq("id", batchId)
        .maybeSingle();
      if (bData?.name) batchName = bData.name;
    }

    const result = await createCounsellingBooking(supabase, {
      student_id: student.id,
      student_code: student.student_id,
      student_name: student.full_name,
      student_phone: student.phone,
      student_email: student.email,
      batch_id: batchId,
      batch_name: batchName,
      booking_date: bookingDate,
      slot_time: slotTime,
      slot_index: isNaN(slotIndex) ? matchedSlot.index : slotIndex,
      motto,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mentorship session booked successfully!",
      booking: result.booking,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

