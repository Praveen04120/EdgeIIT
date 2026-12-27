export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMentor } from "@/lib/mentorAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllStudentMentorAssignments } from "@/lib/mentors";
import {
  fetchAllCounsellingBookings,
  updateCounsellingBookingStatus,
  CounsellingBookingStatus,
} from "@/lib/counsellingSchedule";

/**
 * GET /api/mentor/bookings
 * Strictly scoped to mentorship bookings for students currently assigned to the logged-in mentor.
 */
export async function GET(request: NextRequest) {
  const mentor = await getAuthenticatedMentor(request);
  if (!mentor) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const [assignments, allBookings] = await Promise.all([
      getAllStudentMentorAssignments(supabase),
      fetchAllCounsellingBookings(supabase),
    ]);

    const assignedStudentIds = new Set<string>();
    for (const [sid, mid] of assignments.entries()) {
      if (mid === mentor.id) assignedStudentIds.add(sid);
    }

    const assignedIdList = Array.from(assignedStudentIds);
    const studentById = new Map<string, { phone: string; student_id: string }>();
    if (assignedIdList.length > 0) {
      const { data: studentRows } = await supabase
        .from("students")
        .select("id, student_id, phone")
        .in("id", assignedIdList);
      for (const s of studentRows || []) {
        studentById.set(s.id, {
          phone: s.phone || "",
          student_id: s.student_id || "",
        });
      }
    }

    const mentorBookings = allBookings
      .filter((b) => assignedStudentIds.has(b.student_id))
      .map((b) => {
        // Resolve contact details strictly by immutable student UUID (never by name)
        const studentRec = studentById.get(b.student_id);
        return {
          id: b.id,
          student_id: b.student_id,
          student_code: studentRec?.student_id || b.student_code || "",
          student_name: b.student_name,
          student_phone: studentRec?.phone || b.student_phone || "",
          student_email: b.student_email,
          batch_name: b.batch_name,
          booking_date: b.booking_date,
          slot_time: b.slot_time,
          motto: b.motto,
          status: b.status,
          admin_notes: b.admin_notes || "",
          created_at: b.created_at,
          updated_at: b.updated_at,
        };
      });

    return NextResponse.json(
      { success: true, bookings: mentorBookings },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading mentorship bookings.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/mentor/bookings
 * Permits assigned mentor to mark eligible bookings as completed or save session notes.
 * Rejects unassigned bookings, invalid status transitions, and duplicate completions.
 */
export async function PATCH(request: NextRequest) {
  const mentor = await getAuthenticatedMentor(request);
  if (!mentor) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const bookingId = String(body.bookingId || "").trim();
    const requestedStatus = body.status !== undefined ? String(body.status).trim().toLowerCase() : undefined;
    const sessionNotes =
      body.sessionNotes !== undefined
        ? String(body.sessionNotes).trim()
        : body.notes !== undefined
        ? String(body.notes).trim()
        : undefined;

    if (!bookingId) {
      return NextResponse.json({ success: false, error: "Booking ID is required." }, { status: 400 });
    }
    if (sessionNotes !== undefined && sessionNotes.length > 4000) {
      return NextResponse.json(
        { success: false, error: "Session notes cannot exceed 4,000 characters." },
        { status: 400 }
      );
    }

    const [assignments, allBookings] = await Promise.all([
      getAllStudentMentorAssignments(supabase),
      fetchAllCounsellingBookings(supabase),
    ]);

    const booking = allBookings.find((b) => b.id === bookingId);
    if (!booking) {
      return NextResponse.json({ success: false, error: "Booking not found." }, { status: 404 });
    }

    // Strict assignment enforcement
    if (assignments.get(booking.student_id) !== mentor.id) {
      return NextResponse.json(
        { success: false, error: "Access denied: This booking belongs to a student not assigned to you." },
        { status: 403 }
      );
    }

    let nextStatus: CounsellingBookingStatus = booking.status;

    if (requestedStatus !== undefined) {
      if (requestedStatus !== "completed") {
        return NextResponse.json(
          { success: false, error: "Mentors can only mark eligible bookings as completed." },
          { status: 400 }
        );
      }
      if (booking.status === "completed") {
        return NextResponse.json(
          { success: false, error: "This booking has already been marked as completed." },
          { status: 409 }
        );
      }
      if (booking.status === "cancelled" || booking.status === "rescheduled") {
        return NextResponse.json(
          {
            success: false,
            error: `Cannot mark a ${booking.status} booking as completed.`,
          },
          { status: 409 }
        );
      }
      nextStatus = "completed";
    }

    const updatedNotes =
      sessionNotes !== undefined ? sessionNotes : booking.admin_notes || undefined;

    const updateRes = await updateCounsellingBookingStatus(supabase, bookingId, nextStatus, {
      admin_notes: updatedNotes,
    });

    if (!updateRes.success) {
      return NextResponse.json({ success: false, error: updateRes.error }, { status: 400 });
    }

    // Audit trail visible to Admin Portal
    await supabase.from("admin_audit_logs").insert({
      action: "MENTOR_UPDATE_COUNSELLING_BOOKING",
      entity_type: "counselling_booking_audit",
      entity_id: bookingId,
      details: {
        mentor_id: mentor.id,
        mentor_code: mentor.mentor_code,
        mentor_name: mentor.name,
        previous_status: booking.status,
        status: nextStatus,
        notes_updated: sessionNotes !== undefined,
        updated_at: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      booking: {
        id: bookingId,
        status: nextStatus,
        admin_notes: updatedNotes || "",
      },
      message:
        requestedStatus === "completed"
          ? "Mentorship session marked as completed."
          : "Session notes saved successfully.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed updating booking.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
