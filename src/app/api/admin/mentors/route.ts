export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  assignMentorToStudent,
  checkMentorDeletionDependencies,
  createMentor,
  deleteMentorPermanently,
  getAllMentors,
  getAllStudentMentorAssignments,
  sanitizeMentor,
  updateMentor,
} from "@/lib/mentors";
import {
  formatMentorCredentialsText,
  generateSecureMentorPassword,
  generateUniqueMentorCode,
  hashMentorPassword,
} from "@/lib/mentorAuth";
import { fetchAllCounsellingBookings } from "@/lib/counsellingSchedule";
import { getMentorGateStatus } from "@/lib/securityCredentials";

function normalizePhoneDigits(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
}

export async function GET(request: NextRequest) {
  const session = await getVerifiedAdminSession(request);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Mentor Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");
  const mentorId = searchParams.get("mentorId");

  if (action === "check_dependencies" && mentorId) {
    try {
      const depCheck = await checkMentorDeletionDependencies(supabase, mentorId);
      return NextResponse.json({ success: true, ...depCheck });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to check dependencies";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  }

  if (action === "details" && mentorId) {
    try {
      const [mentors, assignments, allBookings, studentsRes] = await Promise.all([
        getAllMentors(supabase),
        getAllStudentMentorAssignments(supabase),
        fetchAllCounsellingBookings(supabase),
        supabase
          .from("students")
          .select(
            "id, student_id, full_name, email, phone, target_exam, target_year, is_active, student_enrollments(id, batch_id, status, batches(id, name))"
          )
          .order("full_name", { ascending: true }),
      ]);

      const mentor = mentors.find((m) => m.id === mentorId);
      if (!mentor) {
        return NextResponse.json({ success: false, error: "Mentor not found." }, { status: 404 });
      }

      const assignedStudentIds = new Set<string>();
      for (const [sid, mid] of assignments.entries()) {
        if (mid === mentorId) assignedStudentIds.add(sid);
      }

      const allStudents = (studentsRes.data || []).map((s: any) => {
        const enr = s.student_enrollments?.find((e: any) => e.status === "active") || s.student_enrollments?.[0];
        const currentMentorId = assignments.get(s.id) || "anyone";
        const currentMentor = mentors.find((m) => m.id === currentMentorId);
        return {
          id: s.id,
          student_id: s.student_id,
          full_name: s.full_name,
          email: s.email,
          phone: s.phone,
          target_exam: s.target_exam,
          batch_name: enr?.batches?.name || "Unassigned",
          is_active: s.is_active,
          assigned_mentor_id: currentMentorId,
          assigned_mentor_name: currentMentor?.name || "Anyone",
        };
      });

      const assignedStudents = allStudents.filter((s) => assignedStudentIds.has(s.id));
      const bookings = allBookings.filter((b) => assignedStudentIds.has(b.student_id));

      return NextResponse.json({
        success: true,
        mentor: sanitizeMentor(mentor),
        assignedStudents,
        allStudents,
        bookings,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed loading mentor details";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  }

  try {
    const [mentors, assignments, allBookings, gateStatus] = await Promise.all([
      getAllMentors(supabase),
      getAllStudentMentorAssignments(supabase),
      fetchAllCounsellingBookings(supabase),
      getMentorGateStatus(supabase),
    ]);

    const countByMentor = new Map<string, number>();
    for (const [, mid] of assignments.entries()) {
      if (mid && mid !== "anyone") {
        countByMentor.set(mid, (countByMentor.get(mid) || 0) + 1);
      }
    }

    const bookingsByMentor = new Map<string, number>();
    for (const b of allBookings) {
      const assignedMid = assignments.get(b.student_id);
      if (assignedMid && assignedMid !== "anyone") {
        bookingsByMentor.set(assignedMid, (bookingsByMentor.get(assignedMid) || 0) + 1);
      }
    }

    const safeMentors = mentors.map((m) => ({
      ...sanitizeMentor(m),
      assigned_students_count: countByMentor.get(m.id) || 0,
      bookings_count: bookingsByMentor.get(m.id) || 0,
    }));

    return NextResponse.json({
      success: true,
      mentors: safeMentors,
      mentorPortalGate: gateStatus,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load mentors";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getVerifiedAdminSession(request);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Mentor Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const college = String(body.college || "").trim();
    const phoneRaw = String(body.phone || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const notes = String(body.notes || "").trim();

    if (!name || name.length < 2) {
      return NextResponse.json({ success: false, error: "Full name is required (min 2 characters)." }, { status: 400 });
    }
    if (!college || college.length < 2) {
      return NextResponse.json({ success: false, error: "College is required." }, { status: 400 });
    }
    const phoneDigits = normalizePhoneDigits(phoneRaw);
    if (!phoneDigits || phoneDigits.length < 10 || phoneDigits.length > 15) {
      return NextResponse.json({ success: false, error: "A valid mobile number (10–15 digits) is required." }, { status: 400 });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      return NextResponse.json({ success: false, error: "A valid email address is required." }, { status: 400 });
    }

    const existingMentors = await getAllMentors(supabase);
    const dupEmail = existingMentors.find((m) => (m.email || "").trim().toLowerCase() === email);
    if (dupEmail) {
      return NextResponse.json(
        { success: false, error: `A mentor with email "${email}" already exists (${dupEmail.name}).` },
        { status: 409 }
      );
    }
    const dupPhone = existingMentors.find(
      (m) => m.phone && normalizePhoneDigits(m.phone) === phoneDigits
    );
    if (dupPhone) {
      return NextResponse.json(
        { success: false, error: `A mentor with mobile number "${phoneRaw}" already exists (${dupPhone.name}).` },
        { status: 409 }
      );
    }

    const mentorCode = generateUniqueMentorCode(existingMentors);
    const temporaryPassword = generateSecureMentorPassword(12);
    const passwordHash = hashMentorPassword(temporaryPassword);

    const result = await createMentor(supabase, {
      name,
      college,
      email,
      phone: phoneRaw,
      notes: notes || `IITian Mentor — ${college}`,
      mentor_code: mentorCode,
      password_hash: passwordHash,
    });

    if (!result.success || !result.mentor) {
      return NextResponse.json({ success: false, error: result.error || "Failed creating mentor." }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Mentor ${result.mentor.name} created with ID ${mentorCode}.`,
      mentor: sanitizeMentor(result.mentor),
      credentials: {
        mentorCode,
        temporaryPassword,
        copyText: formatMentorCredentialsText({
          name: result.mentor.name,
          college,
          mentorCode,
          temporaryPassword,
        }),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create mentor";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getVerifiedAdminSession(request);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Mentor Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const action = body.action as string | undefined;

    // Assign / Reassign / Unassign student safely without deleting student or mentor
    if (action === "assign_student" || action === "unassign_student") {
      const studentId = String(body.studentId || "").trim();
      const targetMentorId = action === "unassign_student" ? "anyone" : String(body.mentorId || "").trim();
      if (!studentId || !targetMentorId) {
        return NextResponse.json(
          { success: false, error: "Student ID and Mentor ID are required." },
          { status: 400 }
        );
      }

      if (targetMentorId !== "anyone") {
        const mentors = await getAllMentors(supabase);
        if (!mentors.some((m) => m.id === targetMentorId)) {
          return NextResponse.json({ success: false, error: "Target mentor not found." }, { status: 404 });
        }
      }

      const res = await assignMentorToStudent(supabase, studentId, targetMentorId);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 500 });
      }
      return NextResponse.json({
        success: true,
        message:
          action === "unassign_student"
            ? "Student removed from mentor assignment. Student and history remain preserved."
            : "Student mentor assignment updated successfully.",
      });
    }

    const mentorId = String(body.mentorId || "").trim();
    if (!mentorId) {
      return NextResponse.json({ success: false, error: "Mentor ID is required." }, { status: 400 });
    }

    // Reset Mentor Password (generates new temp password + invalidates all mentor sessions)
    if (action === "reset_password") {
      const mentors = await getAllMentors(supabase);
      const existing = mentors.find((m) => m.id === mentorId);
      if (!existing) {
        return NextResponse.json({ success: false, error: "Mentor not found." }, { status: 404 });
      }

      const mentorCode = existing.mentor_code || generateUniqueMentorCode(mentors);
      const temporaryPassword = generateSecureMentorPassword(12);
      const passwordHash = hashMentorPassword(temporaryPassword);
      const nextSessionVersion = (existing.session_version ?? 1) + 1;

      const result = await updateMentor(supabase, mentorId, {
        mentor_code: mentorCode,
        password_hash: passwordHash,
        session_version: nextSessionVersion,
      });

      if (!result.success || !result.mentor) {
        return NextResponse.json({ success: false, error: result.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `Password reset for ${existing.name}. Previous sessions invalidated.`,
        mentor: sanitizeMentor(result.mentor),
        credentials: {
          mentorCode,
          temporaryPassword,
          copyText: formatMentorCredentialsText({
            name: existing.name,
            college: existing.college || "—",
            mentorCode,
            temporaryPassword,
          }),
        },
      });
    }

    const mentors = await getAllMentors(supabase);
    const existing = mentors.find((m) => m.id === mentorId);
    if (!existing) {
      return NextResponse.json({ success: false, error: "Mentor record not found." }, { status: 404 });
    }

    const updates: Record<string, any> = {};
    if (body.name !== undefined) {
      const n = String(body.name).trim();
      if (!n || n.length < 2) {
        return NextResponse.json({ success: false, error: "Mentor name must be at least 2 characters." }, { status: 400 });
      }
      updates.name = n;
    }
    if (body.college !== undefined) updates.college = String(body.college).trim();
    if (body.email !== undefined) {
      const em = String(body.email).trim().toLowerCase();
      if (em) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(em)) {
          return NextResponse.json({ success: false, error: "Please enter a valid email address." }, { status: 400 });
        }
        const dup = mentors.find((m) => m.id !== mentorId && (m.email || "").trim().toLowerCase() === em);
        if (dup) {
          return NextResponse.json({ success: false, error: `Email "${em}" is already used by ${dup.name}.` }, { status: 409 });
        }
      }
      updates.email = em;
    }
    if (body.phone !== undefined) {
      const ph = String(body.phone).trim();
      if (ph) {
        const digits = normalizePhoneDigits(ph);
        if (digits.length < 10 || digits.length > 15) {
          return NextResponse.json({ success: false, error: "Phone number must be 10–15 digits." }, { status: 400 });
        }
        const dup = mentors.find((m) => m.id !== mentorId && m.phone && normalizePhoneDigits(m.phone) === digits);
        if (dup) {
          return NextResponse.json({ success: false, error: `Mobile number "${ph}" is already used by ${dup.name}.` }, { status: 409 });
        }
      }
      updates.phone = ph;
    }
    if (body.notes !== undefined) updates.notes = String(body.notes).trim();
    if (body.is_active !== undefined) {
      const nextActive = Boolean(body.is_active);
      updates.is_active = nextActive;
      // Deactivating invalidates all existing mentor sessions immediately
      if (!nextActive) {
        updates.session_version = (existing.session_version ?? 1) + 1;
      }
    }
    if (body.is_available !== undefined) updates.is_available = Boolean(body.is_available);
    if (body.substitute_mentor_id !== undefined) updates.substitute_mentor_id = body.substitute_mentor_id || null;
    if (body.substitution_notes !== undefined) updates.substitution_notes = body.substitution_notes || null;
    if (body.substitution_start_date !== undefined) updates.substitution_start_date = body.substitution_start_date || null;
    if (body.substitution_end_date !== undefined) updates.substitution_end_date = body.substitution_end_date || null;

    const result = await updateMentor(supabase, mentorId, updates);
    if (!result.success || !result.mentor) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mentor details updated successfully.",
      mentor: sanitizeMentor(result.mentor),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update mentor";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getVerifiedAdminSession(request);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Mentor Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const mentorId = String(body.mentorId || "").trim();
    const confirmationName = String(body.confirmationName || "").trim();

    if (!mentorId) {
      return NextResponse.json({ success: false, error: "Mentor ID is required." }, { status: 400 });
    }

    const allMentors = await getAllMentors(supabase);
    const mentor = allMentors.find((m) => m.id === mentorId);
    if (!mentor) {
      return NextResponse.json({ success: false, error: "Mentor not found." }, { status: 404 });
    }

    if (confirmationName.toLowerCase() !== mentor.name.trim().toLowerCase()) {
      return NextResponse.json(
        {
          success: false,
          error: `Name confirmation failed. You must type "${mentor.name}" exactly to proceed with permanent deletion.`,
        },
        { status: 400 }
      );
    }

    const result = await deleteMentorPermanently(supabase, mentorId);
    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 409 });
    }

    return NextResponse.json({
      success: true,
      message: `Mentor "${mentor.name}" was permanently deleted.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete mentor";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
