import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json(
      { success: false, authenticated: false, error: "Unauthorized student session" },
      { status: 401 }
    );
  }

  return NextResponse.json({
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
      course: (student.enrollment?.batches as any)?.courses?.name || student.enrollment?.courses?.name || "Unassigned",
      courseCode: (student.enrollment?.batches as any)?.courses?.code || student.enrollment?.courses?.code || "",
      batch: student.enrollment?.batches?.name || "Unassigned",
      batchId: student.enrollment?.batch_id || "",
      academicYear: student.enrollment?.batches?.academic_year || "",
      paymentStatus: student.enrollment?.payment_status || "pending",
      calendlyLink: student.enrollment?.batches?.calendly_link || null,
    },
  });
}

