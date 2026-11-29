export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import * as XLSX from "xlsx";
import { getAllMentors, getAllStudentMentorAssignments, resolveEffectiveMentor } from "@/lib/mentors";

/**
 * GET /api/admin/students/export
 * Downloads the complete student roster from Student Access as an Excel (.xlsx) workbook.
 * Authenticated to Admin Session only. Excludes all sensitive authentication secrets.
 * Handles database pagination across chunks so 100% of records are included.
 */
export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (!verifyAdminSessionToken(token)) {
      return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
    }
    if (!isSuperAdmin(token)) {
      return NextResponse.json(
        { success: false, error: "Access denied: Test Manager role does not have permission for Student Management." },
        { status: 403 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: "Database service unavailable." },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const targetExam = searchParams.get("target_exam")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";
    const paymentFilter = searchParams.get("payment")?.trim() || "";
    const assignedMentorFilter = searchParams.get("assigned_mentor")?.trim() || "";

    // Chunked fetching to ensure complete dataset without truncation (Supabase PostgREST default limit is 1000)
    const chunkSize = 1000;
    let from = 0;
    let hasMore = true;
    const allStudents: any[] = [];

    while (hasMore) {
      let query = supabase
        .from("students")
        .select(
          `
          id,
          student_id,
          full_name,
          email,
          phone,
          parent_phone,
          target_exam,
          target_year,
          is_active,
          enrollment_date,
          created_at,
          student_enrollments (
            id,
            batch_id,
            status,
            payment_status,
            batches (
              id,
              name,
              academic_year
            )
          )
        `
        )
        .order("created_at", { ascending: false })
        .range(from, from + chunkSize - 1);

      if (search) {
        const searchDigits = search.replace(/\D/g, "");
        const searchClauses = [
          `full_name.ilike.%${search}%`,
          `student_id.ilike.%${search}%`,
          `email.ilike.%${search}%`,
          `phone.ilike.%${search}%`,
        ];
        if (searchDigits.length >= 3) {
          searchClauses.push(`normalized_phone.ilike.%${searchDigits}%`);
        }
        query = query.or(searchClauses.join(","));
      }

      if (targetExam && targetExam !== "ALL") {
        query = query.eq("target_exam", targetExam);
      }

      if (status === "ACTIVE" || status === "active") {
        query = query.eq("is_active", true);
      } else if (status === "SUSPENDED" || status === "suspended") {
        query = query.eq("is_active", false);
      }

      const { data, error } = await query;

      if (error) {
        console.error("[Student Export Query Error]:", error);
        return NextResponse.json(
          { success: false, error: "Failed to retrieve student records for export." },
          { status: 500 }
        );
      }

      if (!data || data.length === 0) {
        hasMore = false;
      } else {
        allStudents.push(...data);
        if (data.length < chunkSize) {
          hasMore = false;
        } else {
          from += chunkSize;
        }
      }
    }

    // Optional in-memory filter for payment status if specified
    let finalStudents = allStudents;
    if (paymentFilter && paymentFilter !== "ALL") {
      finalStudents = allStudents.filter((s) => {
        const activeEnrollment =
          s.student_enrollments?.find((e: any) => e.status === "active") ||
          s.student_enrollments?.[0];
        const ps = (activeEnrollment?.payment_status || "pending").toLowerCase();
        return ps === paymentFilter.toLowerCase();
      });
    }

    // Mentor resolution and optional assigned mentor filter
    const mentors = await getAllMentors(supabase);
    const mentorAssignments = await getAllStudentMentorAssignments(supabase);

    if (assignedMentorFilter && assignedMentorFilter !== "ALL") {
      finalStudents = finalStudents.filter((s) => {
        const assignedMId = mentorAssignments.get(s.id) || "anyone";
        if (assignedMentorFilter === "anyone") {
          return !assignedMId || assignedMId === "anyone";
        }
        return assignedMId === assignedMentorFilter;
      });
    }

    // Map rows strictly to authorized business data (NO passwords, NO hashes, NO tokens)
    const rows = finalStudents.map((s) => {
      const enrollment =
        s.student_enrollments?.find((e: any) => e.status === "active") ||
        s.student_enrollments?.[0];

      const batchName = enrollment?.batches?.name || "—";
      const course = s.target_exam || "—";
      const batchDisplay = batchName !== "—" ? `${batchName} (${course})` : course;
      const academicYear = enrollment?.batches?.academic_year || "—";

      const rawDate = s.enrollment_date || s.created_at;
      const formattedDate = rawDate ? new Date(rawDate).toISOString().split("T")[0] : "—";

      let paymentDisplay = "Pending Verification";
      const ps = (enrollment?.payment_status || "pending").toLowerCase();
      if (ps === "verified") paymentDisplay = "Verified Paid";
      else if (ps === "rejected") paymentDisplay = "Rejected / Unpaid";
      else if (ps === "pending") paymentDisplay = "Pending Verification";
      else if (enrollment?.payment_status) paymentDisplay = enrollment.payment_status;

      const enrollmentStatus = enrollment?.status
        ? enrollment.status.charAt(0).toUpperCase() + enrollment.status.slice(1)
        : s.is_active
        ? "Active"
        : "Pending";

      const assignedMId = mentorAssignments.get(s.id) || "anyone";
      const mentorResolution = resolveEffectiveMentor(assignedMId, mentors);
      const mentorDisplay = mentorResolution.displayEffectiveName || "Anyone";

      return {
        "Student ID": s.student_id || "—",
        "Student Name": s.full_name || "—",
        "Email ID": s.email || "—",
        "Mobile Number": s.phone || "—",
        "Parent Mobile": s.parent_phone || "—",
        "Target Exam": s.target_exam || "—",
        "Target Year": s.target_year || "—",
        "Batch / Course": batchDisplay,
        "Academic Year": academicYear,
        "Assigned Mentor": mentorDisplay,
        "Enrollment Date": formattedDate,
        "Enrollment Status": enrollmentStatus,
        "Payment Status": paymentDisplay,
        "Account Status": s.is_active ? "Active" : "Suspended",
      };
    });

    // Create Excel Workbook
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Set readable column widths
    worksheet["!cols"] = [
      { wch: 18 }, // Student ID
      { wch: 24 }, // Student Name
      { wch: 28 }, // Email ID
      { wch: 16 }, // Mobile Number
      { wch: 16 }, // Parent Mobile
      { wch: 14 }, // Target Exam
      { wch: 12 }, // Target Year
      { wch: 28 }, // Batch / Course
      { wch: 16 }, // Academic Year
      { wch: 20 }, // Assigned Mentor
      { wch: 16 }, // Enrollment Date
      { wch: 18 }, // Enrollment Status
      { wch: 22 }, // Payment Status
      { wch: 16 }, // Account Status
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Student Access");

    const excelBuffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
    });

    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `EdgeIIT_Student_Access_${dateStr}.xlsx`;

    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error: any) {
    console.error("[Student Export Route Exception]:", error);
    return NextResponse.json(
      { success: false, error: "Internal error generating student Excel export." },
      { status: 500 }
    );
  }
}
