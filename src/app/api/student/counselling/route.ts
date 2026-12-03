import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { CounsellingBooking } from "@/lib/counsellingSchedule";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const batchId = student.enrollment?.batch_id;
    let batch: any = null;

    if (batchId) {
      const { data: bData } = await supabase
        .from("batches")
        .select("id, name, academic_year, calendly_link, is_active")
        .eq("id", batchId)
        .single();
      batch = bData;
    }

    // Determine if student belongs to a paid cohort
    // Verified payment status or active batch assignment means paid student
    const isPaid = student.enrollment?.payment_status === "verified" || Boolean(batchId);

    if (!isPaid) {
      // Free student: Calendly link preserved 100%
      return NextResponse.json({
        success: true,
        counselling: {
          isPaidBatch: false,
          hasBatch: Boolean(batch),
          batchName: batch?.name || "Free Mentorship Cohort",
          calendlyLink: batch?.calendly_link || "https://calendly.com/edgeiit/iitian-couselling-edgeiit",
          message: "Free orientation mentorship session available via Calendly.",
        },
      });
    }

    // Paid-Batch Student: fetch ONLY this student's counselling booking logs cleanly
    const { data: studentBookingRows } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details, created_at")
      .eq("entity_type", "counselling_bookings")
      .filter("details->>student_id", "eq", student.id)
      .order("created_at", { ascending: false });

    const bookingMap = new Map<string, CounsellingBooking>();
    for (const row of studentBookingRows || []) {
      const b = (row.details as CounsellingBooking) || null;
      if (b && b.id && !bookingMap.has(b.id)) {
        bookingMap.set(b.id, b);
      }
    }
    const studentBookings = Array.from(bookingMap.values());

    // Active booking is either requested or confirmed
    const activeBooking = studentBookings.find(
      (b) => b.status === "requested" || b.status === "confirmed"
    ) || null;

    const latestCompletedBooking = studentBookings.find(
      (b) => b.status === "completed"
    ) || null;

    const pastBookings = studentBookings.filter(
      (b) => b.status !== "requested" && b.status !== "confirmed"
    );

    return NextResponse.json({
      success: true,
      counselling: {
        isPaidBatch: true,
        hasBatch: Boolean(batch),
        batchId: batch?.id || batchId || null,
        batchName: batch?.name || "Enrolled Batch",
        academicYear: batch?.academic_year || "2026-2027",
        calendlyLink: batch?.calendly_link || null,
        studentId: student.id,
        studentCode: student.student_id,
        studentName: student.full_name,
        studentPhone: student.phone,
        studentEmail: student.email,
        activeBooking,
        latestCompletedBooking,
        pastBookings,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
