import { NextRequest, NextResponse } from "next/server";
import {
  STUDENT_COOKIE_NAME,
  STUDENT_SESSION_MAX_AGE_SECONDS,
  checkStudentRateLimit,
  recordStudentFailedAttempt,
  resetStudentRateLimit,
  verifyStudentPassword,
  createStudentSessionToken,
} from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { buildPhoneOrFilter, normalizeStudentMobile } from "@/lib/phone";
import {
  getStudentSessionVersion,
  getStudentSuspensionReason,
  normalizePaymentStatus,
} from "@/lib/studentAdminMeta";

export async function POST(request: NextRequest) {
  // 1. Rate Limiting Check
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  const rateCheck = checkStudentRateLimit(clientIp);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many login attempts. Please wait ${rateCheck.waitSeconds} seconds before trying again.`,
      },
      { status: 429 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Database service temporarily unavailable" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const studentId = String(body.studentId || "").trim().toUpperCase();
    const rawPhone = String(body.phone || body.mobile || "").trim();
    const password = String(body.password || "").trim();

    const isPhoneLogin = Boolean(!studentId && rawPhone);

    let student: any = null;

    if (isPhoneLogin) {
      // 2A. Phone number login mode
      const phoneNorm = normalizeStudentMobile(rawPhone);
      if (!phoneNorm.ok) {
        return NextResponse.json(
          { success: false, error: phoneNorm.error },
          { status: 400 }
        );
      }
      const cleanPhone = phoneNorm.normalized;
      if (!password) {
        return NextResponse.json(
          { success: false, error: "Please enter your password." },
          { status: 400 }
        );
      }

      const { data: matchingStudents, error: sErr } = await supabase
        .from("students")
        .select(
          `
          id,
          student_id,
          full_name,
          email,
          phone,
          password_hash,
          is_active,
          target_exam,
          target_year,
          student_enrollments (
            id,
            batch_id,
            status,
            payment_status,
            created_at,
            batches (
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
              )
            )
          )
        `
        )
        .or(buildPhoneOrFilter(cleanPhone));

      if (sErr || !matchingStudents || matchingStudents.length === 0) {
        recordStudentFailedAttempt(clientIp);
        return NextResponse.json(
          {
            success: false,
            error: "Invalid mobile number or password. Please check your credentials.",
          },
          { status: 401 }
        );
      }

      // Duplicate phone-number check: ambiguous account protection (prioritizing active accounts)
      const activeMatching = matchingStudents.filter((s) => s.is_active);
      const candidates = activeMatching.length > 0 ? activeMatching : matchingStudents;

      if (candidates.length > 1) {
        console.warn(`[Student Auth] Multiple accounts detected for phone ending in ...${cleanPhone.slice(-4)}`);
        return NextResponse.json(
          {
            success: false,
            error: "Multiple student accounts are associated with this mobile number. Please sign in using your unique Student ID.",
          },
          { status: 409 }
        );
      }

      student = candidates[0];
    } else {
      // 2B. Default Student ID login mode
      if (!studentId || !password) {
        return NextResponse.json(
          { success: false, error: "Please enter both your Student ID and Password." },
          { status: 400 }
        );
      }

      const { data: foundStudent, error } = await supabase
        .from("students")
        .select(
          `
          id,
          student_id,
          full_name,
          email,
          phone,
          password_hash,
          is_active,
          target_exam,
          target_year,
          student_enrollments (
            id,
            batch_id,
            status,
            payment_status,
            created_at,
            batches (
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
              )
            )
          )
        `
        )
        .eq("student_id", studentId)
        .maybeSingle();

      if (error || !foundStudent) {
        recordStudentFailedAttempt(clientIp);
        return NextResponse.json(
          {
            success: false,
            error: "Invalid Student ID or Password. Please check your credentials.",
          },
          { status: 401 }
        );
      }

      student = foundStudent;
    }

    const rawEnrollments = ((student.student_enrollments as any[]) || []).slice();
    const sortedEnrollments = rawEnrollments.sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;
      return timeB - timeA;
    });

    const activeEnrollment =
      sortedEnrollments.find((e) => e.status === "active") || sortedEnrollments[0];
    const normalizedPayStatus = activeEnrollment
      ? normalizePaymentStatus(activeEnrollment.payment_status)
      : "verified";

    // 3. Verify Account Status & Payment Status Access Rules
    if (!student.is_active || normalizedPayStatus === "pending" || normalizedPayStatus === "refunded") {
      const suspReason = await getStudentSuspensionReason(supabase, student.id);
      let msg = "Your student account has been suspended. Please contact EdgeIIT administration.";
      if (normalizedPayStatus === "pending" || suspReason === "pending_payment") {
        msg = "Your account is suspended due to pending payment. Please contact EdgeIIT administration.";
      } else if (normalizedPayStatus === "refunded" || suspReason === "refund") {
        msg = "Your account is suspended due to a refund status. Please contact EdgeIIT administration.";
      }
      return NextResponse.json({ success: false, error: msg }, { status: 403 });
    }

    // 4. Verify Password Hash using scrypt
    const isPasswordValid = verifyStudentPassword(password, student.password_hash || "");
    if (!isPasswordValid) {
      const failInfo = recordStudentFailedAttempt(clientIp);
      if (failInfo.isLocked) {
        return NextResponse.json(
          {
            success: false,
            error: `Too many failed attempts. Account locked for 15 minutes.`,
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error: isPhoneLogin
            ? "Invalid mobile number or password. Please check your credentials."
            : "Invalid Student ID or Password. Please check your credentials.",
        },
        { status: 401 }
      );
    }

    // 5. Success: Reset rate limiter and generate versioned session token
    resetStudentRateLimit(clientIp);
    const currentSessionVersion = await getStudentSessionVersion(supabase, student.id);

    const sessionToken = createStudentSessionToken({
      id: student.id,
      student_id: student.student_id,
      full_name: student.full_name,
      sessionVersion: currentSessionVersion,
    });

    const response = NextResponse.json({
      success: true,
      message: "Login successful",
      student: {
        id: student.id,
        studentId: student.student_id,
        fullName: student.full_name,
        email: student.email,
        targetExam: student.target_exam,
        course: activeEnrollment?.batches?.courses?.name || "Unassigned",
        batch: activeEnrollment?.batches?.name || "Unassigned",
        paymentStatus: activeEnrollment?.payment_status || "verified",
      },
    });

    // 6. Set Secure HTTP-only Cookie
    response.cookies.set({
      name: STUDENT_COOKIE_NAME,
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: STUDENT_SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal authentication error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
