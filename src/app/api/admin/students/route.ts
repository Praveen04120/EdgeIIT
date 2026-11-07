import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  generateSecureTempPassword,
  hashStudentPassword,
  generateUniqueStudentId,
} from "@/lib/studentAuth";

// GET: List and filter students
export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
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
      query = query.or(
        `full_name.ilike.%${search}%,student_id.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%`
      );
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

    return NextResponse.json(
      { success: true, students: result },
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
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const parentPhone = String(body.parentPhone || "").trim();
    const targetExam = String(body.targetExam || "JEE").toUpperCase();
    const targetYear = parseInt(body.targetYear, 10) || new Date().getFullYear();
    const batchId = body.batchId || null;
    const paymentStatus = body.paymentStatus || "verified";

    if (!fullName || fullName.length < 2) {
      return NextResponse.json({ success: false, error: "Full name is required (min 2 chars)" }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ success: false, error: "Valid email is required" }, { status: 400 });
    }
    if (!phone || phone.length < 10) {
      return NextResponse.json({ success: false, error: "Valid 10-digit phone number is required" }, { status: 400 });
    }

    // 1. Generate unique Student ID
    const studentId = await generateUniqueStudentId();

    // 2. Generate secure temporary password & hash it
    const temporaryPassword = generateSecureTempPassword(10);
    const passwordHash = hashStudentPassword(temporaryPassword);

    // 3. Insert student record
    const { data: newStudent, error: studentError } = await supabase
      .from("students")
      .insert({
        student_id: studentId,
        full_name: fullName,
        email,
        phone,
        parent_phone: parentPhone || null,
        target_exam: targetExam,
        target_year: targetYear,
        is_active: true,
        password_hash: passwordHash,
      })
      .select()
      .single();

    if (studentError) {
      console.error("[Student Insert Error]:", studentError);
      return NextResponse.json({ success: false, error: studentError.message }, { status: 400 });
    }

    // 4. Enroll in batch if selected
    if (batchId) {
      const { error: enrollError } = await supabase.from("student_enrollments").insert({
        student_id: newStudent.id,
        batch_id: batchId,
        status: "active",
        payment_status: paymentStatus,
      });

      if (enrollError) {
        console.error("[Enrollment Insert Error]:", enrollError);
      }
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

      // Also update enrollments status
      await supabase
        .from("student_enrollments")
        .update({ status: newActive ? "active" : "suspended" })
        .eq("student_id", id);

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

    // Mobile number validation
    if (body.phone !== undefined) {
      const rawPhone = String(body.phone).trim();
      const digitsOnly = rawPhone.replace(/\D/g, "");
      if (digitsOnly.length < 10 || digitsOnly.length > 15) {
        return NextResponse.json({ success: false, error: "Please provide a valid 10-15 digit mobile number." }, { status: 400 });
      }
      updatePayload.phone = rawPhone;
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

    // Account access status
    if (body.is_active !== undefined) {
      const active = Boolean(body.is_active);
      updatePayload.is_active = active;

      // Keep active enrollments status in sync
      await supabase
        .from("student_enrollments")
        .update({ status: active ? "active" : "suspended" })
        .eq("student_id", id);
    }

    // Update students table
    const { error: studentUpdateError } = await supabase
      .from("students")
      .update(updatePayload)
      .eq("id", id);

    if (studentUpdateError) {
      console.error("[Student update error]:", studentUpdateError);
      return NextResponse.json({ success: false, error: studentUpdateError.message }, { status: 500 });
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
            status: body.is_active === false ? "suspended" : "active",
            updated_at: new Date().toISOString(),
          };
          if (body.payment_status) {
            enrollUpdate.payment_status = body.payment_status === "rejected" ? "refunded" : body.payment_status;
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
          const normPayment = body.payment_status === "rejected" ? "refunded" : (body.payment_status || "verified");
          await supabase.from("student_enrollments").insert({
            student_id: id,
            batch_id: body.batch_id,
            status: body.is_active === false ? "suspended" : "active",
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
      } else if (body.payment_status && activeEnrollment) {
        const normPayment = body.payment_status === "rejected" ? "refunded" : body.payment_status;
        await supabase
          .from("student_enrollments")
          .update({
            payment_status: normPayment,
            updated_at: new Date().toISOString(),
          })
          .eq("id", activeEnrollment.id);
      }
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

    await supabase.from("admin_audit_logs").insert({
      action: "UPDATE_STUDENT",
      entity_type: "students",
      entity_id: id,
      details: {
        ...updatePayload,
        batch_id: body.batch_id,
        payment_status: body.payment_status,
      },
    });

    return NextResponse.json({
      success: true,
      student: updatedStudent,
      message: `Student details for ${updatedStudent?.full_name || body.full_name || "student"} updated successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update student";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE: Safe two-step student deletion with dependency handling
export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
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
