import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  fetchAllCounsellingBookings,
  fetchBlockedSlots,
  updateCounsellingBookingStatus,
  toggleSlotBlock,
  CounsellingBookingStatus,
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

    return NextResponse.json({
      success: true,
      batches: formattedBatches,
      bookings,
      blockedSlots,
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

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const action = body.action === "unblock" ? "unblock" : "block";
    const date = String(body.date || "").trim();
    const slotTime = body.slot_time ? String(body.slot_time).trim() : undefined;
    const reason = body.reason ? String(body.reason).trim() : undefined;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ success: false, error: "Valid date (YYYY-MM-DD) is required" }, { status: 400 });
    }

    const result = await toggleSlotBlock(supabase, {
      date,
      slot_time: slotTime,
      reason,
      action,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: action === "block" ? "Slot/Date successfully blocked" : "Slot/Date successfully unblocked",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to toggle slot block";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
