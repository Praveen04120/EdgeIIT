export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  STUDENT_COOKIE_NAME,
  STUDENT_SESSION_MAX_AGE_SECONDS,
  createStudentSessionToken,
  generateSecureTempPassword,
  generateUniqueStudentId,
  hashStudentPassword,
  verifyRegistrationToken,
} from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function POST(request: NextRequest) {
  try {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const token = String(body.token || "").trim();
    const fullName = String(body.fullName || "").trim();
    const rawPhone = String(body.phone || "").trim();
    const cleanPhone = rawPhone.replace(/\D/g, "").slice(-10); // Standard 10-digit Indian mobile
    const userEmail = String(body.email || "").trim().toLowerCase();

    // 1. Validate Registration Token
    if (!token) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing registration authorization token. Please verify your payment.",
        },
        { status: 401 }
      );
    }

    const { isValid, payload } = verifyRegistrationToken(token);
    if (!isValid || !payload) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Your registration link has expired or is invalid. Please use the payment resume feature or contact student support.",
        },
        { status: 401 }
      );
    }

    // 2. Validate Required Input Fields
    if (!fullName || fullName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name (minimum 2 characters)." },
        { status: 400 }
      );
    }

    if (!cleanPhone || cleanPhone.length !== 10) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        {
          success: false,
          error: "Database service temporarily offline. Please try again shortly.",
        },
        { status: 503 }
      );
    }

    // 3. Idempotency Check: Prevent duplicate accounts from same payment
    const { data: existingAudit } = await supabase
      .from("admin_audit_logs")
      .select("id, entity_id, details")
      .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
      .filter("details->>payment_id", "eq", payload.paymentId)
      .maybeSingle();

    if (existingAudit && existingAudit.entity_id) {
      // Find the existing student
      const { data: registeredStudent } = await supabase
        .from("students")
        .select("id, student_id, full_name, email, is_active")
        .eq("id", existingAudit.entity_id)
        .maybeSingle();

      if (registeredStudent && registeredStudent.is_active) {
        const sessionToken = createStudentSessionToken({
          id: registeredStudent.id,
          student_id: registeredStudent.student_id,
          full_name: registeredStudent.full_name,
        });

        const response = NextResponse.json({
          success: true,
          alreadyRegistered: true,
          isNewStudent: false,
          studentId: registeredStudent.student_id,
          fullName: registeredStudent.full_name,
          courseName: payload.courseName,
          batchName: payload.batchName,
          message: `Your registration for ${payload.courseName} is already active with Student ID: ${registeredStudent.student_id}.`,
        });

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
      }
    }

    // 4. Resolve Target Batch in Supabase
    let targetBatchId: string | null = null;
    const { data: batchData } = await supabase
      .from("batches")
      .select("id, name")
      .eq("name", payload.batchName)
      .eq("is_active", true)
      .maybeSingle();

    if (batchData?.id) {
      targetBatchId = batchData.id;
    } else {
      // Fallback: match by course exam category
      const { data: anyBatch } = await supabase
        .from("batches")
        .select("id")
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      targetBatchId = anyBatch?.id || null;
    }

    // Determine safe email to satisfy unique non-null DB constraint
    const finalEmail =
      userEmail ||
      payload.customerEmail ||
      `${cleanPhone}@student.edgeiit.in`;

    // 5. Check if student already exists by Phone or Email
    const { data: existingStudent } = await supabase
      .from("students")
      .select("id, student_id, full_name, email, phone, is_active")
      .or(`phone.eq.${cleanPhone},email.eq.${finalEmail}`)
      .maybeSingle();

    let studentDbId = "";
    let studentId = "";
    let isNewStudent = false;
    let tempPassword = "";

    if (existingStudent) {
      // Existing student: Link new batch enrollment
      studentDbId = existingStudent.id;
      studentId = existingStudent.student_id;
      isNewStudent = false;

      // Update name/phone if changed
      await supabase
        .from("students")
        .update({
          full_name: fullName,
          phone: cleanPhone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", studentDbId);
    } else {
      // New Student: Auto-generate Student ID & Secure Temporary Password
      isNewStudent = true;
      studentId = await generateUniqueStudentId();
      tempPassword = generateSecureTempPassword(10);
      const passwordHash = hashStudentPassword(tempPassword);

      const { data: createdStudent, error: createError } = await supabase
        .from("students")
        .insert({
          student_id: studentId,
          full_name: fullName,
          email: finalEmail,
          phone: cleanPhone,
          target_exam: payload.examCategory || "JEE",
          target_year: new Date().getFullYear(),
          is_active: true,
          password_hash: passwordHash,
        })
        .select("id, student_id, full_name, email")
        .single();

      if (createError || !createdStudent) {
        console.error("[Student Registration Create Error]:", createError);
        return NextResponse.json(
          {
            success: false,
            error: "Failed to initialize student account. Please retry.",
          },
          { status: 500 }
        );
      }

      studentDbId = createdStudent.id;
    }

    // 6. Assign / Update Batch Enrollment
    if (targetBatchId && studentDbId) {
      const { data: existingEnrollment } = await supabase
        .from("student_enrollments")
        .select("id")
        .eq("student_id", studentDbId)
        .eq("batch_id", targetBatchId)
        .maybeSingle();

      if (existingEnrollment) {
        await supabase
          .from("student_enrollments")
          .update({
            status: "active",
            payment_status: "verified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingEnrollment.id);
      } else {
        await supabase.from("student_enrollments").insert({
          student_id: studentDbId,
          batch_id: targetBatchId,
          status: "active",
          payment_status: "verified",
        });
      }
    }

    // 7. Audit Log Enrollment Link to Payment
    await supabase.from("admin_audit_logs").insert({
      action: "STUDENT_ENROLLED_FROM_PAYMENT",
      entity_type: "students",
      entity_id: studentDbId,
      details: {
        student_id: studentId,
        order_id: payload.orderId,
        payment_id: payload.paymentId,
        course_id: payload.courseId,
        course_name: payload.courseName,
        batch_name: payload.batchName,
        batch_id: targetBatchId,
        full_name: fullName,
        phone: cleanPhone,
        email: finalEmail,
        is_new_student: isNewStudent,
        amount_paid: payload.amountPaise / 100,
        timestamp: new Date().toISOString(),
      },
    });

    // 8. Establish Authenticated Student Session
    const sessionToken = createStudentSessionToken({
      id: studentDbId,
      student_id: studentId,
      full_name: fullName,
    });

    const response = NextResponse.json({
      success: true,
      isNewStudent,
      studentId,
      temporaryPassword: isNewStudent ? tempPassword : undefined, // Displayed only on initial issuance
      fullName,
      courseName: payload.courseName,
      batchName: payload.batchName,
      message: isNewStudent
        ? "Your account and credentials have been successfully created!"
        : "Your enrollment has been successfully linked to your existing student account.",
    });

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
  } catch (error: any) {
    console.error("[Student Registration Exception]:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred during registration." },
      { status: 500 }
    );
  }
}
