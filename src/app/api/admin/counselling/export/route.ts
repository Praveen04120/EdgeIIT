export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { fetchAllCounsellingBookings } from "@/lib/counsellingSchedule";
import {
  getAllMentors,
  getAllStudentMentorAssignments,
  resolveEffectiveMentor,
} from "@/lib/mentors";

function formatISTDateTime(isoString: string | null | undefined): string {
  if (!isoString) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }).format(new Date(isoString));
  } catch {
    return String(isoString);
  }
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Counselling Export." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "all";
    const statusFilter = searchParams.get("status")?.trim() || "all";
    const batchFilter = searchParams.get("batchId")?.trim() || "all";
    const dateFilter = searchParams.get("date")?.trim() || "";
    const searchFilter = searchParams.get("search")?.trim().toLowerCase() || "";

    const [allBookings, mentors, mentorAssignments] = await Promise.all([
      fetchAllCounsellingBookings(supabase),
      getAllMentors(supabase),
      getAllStudentMentorAssignments(supabase),
    ]);

    // Deduplicate strictly by booking ID while preserving database ordering
    const dedupMap = new Map<string, (typeof allBookings)[number]>();
    for (const booking of allBookings) {
      if (booking?.id && !dedupMap.has(booking.id)) {
        dedupMap.set(booking.id, booking);
      }
    }
    let rowsToExport = Array.from(dedupMap.values());

    if (scope === "filtered") {
      rowsToExport = rowsToExport.filter((b) => {
        if (statusFilter !== "all" && b.status !== statusFilter) return false;
        if (batchFilter !== "all" && b.batch_id !== batchFilter) return false;
        if (dateFilter && b.booking_date !== dateFilter) return false;
        if (searchFilter) {
          const hay = `${b.student_name} ${b.student_phone} ${b.student_code || ""} ${b.batch_name} ${b.motto}`.toLowerCase();
          if (!hay.includes(searchFilter)) return false;
        }
        return true;
      });
    }

    const excelRows = rowsToExport.map((b) => {
      const assignedMentorId = mentorAssignments.get(b.student_id) || "anyone";
      const resolution = resolveEffectiveMentor(assignedMentorId, mentors);
      const counselorDisplay = resolution.displayEffectiveName || resolution.assignedMentor?.name || "Anyone";

      return {
        "Student Name": b.student_name || "",
        "Student Mobile Number": String(b.student_phone || ""),
        "Student ID": b.student_code || b.student_id || "",
        Email: b.student_email || "",
        Batch: b.batch_name || "",
        "Counselling Date": b.booking_date || "",
        "Counselling Time": b.slot_time || "",
        "Motive / Reason for Counselling": b.motto || "",
        "Booking Status": b.status ? b.status.charAt(0).toUpperCase() + b.status.slice(1) : "",
        "Assigned Counselor": counselorDisplay,
        "Booking Creation Date": formatISTDateTime(b.created_at),
        "Admin Notes": b.admin_notes || "",
        "Last Updated": formatISTDateTime(b.updated_at),
        "Booking Reference ID": b.id,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(excelRows, {
      header: [
        "Student Name",
        "Student Mobile Number",
        "Student ID",
        "Email",
        "Batch",
        "Counselling Date",
        "Counselling Time",
        "Motive / Reason for Counselling",
        "Booking Status",
        "Assigned Counselor",
        "Booking Creation Date",
        "Admin Notes",
        "Last Updated",
        "Booking Reference ID",
      ],
    });

    worksheet["!cols"] = [
      { wch: 24 }, // Student Name
      { wch: 18 }, // Mobile
      { wch: 16 }, // Student ID
      { wch: 28 }, // Email
      { wch: 16 }, // Batch
      { wch: 15 }, // Counselling Date
      { wch: 22 }, // Counselling Time
      { wch: 40 }, // Motive
      { wch: 14 }, // Status
      { wch: 22 }, // Assigned Counselor
      { wch: 24 }, // Created Date
      { wch: 28 }, // Admin Notes
      { wch: 24 }, // Last Updated
      { wch: 38 }, // Booking Reference ID
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Counselling Bookings");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="edgeiit-counselling-bookings-${todayStr}.xlsx"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Export-Row-Count": String(excelRows.length),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate Excel export";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
