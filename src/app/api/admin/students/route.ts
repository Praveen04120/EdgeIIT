import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  generateSecureTempPassword,
  hashStudentPassword,
  insertStudentWithIdRetry,
} from "@/lib/studentAuth";
import {
  ADMIN_DUPLICATE_MOBILE_ERROR,
  buildPhoneOrFilter,
  isUniqueEmailViolation,
  isUniqueMobileViolation,
  normalizeStudentMobile,
} from "@/lib/phone";
import {
  getAllMentors,
  getAllStudentMentorAssignments,
  resolveEffectiveMentor,
  assignMentorToStudent,
  sanitizeMentor,
} from "@/lib/mentors";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import {
  bumpStudentSessionVersion,
  getStudentPaymentSummaries,
  getStudentReasonsMap,
  isPaymentStatusSuspending,
  normalizePaymentStatus,
  setStudentManualAmount,
  setStudentReasonForBuying,
  setStudentSuspensionReason,
} from "@/lib/studentAdminMeta";

// GET: List and filter students
export async function GET(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Student Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const targetExam = searchParams.get("target_exam")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "";
  const batchId = searchParams.get("batch_id")?.trim() || "";
  const assignedMentorFilter = searchParams.get("assigned_mentor")?.trim() || "";

  try {
    let query = supabase
      .from("students")
      .select(
        `
        id,
        student_id,
        full_name,
        email,
        phone,
        normalized_phone,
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
      .order("created_at", { ascending: false });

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

    if (targetExam) {
      query = query.eq("target_exam", targetExam);
    }

    if (status === "active") {
      query = query.eq("is_active", true);
    } else if (status === "suspended") {
      query = query.eq("is_active", false);
    }

    const { data: students, error } = await query;

    if (error) {
      console.error("[Students GET error]:", error);
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Filter by batch_id in memory if requested
    let result = students || [];
    if (batchId) {
      result = result.filter((s: { student_enrollments?: Array<{ batch_id: string }> }) =>
        s.student_enrollments?.some((e) => e.batch_id === batchId)
      );
    }

    // Part 6 + Phases 5 & 7: Enrich with Mentor Assignment, Verified Razorpay / Manual Amounts Paid & Reason for Buying
    const [mentors, mentorAssignments, paymentSummaries, reasonsMap] = await Promise.all([
      getAllMentors(supabase),
      getAllStudentMentorAssignments(supabase),
      getStudentPaymentSummaries(supabase, result),
      getStudentReasonsMap(supabase),
    ]);

    const enrichedStudents = result.map((s: any) => {
      const assignedMentorId = mentorAssignments.get(s.id) || "anyone";
      const resolution = resolveEffectiveMentor(assignedMentorId, mentors);
      const paySummary = paymentSummaries.get(s.id) || {
        razorpay_amount_paid: null,
        razorpay_payment_count: 0,
        razorpay_payment_ids: [],
        manual_amount_paid: null,
        manual_amount_updated_at: null,
        amount_paid_display: null,
        amount_paid_source: "none" as const,
      };
      const reasonEntry = reasonsMap.get(s.id);
      return {
        ...s,
        assigned_mentor_id: assignedMentorId,
        assigned_mentor_name: resolution.assignedMentor?.name || "Anyone",
        effective_mentor_name: resolution.displayEffectiveName,
        is_mentor_substituted: resolution.isSubstituted,
        razorpay_amount_paid: paySummary.razorpay_amount_paid,
        razorpay_payment_count: paySummary.razorpay_payment_count,
        manual_amount_paid: paySummary.manual_amount_paid,
        manual_amount_updated_at: paySummary.manual_amount_updated_at,
        amount_paid_display: paySummary.amount_paid_display,
        amount_paid_source: paySummary.amount_paid_source,
        reason_for_buying: reasonEntry?.reason || "",
        reason_updated_at: reasonEntry?.updated_at || null,
      };
    });

    let finalStudents = enrichedStudents;
    if (assignedMentorFilter && assignedMentorFilter !== "ALL") {
      if (assignedMentorFilter === "anyone") {
        finalStudents = enrichedStudents.filter(
          (s: any) => !s.assigned_mentor_id || s.assigned_mentor_id === "anyone"
        );
      } else {
        finalStudents = enrichedStudents.filter(
          (s: any) => s.assigned_mentor_id === assignedMentorFilter
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        students: finalStudents,
        mentors: mentors.filter((m) => m.is_active).map((m) => sanitizeMentor(m)),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// POST: Create new student with auto ID and secure temporary password
export async function POST(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Student Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const rawPhone = String(body.phone || "").trim();
    const parentPhone = String(body.parentPhone || "").trim();
    const targetExam = String(body.targetExam || "JEE").toUpperCase();
    const targetYear = parseInt(body.targetYear, 10) || new Date().getFullYear();
    const batchId = body.batchId || null;
    const paymentStatus = normalizePaymentStatus(body.paymentStatus || "verified");
    const shouldSuspendInitial = isPaymentStatusSuspending(paymentStatus);
    const manualAmountRaw =
      body.manualAmountPaid !== undefined && body.manualAmountPaid !== "" && body.manualAmountPaid !== null
        ? Number(body.manualAmountPaid)
        : null;
    const reasonForBuying = body.reasonForBuying ? String(body.reasonForBuying).trim() : "";

    if (manualAmountRaw !== null && (!Number.isFinite(manualAmountRaw) || manualAmountRaw < 0)) {
      return NextResponse.json(
        { success: false, error: "Amount paid must be a valid non-negative INR number." },
        { status: 400 }
      );
    }

    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ success: false, error: "Full name is required (min 2 chars)" }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ success: false, error: "Valid email is required" }, { status: 400 });
    }

    const phoneNorm = normalizeStudentMobile(rawPhone);
    if (!phoneNorm.ok) {
      return NextResponse.json({ success: false, error: phoneNorm.error }, { status: 400 });
    }

    // Application-level uniqueness check on canonical normalized mobile number
    const { data: existingPhoneOwner, error: phoneCheckError } = await supabase
      .from("students")
      .select("id")
      .or(buildPhoneOrFilter(phoneNorm.normalized))
      .limit(1)
      .maybeSingle();

    if (phoneCheckError) {
      console.error("[Admin Student Create Phone Check Error]:", phoneCheckError);
      return NextResponse.json(
        { success: false, error: "Unable to verify mobile number uniqueness. Please try again." },
        { status: 500 }
      );
    }

    if (existingPhoneOwner) {
      return NextResponse.json(
        { success: false, error: ADMIN_DUPLICATE_MOBILE_ERROR },
        { status: 409 }
      );
    }

    // Application-level uniqueness check on email
    const { data: existingEmailOwner, error: emailCheckError } = await supabase
      .from("students")
      .select("id")
      .eq("email", email)
      .limit(1)
      .maybeSingle();

    if (emailCheckError) {
      console.error("[Admin Student Create Email Check Error]:", emailCheckError);
      return NextResponse.json(
        { success: false, error: "Unable to verify email uniqueness. Please try again." },
        { status: 500 }
      );
    }

    if (existingEmailOwner) {
      return NextResponse.json(
        { success: false, error: "This email address is already registered with another student." },
        { status: 409 }
      );
    }

    // 1. Generate secure temporary password & hash it
    const temporaryPassword = generateSecureTempPassword(10);
    const passwordHash = hashStudentPassword(temporaryPassword);

    // 2. Insert student record with concurrent sequential Student ID retry safety
    const {
      data: newStudent,
      error: studentError,
      studentId,
    } = await insertStudentWithIdRetry<any>(
      supabase,
      (candidateStudentId) => ({
        student_id: candidateStudentId,
        full_name: fullName,
        email,
        phone: phoneNorm.display,
        normalized_phone: phoneNorm.normalized,
        parent_phone: parentPhone || null,
        target_exam: targetExam,
        target_year: targetYear,
        is_active: !shouldSuspendInitial,
        password_hash: passwordHash,
      }),
      "*"
    );

    if (studentError || !newStudent) {
      console.error("[Student Insert Error]:", studentError);
      if (isUniqueMobileViolation(studentError)) {
        return NextResponse.json(
          { success: false, error: ADMIN_DUPLICATE_MOBILE_ERROR },
          { status: 409 }
        );
      }
      if (isUniqueEmailViolation(studentError)) {
        return NextResponse.json(
          { success: false, error: "This email address is already registered with another student." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { success: false, error: studentError?.message || "Failed to create student." },
        { status: 400 }
      );
    }

    // 4. Enroll in batch if selected
    if (batchId) {
      const { error: enrollError } = await supabase.from("student_enrollments").insert({
        student_id: newStudent.id,
        batch_id: batchId,
        status: shouldSuspendInitial ? "suspended" : "active",
        payment_status: paymentStatus,
      });

      if (enrollError) {
        console.error("[Enrollment Insert Error]:", enrollError);
      }
    }

    if (shouldSuspendInitial) {
      await setStudentSuspensionReason(
        supabase,
        newStudent.id,
        paymentStatus === "pending" ? "pending_payment" : "refund"
      );
    }

    if (manualAmountRaw !== null) {
      await setStudentManualAmount(supabase, newStudent.id, manualAmountRaw);
    }
    if (reasonForBuying) {
      await setStudentReasonForBuying(supabase, newStudent.id, reasonForBuying);
    }

    // 5. Audit log
    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_STUDENT",
      entity_type: "students",
      entity_id: newStudent.id,
      details: {
        student_id: studentId,
        full_name: fullName,
        target_exam: targetExam,
        batch_id: batchId,
        payment_status: paymentStatus,
      },
    });

    return NextResponse.json({
      success: true,
      student: newStudent,
      temporaryPassword, // Displayed once to admin to share with student
      message: `Student account created with ID: ${studentId}`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create student";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT: Update student, toggle status, transfer batch, or reset password
export async function PUT(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Student Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const id = body.id;
    const action = body.action;

    if (!id) {
      return NextResponse.json({ success: false, error: "Student ID required" }, { status: 400 });
    }

    // Action A: Reset password
    if (action === "reset_password") {
      let finalPassword = "";
      if (body.newPassword && typeof body.newPassword === "string" && body.newPassword.trim().length >= 8) {
        finalPassword = body.newPassword.trim();
      } else {
        finalPassword = generateSecureTempPassword(10);
      }

      const newHash = hashStudentPassword(finalPassword);

      const { error } = await supabase
        .from("students")
        .update({ password_hash: newHash, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      await supabase.from("admin_audit_logs").insert({
        action: "RESET_PASSWORD",
        entity_type: "students",
        entity_id: id,
        details: { reset_timestamp: new Date().toISOString(), custom_set: Boolean(body.newPassword) },
      });

      return NextResponse.json({
        success: true,
        temporaryPassword: body.newPassword ? undefined : finalPassword,
        message: body.newPassword
          ? "Student password has been securely updated."
          : "Temporary password generated. Share this temporary password with the student.",
      });
    }

    // Action A2: Update Reason for Buying (Super Admin only)
    if (action === "update_reason") {
      const res = await setStudentReasonForBuying(supabase, id, String(body.reason_for_buying ?? body.reason ?? ""));
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        reason_for_buying: res.reason,
        reason_updated_at: res.updatedAt,
        message: "Reason for buying saved successfully.",
      });
    }

    // Action A3: Update Manual Payment Amount (Super Admin only; never alters Razorpay verified transactions)
    if (action === "update_manual_amount") {
      const { data: studentRec, error: stErr } = await supabase
        .from("students")
        .select("id, student_id")
        .eq("id", id)
        .maybeSingle();

      if (stErr || !studentRec) {
        return NextResponse.json({ success: false, error: "Student not found." }, { status: 404 });
      }

      const summaries = await getStudentPaymentSummaries(supabase, [studentRec]);
      const summary = summaries.get(studentRec.id);
      if (summary && summary.razorpay_payment_count > 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Cannot overwrite Amount Paid for a Razorpay-verified student. Verified Razorpay transactions remain read-only.",
          },
          { status: 409 }
        );
      }

      const rawVal = body.manual_amount_paid;
      const parsedAmount =
        rawVal === "" || rawVal === null || rawVal === undefined ? null : Number(rawVal);

      const res = await setStudentManualAmount(supabase, id, parsedAmount);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        manual_amount_paid: res.manualAmount ?? null,
        amount_paid_display: res.manualAmount ?? null,
        amount_paid_source: res.manualAmount !== null && res.manualAmount !== undefined ? "manual" : "none",
        message: "Manual payment amount updated successfully.",
      });
    }

    // Action B: Toggle status (activate / suspend)
    if (action === "toggle_status") {
      const newActive = Boolean(body.is_active);
      const { error } = await supabase
        .from("students")
        .update({ is_active: newActive, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      // Also update enrollments status & revoke active sessions when suspending
      await supabase
        .from("student_enrollments")
        .update({ status: newActive ? "active" : "suspended" })
        .eq("student_id", id);

      if (!newActive) {
        await Promise.all([
          bumpStudentSessionVersion(supabase, id, "admin_suspended"),
          setStudentSuspensionReason(supabase, id, "admin_suspended"),
        ]);
      } else {
        await setStudentSuspensionReason(supabase, id, null);
      }

      await supabase.from("admin_audit_logs").insert({
        action: newActive ? "ACTIVATE_STUDENT" : "SUSPEND_STUDENT",
        entity_type: "students",
        entity_id: id,
        details: { is_active: newActive },
      });

      return NextResponse.json({
        success: true,
        message: `Student account ${newActive ? "activated" : "suspended"} successfully.`,
      });
    }

    // Action C: Update details / transfer batch / update payment status
    const updatePayload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    // Full name validation
    if (body.full_name !== undefined) {
      const name = String(body.full_name).trim();
      if (!name || name.length < 2) {
        return NextResponse.json({ success: false, error: "Student full name is required (at least 2 characters)." }, { status: 400 });
      }
      updatePayload.full_name = name;
    }

    // Email validation and uniqueness check
    if (body.email !== undefined) {
      const email = String(body.email).trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        return NextResponse.json({ success: false, error: "Please provide a valid email address." }, { status: 400 });
      }

      // Check if another student has this email
      const { data: existingStudent, error: emailCheckError } = await supabase
        .from("students")
        .select("id, student_id, full_name")
        .eq("email", email)
        .neq("id", id)
        .maybeSingle();

      if (emailCheckError) {
        console.error("[Email check error]:", emailCheckError);
      } else if (existingStudent) {
        return NextResponse.json(
          {
            success: false,
            error: `Email address '${email}' is already in use by student ${existingStudent.full_name} (${existingStudent.student_id}).`,
          },
          { status: 400 }
        );
      }

      updatePayload.email = email;
    }

    // Mobile number validation & uniqueness enforcement (exclude own record ID)
    if (body.phone !== undefined) {
      const phoneNorm = normalizeStudentMobile(body.phone);
      if (!phoneNorm.ok) {
        return NextResponse.json({ success: false, error: phoneNorm.error }, { status: 400 });
      }

      const { data: conflictingStudent, error: phoneCheckError } = await supabase
        .from("students")
        .select("id")
        .or(buildPhoneOrFilter(phoneNorm.normalized))
        .neq("id", id)
        .limit(1)
        .maybeSingle();

      if (phoneCheckError) {
        console.error("[Admin Student Update Phone Check Error]:", phoneCheckError);
        return NextResponse.json(
          { success: false, error: "Unable to verify mobile number uniqueness. Please try again." },
          { status: 500 }
        );
      }

      if (conflictingStudent) {
        return NextResponse.json(
          { success: false, error: ADMIN_DUPLICATE_MOBILE_ERROR },
          { status: 409 }
        );
      }

      updatePayload.phone = phoneNorm.display;
      updatePayload.normalized_phone = phoneNorm.normalized;
    }

    // Parent phone validation
    if (body.parent_phone !== undefined) {
      const rawParentPhone = body.parent_phone ? String(body.parent_phone).trim() : "";
      if (rawParentPhone) {
        const parentDigits = rawParentPhone.replace(/\D/g, "");
        if (parentDigits.length < 10 || parentDigits.length > 15) {
          return NextResponse.json({ success: false, error: "Parent phone must be 10-15 digits if provided." }, { status: 400 });
        }
        updatePayload.parent_phone = rawParentPhone;
      } else {
        updatePayload.parent_phone = null;
      }
    }

    // Target exam
    if (body.target_exam !== undefined) {
      updatePayload.target_exam = body.target_exam;
    }

    // Target year
    if (body.target_year !== undefined) {
      const year = parseInt(body.target_year, 10);
      if (!isNaN(year)) {
        updatePayload.target_year = year;
      }
    }

    // Account access status & Phase 6 Payment Status enforcement
    let requestedActiveStatus: boolean | undefined = undefined;
    const normalizedRequestedPayment =
      body.payment_status !== undefined ? normalizePaymentStatus(String(body.payment_status)) : undefined;

    if (normalizedRequestedPayment !== undefined) {
      if (isPaymentStatusSuspending(normalizedRequestedPayment)) {
        // Pending or Refund ALWAYS suspends student access & revokes active sessions
        requestedActiveStatus = false;
      } else if (body.is_active === false) {
        requestedActiveStatus = false;
      } else {
        // Verified or Partial Payment keeps/restores active student access
        requestedActiveStatus = true;
      }
      updatePayload.is_active = requestedActiveStatus;
    } else if (body.is_active !== undefined) {
      requestedActiveStatus = Boolean(body.is_active);
      updatePayload.is_active = requestedActiveStatus;
    }

    // Update students table
    const { error: studentUpdateError } = await supabase
      .from("students")
      .update(updatePayload)
      .eq("id", id);

    if (studentUpdateError) {
      console.error("[Student update error]:", studentUpdateError);
      if (isUniqueMobileViolation(studentUpdateError)) {
        return NextResponse.json(
          { success: false, error: ADMIN_DUPLICATE_MOBILE_ERROR },
          { status: 409 }
        );
      }
      if (isUniqueEmailViolation(studentUpdateError)) {
        return NextResponse.json(
          { success: false, error: "This email address is already registered with another student." },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: false, error: studentUpdateError.message }, { status: 500 });
    }

    // Keep active enrollments status in sync + revoke sessions when suspended
    if (requestedActiveStatus !== undefined) {
      await supabase
        .from("student_enrollments")
        .update({ status: requestedActiveStatus ? "active" : "suspended" })
        .eq("student_id", id);

      if (!requestedActiveStatus) {
        const suspReason =
          normalizedRequestedPayment === "pending"
            ? "pending_payment"
            : normalizedRequestedPayment === "refunded"
            ? "refund"
            : "admin_suspended";
        await Promise.all([
          bumpStudentSessionVersion(supabase, id, suspReason),
          setStudentSuspensionReason(supabase, id, suspReason),
        ]);
      } else {
        await setStudentSuspensionReason(supabase, id, null);
      }
    }

    // Optional manual amount update inside Edit Student modal (refuses overwriting Razorpay verified records)
    if (body.manual_amount_paid !== undefined) {
      const { data: studentRec } = await supabase
        .from("students")
        .select("id, student_id")
        .eq("id", id)
        .maybeSingle();
      if (studentRec) {
        const summaries = await getStudentPaymentSummaries(supabase, [studentRec]);
        const summary = summaries.get(studentRec.id);
        if (!summary || summary.razorpay_payment_count === 0) {
          const parsed =
            body.manual_amount_paid === "" || body.manual_amount_paid === null
              ? null
              : Number(body.manual_amount_paid);
          const amtRes = await setStudentManualAmount(supabase, id, parsed);
          if (!amtRes.success) {
            return NextResponse.json({ success: false, error: amtRes.error }, { status: 400 });
          }
        }
      }
    }

    // Optional reason_for_buying update inside Edit Student modal
    if (body.reason_for_buying !== undefined) {
      const rRes = await setStudentReasonForBuying(supabase, id, String(body.reason_for_buying));
      if (!rRes.success) {
        return NextResponse.json({ success: false, error: rRes.error }, { status: 400 });
      }
    }

    // Handle batch assignment / transfer and payment status in student_enrollments
    if (body.batch_id !== undefined || body.payment_status !== undefined) {
      const { data: existingEnrollments } = await supabase
        .from("student_enrollments")
        .select("id, batch_id, status, payment_status")
        .eq("student_id", id);

      const activeEnrollment =
        existingEnrollments?.find((e) => e.status === "active") || existingEnrollments?.[0];

      if (body.batch_id) {
        // Verify batch exists
        const { data: batchExists } = await supabase
          .from("batches")
          .select("id, name")
          .eq("id", body.batch_id)
          .maybeSingle();

        if (!batchExists) {
          return NextResponse.json({ success: false, error: "The selected batch was not found in the database." }, { status: 400 });
        }

        if (activeEnrollment) {
          const enrollUpdate: Record<string, unknown> = {
            batch_id: body.batch_id,
            status: requestedActiveStatus === false ? "suspended" : "active",
            updated_at: new Date().toISOString(),
          };
          if (normalizedRequestedPayment !== undefined) {
            enrollUpdate.payment_status = normalizedRequestedPayment;
          }

          await supabase
            .from("student_enrollments")
            .update(enrollUpdate)
            .eq("id", activeEnrollment.id);

          // If multiple enrollments exist, supersede other active ones
          if (existingEnrollments && existingEnrollments.length > 1) {
            const otherActiveIds = existingEnrollments
              .filter((e) => e.id !== activeEnrollment.id && e.status === "active")
              .map((e) => e.id);
            if (otherActiveIds.length > 0) {
              await supabase
                .from("student_enrollments")
                .update({ status: "cancelled", updated_at: new Date().toISOString() })
                .in("id", otherActiveIds);
            }
          }
        } else {
          // No prior enrollment exists: insert new
          const normPayment = normalizedRequestedPayment || "verified";
          await supabase.from("student_enrollments").insert({
            student_id: id,
            batch_id: body.batch_id,
            status: requestedActiveStatus === false ? "suspended" : "active",
            payment_status: normPayment,
          });
        }
      } else if (body.batch_id === "") {
        // Admin unassigned student from batch: mark active enrollments as cancelled
        if (existingEnrollments && existingEnrollments.length > 0) {
          await supabase
            .from("student_enrollments")
            .update({ status: "cancelled", updated_at: new Date().toISOString() })
            .eq("student_id", id);
        }
      } else if (normalizedRequestedPayment !== undefined && activeEnrollment) {
        await supabase
          .from("student_enrollments")
          .update({
            payment_status: normalizedRequestedPayment,
            status: requestedActiveStatus === false ? "suspended" : "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", activeEnrollment.id);
      }
    }

    // Handle Mentor Assignment (Part 6.3)
    if (body.assigned_mentor_id !== undefined) {
      await assignMentorToStudent(supabase, id, String(body.assigned_mentor_id).trim());
    }

    // Fetch refreshed, authentic student record from database
    const { data: updatedStudent, error: fetchUpdatedError } = await supabase
      .from("students")
      .select(`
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
      `)
      .eq("id", id)
      .single();

    if (fetchUpdatedError) {
      console.error("[Fetch updated student error]:", fetchUpdatedError);
    }

    // Resolve mentor details, payment summary, and reason for response
    const [mentors, mentorAssignments, updatedPaySummaries, updatedReason] = await Promise.all([
      getAllMentors(supabase),
      getAllStudentMentorAssignments(supabase),
      updatedStudent ? getStudentPaymentSummaries(supabase, [updatedStudent]) : Promise.resolve(new Map()),
      updatedStudent ? getStudentReasonsMap(supabase) : Promise.resolve(new Map()),
    ]);
    const currentMentorId = mentorAssignments.get(id) || "anyone";
    const mentorResolution = resolveEffectiveMentor(currentMentorId, mentors);
    const paySummary = updatedStudent ? updatedPaySummaries.get(updatedStudent.id) : undefined;
    const reasonEntry = updatedStudent ? updatedReason.get(updatedStudent.id) : undefined;

    const enrichedStudent = updatedStudent
      ? {
          ...updatedStudent,
          assigned_mentor_id: currentMentorId,
          assigned_mentor_name: mentorResolution.assignedMentor?.name || "Anyone",
          effective_mentor_name: mentorResolution.displayEffectiveName,
          is_mentor_substituted: mentorResolution.isSubstituted,
          razorpay_amount_paid: paySummary?.razorpay_amount_paid ?? null,
          razorpay_payment_count: paySummary?.razorpay_payment_count ?? 0,
          manual_amount_paid: paySummary?.manual_amount_paid ?? null,
          manual_amount_updated_at: paySummary?.manual_amount_updated_at ?? null,
          amount_paid_display: paySummary?.amount_paid_display ?? null,
          amount_paid_source: paySummary?.amount_paid_source ?? "none",
          reason_for_buying: reasonEntry?.reason || "",
          reason_updated_at: reasonEntry?.updated_at || null,
        }
      : updatedStudent;

    await supabase.from("admin_audit_logs").insert({
      action: "UPDATE_STUDENT",
      entity_type: "students",
      entity_id: id,
      details: {
        ...updatePayload,
        batch_id: body.batch_id,
        payment_status: body.payment_status,
        assigned_mentor_id: body.assigned_mentor_id,
      },
    });

    return NextResponse.json({
      success: true,
      student: enrichedStudent,
      message: `Student details for ${updatedStudent?.full_name || body.full_name || "student"} updated successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update student";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE: Safe two-step student deletion with dependency handling
export async function DELETE(request: NextRequest) {
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (adminSession.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Student Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing student ID" }, { status: 400 });
    }

    // 1. Fetch student to verify existence and gather metadata
    const { data: student, error: fetchErr } = await supabase
      .from("students")
      .select("id, student_id, full_name, email, phone, target_exam, target_year")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !student) {
      return NextResponse.json({ success: false, error: "Student not found or already deleted." }, { status: 404 });
    }

    // 2. Gather dependency metrics for audit log
    const [{ count: attemptsCount }, { count: enrollmentsCount }, { count: couponCount }] = await Promise.all([
      supabase.from("exam_attempts").select("id", { count: "exact", head: true }).eq("student_id", id),
      supabase.from("student_enrollments").select("id", { count: "exact", head: true }).eq("student_id", id),
      supabase.from("coupon_redemptions").select("id", { count: "exact", head: true }).eq("student_id", id),
    ]);

    // 3. Remove access assignments
    await Promise.all([
      supabase.from("test_assignments").delete().eq("student_id", id),
      supabase.from("resource_assignments").delete().eq("student_id", id),
    ]);

    // 4. Delete student record
    // Note: Database foreign keys cascade enrollments and attempts; coupon_redemptions has ON DELETE SET NULL
    const { error: delError } = await supabase.from("students").delete().eq("id", id);
    if (delError) {
      console.error("[Student Delete Error]:", delError);
      return NextResponse.json({ success: false, error: delError.message }, { status: 500 });
    }

    // 5. Record permanent audit entry
    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_STUDENT",
      entity_type: "students",
      entity_id: id,
      details: {
        student_id: student.student_id,
        full_name: student.full_name,
        email: student.email,
        phone: student.phone,
        target_exam: student.target_exam,
        target_year: student.target_year,
        historical_attempts_count: attemptsCount || 0,
        historical_enrollments_count: enrollmentsCount || 0,
        historical_coupon_redemptions: couponCount || 0,
        timestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      message: `Student account ${student.full_name} (${student.student_id}) has been permanently deleted. Historical financial records and redemption audit trails remain safely preserved.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete student";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
