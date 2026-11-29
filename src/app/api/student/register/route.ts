export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import {
  STUDENT_COOKIE_NAME,
  STUDENT_SESSION_MAX_AGE_SECONDS,
  createStudentSessionToken,
  generateSecureTempPassword,
  hashStudentPassword,
  insertStudentWithIdRetry,
  verifyRegistrationToken,
} from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { syncStudentWithCouponRedemption } from "@/lib/coupons";
import {
  STUDENT_DUPLICATE_MOBILE_ERROR,
  buildPhoneOrFilter,
  isUniqueMobileViolation,
  normalizeStudentMobile,
} from "@/lib/phone";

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
    const phoneNorm = normalizeStudentMobile(body.phone);
    const cleanPhone = phoneNorm.ok ? phoneNorm.normalized : "";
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

    if (!phoneNorm.ok) {
      return NextResponse.json(
        { success: false, error: phoneNorm.error },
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

    // Helper: Detect legacy placeholder/mock test accounts from initial development
    const isLegacyTestStudentRecord = (st: { full_name?: string | null; email?: string | null; student_id?: string | null }): boolean => {
      const name = String(st.full_name || "").trim().toLowerCase();
      const email = String(st.email || "").trim().toLowerCase();
      if (name === "test" || name === "testing" || name === "test user" || name === "test student" || /^test\s+id/i.test(name)) {
        return true;
      }
      if (/^test\d*@gmail\.com$/i.test(email) || email === "test@gmail.com") {
        return true;
      }
      return false;
    };

    // 4.1 Check if an existing student with this phone number is purchasing another batch or re-completing registration
    const { data: matchedPhoneOwner, error: phoneCheckError } = await supabase
      .from("students")
      .select("id, student_id, full_name, email, is_active, target_exam")
      .or(buildPhoneOrFilter(cleanPhone))
      .limit(1)
      .maybeSingle();

    if (phoneCheckError) {
      console.error("[Student Register Phone Check Error]:", phoneCheckError);
      return NextResponse.json(
        { success: false, error: "Unable to verify registration details. Please try again." },
        { status: 500 }
      );
    }

    let existingPhoneOwner = matchedPhoneOwner;

    // Strict Rule: Never hijack a real purchaser into an old test/mock student account.
    // If the matched account is a legacy test record, archive its dummy phone number so the authentic purchaser receives their own Student ID.
    if (existingPhoneOwner && isLegacyTestStudentRecord(existingPhoneOwner)) {
      console.log(`[Student Register] Archiving legacy test account ${existingPhoneOwner.student_id} (${existingPhoneOwner.full_name}) to free phone ${cleanPhone}`);
      const numSuffix = String(existingPhoneOwner.student_id).replace(/\D/g, "").slice(-4).padStart(4, "0");
      const archivedPhone = `999999${numSuffix}`;
      await supabase
        .from("students")
        .update({
          phone: archivedPhone,
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingPhoneOwner.id);

      existingPhoneOwner = null;
    }

    if (existingPhoneOwner && existingPhoneOwner.is_active) {
      // Check if this is the same student purchasing another batch / re-registering,
      // or a different user attempting to register with an already claimed mobile number.
      const existingName = (existingPhoneOwner.full_name || "").trim().toLowerCase();
      const inputName = fullName.toLowerCase();

      const nameMatches =
        existingName === inputName ||
        existingName.includes(inputName) ||
        inputName.includes(existingName);

      if (!nameMatches) {
        return NextResponse.json(
          { success: false, error: STUDENT_DUPLICATE_MOBILE_ERROR },
          { status: 409 }
        );
      }

      // Authenticated returning student flow: Update profile with submitted legal name & password if provided
      const rawCustomPassword = String(body.preferredPassword || body.password || "").trim();
      let updatedPasswordHash: string | undefined = undefined;
      if (rawCustomPassword) {
        if (rawCustomPassword.length < 8) {
          return NextResponse.json(
            { success: false, error: "Password must be at least 8 characters in length." },
            { status: 400 }
          );
        }
        updatedPasswordHash = hashStudentPassword(rawCustomPassword);
      }

      const profileUpdates: Record<string, any> = {
        full_name: fullName,
        target_exam: payload.examCategory || existingPhoneOwner.target_exam || "JEE",
        updated_at: new Date().toISOString(),
      };
      if (updatedPasswordHash) {
        profileUpdates.password_hash = updatedPasswordHash;
      }
      if (userEmail && userEmail.includes("@") && userEmail !== existingPhoneOwner.email) {
        const { data: existingEmail } = await supabase
          .from("students")
          .select("id")
          .eq("email", userEmail)
          .neq("id", existingPhoneOwner.id)
          .maybeSingle();
        if (!existingEmail) {
          profileUpdates.email = userEmail;
        }
      }

      await supabase.from("students").update(profileUpdates).eq("id", existingPhoneOwner.id);

      // Idempotently enroll in target batch if not already enrolled
      if (targetBatchId) {
        const { data: existingEnrollment } = await supabase
          .from("student_enrollments")
          .select("id")
          .eq("student_id", existingPhoneOwner.id)
          .eq("batch_id", targetBatchId)
          .maybeSingle();

        if (!existingEnrollment) {
          await supabase.from("student_enrollments").insert({
            student_id: existingPhoneOwner.id,
            batch_id: targetBatchId,
            status: "active",
            payment_status: "verified",
          });
        }
      }

      const resolvedStudentEmail = profileUpdates.email || userEmail || existingPhoneOwner.email;

      // Record audit link for payment with authentic purchaser details
      await supabase.from("admin_audit_logs").insert({
        action: "STUDENT_ENROLLED_FROM_PAYMENT",
        entity_type: "students",
        entity_id: existingPhoneOwner.id,
        details: {
          student_id: existingPhoneOwner.student_id,
          order_id: payload.orderId,
          payment_id: payload.paymentId,
          course_id: payload.courseId,
          course_name: payload.courseName,
          batch_name: payload.batchName,
          batch_id: targetBatchId,
          full_name: fullName,
          phone: cleanPhone,
          email: resolvedStudentEmail,
          is_new_student: false,
          amount_paid: payload.amountPaise / 100,
          timestamp: new Date().toISOString(),
        },
      });

      // Sync coupon redemption with authentic purchaser details
      if (payload.paymentId) {
        await syncStudentWithCouponRedemption({
          paymentId: payload.paymentId,
          studentId: existingPhoneOwner.student_id,
          studentName: fullName,
          studentEmail: resolvedStudentEmail,
          studentPhone: cleanPhone,
          batchId: targetBatchId || undefined,
        }).catch((err) => console.warn("[Coupon Redemption Sync Warning]:", err));
      }

      // Establish authenticated session with authentic purchaser details
      const sessionToken = createStudentSessionToken({
        id: existingPhoneOwner.id,
        student_id: existingPhoneOwner.student_id,
        full_name: fullName,
      });

      const response = NextResponse.json({
        success: true,
        alreadyRegistered: true,
        isNewStudent: false,
        studentId: existingPhoneOwner.student_id,
        fullName: fullName,
        courseName: payload.courseName,
        batchName: payload.batchName,
        message: `Your account is active! Course ${payload.courseName} has been enrolled under Student ID: ${existingPhoneOwner.student_id}.`,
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

    // 6. Handle password setup: student preferred password (new flow) or generated temporary (fallback)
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

    // Determine base email & whether unique alias suffixing is needed
    const rawCandidateEmail = userEmail || payload.customerEmail || "";
    let needsEmailAlias = false;
    if (rawCandidateEmail && rawCandidateEmail.includes("@")) {
      const { data: existingWithEmail } = await supabase
        .from("students")
        .select("id")
        .eq("email", rawCandidateEmail)
        .maybeSingle();
      needsEmailAlias = Boolean(existingWithEmail);
    }

    // 7. Insert new Student record in Supabase (retries automatically if sequential student_id races)
    const { data: createdStudent, error: createError } = await insertStudentWithIdRetry<{
      id: string;
      student_id: string;
      full_name: string;
      email: string;
    }>(
      supabase,
      (candidateStudentId) => {
        const studentSuffix = candidateStudentId.toLowerCase().replace(/[^a-z0-9]/g, "");
        let resolvedEmail = rawCandidateEmail;
        if (resolvedEmail && resolvedEmail.includes("@")) {
          if (needsEmailAlias) {
            const [localPart, domain] = resolvedEmail.split("@");
            resolvedEmail = `${localPart}+${studentSuffix}@${domain}`;
          }
        } else {
          resolvedEmail = `${cleanPhone}.${studentSuffix}@student.edgeiit.in`;
        }

        return {
          student_id: candidateStudentId,
          full_name: fullName,
          email: resolvedEmail,
          phone: phoneNorm.display,
          normalized_phone: cleanPhone,
          target_exam: payload.examCategory || "JEE",
          target_year: new Date().getFullYear(),
          is_active: true,
          password_hash: passwordHash,
        };
      },
      "id, student_id, full_name, email"
    );

    if (createError || !createdStudent) {
      console.error("[Student Registration Create Error]:", createError);
      if (isUniqueMobileViolation(createError)) {
        return NextResponse.json(
          { success: false, error: STUDENT_DUPLICATE_MOBILE_ERROR },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          error: "Failed to initialize student account. Please retry.",
        },
        { status: 500 }
      );
    }

    const studentId = createdStudent.student_id;
    const finalEmail = createdStudent.email;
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
        batchId: targetBatchId || undefined,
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
