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
import { syncStudentWithCouponRedemption } from "@/lib/coupons";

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

    const token = String(body.token || body.registrationToken || "").trim();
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

    // 5. Handle password setup: student preferred password (new flow) or generated temporary (fallback)
    const rawCustomPassword = String(body.preferredPassword || body.password || "").trim();
    let tempPassword: string | undefined = undefined;
    let passwordHash = "";

    if (rawCustomPassword) {
      if (rawCustomPassword.length < 8) {
        return NextResponse.json(
          { success: false, error: "Password must be at least 8 characters in length." },
          { status: 400 }
        );
      }
      passwordHash = hashStudentPassword(rawCustomPassword);
    } else {
      tempPassword = generateSecureTempPassword(10);
      passwordHash = hashStudentPassword(tempPassword);
    }

    const studentId = await generateUniqueStudentId();

    // Determine unique email to safely satisfy database schema constraints without collisions
    let finalEmail = userEmail || payload.customerEmail || "";
    if (finalEmail && finalEmail.includes("@")) {
      const { data: existingWithEmail } = await supabase
        .from("students")
        .select("id")
        .eq("email", finalEmail)
        .maybeSingle();

      if (existingWithEmail) {
        const [localPart, domain] = finalEmail.split("@");
        const studentSuffix = studentId.toLowerCase().replace(/[^a-z0-9]/g, "");
        finalEmail = `${localPart}+${studentSuffix}@${domain}`;
      }
    } else {
      const studentSuffix = studentId.toLowerCase().replace(/[^a-z0-9]/g, "");
      finalEmail = `${cleanPhone}.${studentSuffix}@student.edgeiit.in`;
    }

    // 6. Insert new Student record in Supabase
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

    const studentDbId = createdStudent.id;

    // 7. Assign Course Enrollment in Supabase
    if (targetBatchId && studentDbId) {
      await supabase.from("student_enrollments").insert({
        student_id: studentDbId,
        batch_id: targetBatchId,
        status: "active",
        payment_status: "verified",
      });
    }

    // 8. Audit Log Enrollment Link to Payment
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
        is_new_student: true,
        amount_paid: payload.amountPaise / 100,
        timestamp: new Date().toISOString(),
      },
    });

    // 8.1 Sync Student ID with Coupon Redemption if payment was discounted by coupon
    if (payload.paymentId) {
      await syncStudentWithCouponRedemption({
        paymentId: payload.paymentId,
        studentId: studentId,
        studentName: fullName,
        studentEmail: finalEmail,
        studentPhone: cleanPhone,
      }).catch((syncErr) => {
        console.warn("[Coupon Redemption Student Sync Warning]:", syncErr);
      });
    }

    // 9. Establish Authenticated Student Session for the newly created student
    const sessionToken = createStudentSessionToken({
      id: studentDbId,
      student_id: studentId,
      full_name: fullName,
    });

    const response = NextResponse.json({
      success: true,
      isNewStudent: true,
      studentId,
      temporaryPassword: tempPassword,
      fullName,
      courseName: payload.courseName,
      batchName: payload.batchName,
      message: "Your account and credentials have been successfully created!",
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
