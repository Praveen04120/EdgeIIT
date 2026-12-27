import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getStudentAitsFeed } from "@/lib/aits";
import { normalizePaymentStatus } from "@/lib/studentAdminMeta";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json(
      { success: true, authenticated: false, student: null },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  }

  const batchId = student.enrollment?.batch_id || null;
  const batchName = student.enrollment?.batches?.name || null;
  const courseName =
    (student.enrollment?.batches as any)?.courses?.name || student.enrollment?.courses?.name || null;

  let hasPublishedAits = false;
  let aitsCount = 0;

  const supabase = getSupabaseServerClient();
  if (supabase) {
    try {
      const { tests } = await getStudentAitsFeed(
        {
          studentDbId: student.id,
          batchId,
          batchName,
          courseName,
          targetExam: student.target_exam,
        },
        supabase
      );
      aitsCount = tests.length;
      hasPublishedAits = aitsCount > 0;
    } catch {
      hasPublishedAits = false;
      aitsCount = 0;
    }
  }

  const rawPaymentStatus = student.enrollment?.payment_status || "verified";
  const normalizedPayStatus = normalizePaymentStatus(rawPaymentStatus);

  return NextResponse.json(
    {
      success: true,
      authenticated: true,
      student: {
        id: student.id,
        studentId: student.student_id,
        fullName: student.full_name,
        email: student.email,
        phone: student.phone,
        targetExam: student.target_exam,
        targetYear: student.target_year,
        isActive: student.is_active,
        isImpersonated: Boolean(student.isImpersonated),
        ...(student.supportMode ? { supportMode: student.supportMode } : {}),
        course: courseName || "Unassigned",
        courseCode:
          (student.enrollment?.batches as any)?.courses?.code ||
          student.enrollment?.courses?.code ||
          "",
        batch: batchName || "Unassigned",
        batchId: batchId || "",
        academicYear: student.enrollment?.batches?.academic_year || "",
        paymentStatus: normalizedPayStatus,
        calendlyLink: student.enrollment?.batches?.calendly_link || null,
        hasPublishedAits,
        aitsCount,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    }
  );
}

