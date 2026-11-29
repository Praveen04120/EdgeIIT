import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getAllMentors,
  createMentor,
  updateMentor,
  checkMentorDeletionDependencies,
  deleteMentorPermanently,
} from "@/lib/mentors";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  // Part 6.1: Restricted Test Manager role must NOT have access
  if (!isSuperAdmin(token)) {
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

  try {
    const mentors = await getAllMentors(supabase);
    return NextResponse.json({ success: true, mentors });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load mentors";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  if (!isSuperAdmin(token)) {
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
    const result = await createMentor(supabase, {
      name: body.name,
      email: body.email,
      phone: body.phone,
      notes: body.notes,
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `Mentor ${result.mentor?.name} added successfully.`,
      mentor: result.mentor,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create mentor";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  if (!isSuperAdmin(token)) {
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

    if (!mentorId) {
      return NextResponse.json({ success: false, error: "Mentor ID is required." }, { status: 400 });
    }

    const updates: Record<string, any> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.email !== undefined) updates.email = String(body.email).trim();
    if (body.phone !== undefined) updates.phone = String(body.phone).trim();
    if (body.notes !== undefined) updates.notes = String(body.notes).trim();
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);
    if (body.is_available !== undefined) updates.is_available = Boolean(body.is_available);
    if (body.substitute_mentor_id !== undefined) updates.substitute_mentor_id = body.substitute_mentor_id || null;
    if (body.substitution_notes !== undefined) updates.substitution_notes = body.substitution_notes || null;
    if (body.substitution_start_date !== undefined) updates.substitution_start_date = body.substitution_start_date || null;
    if (body.substitution_end_date !== undefined) updates.substitution_end_date = body.substitution_end_date || null;

    const result = await updateMentor(supabase, mentorId, updates);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mentor details updated successfully.",
      mentor: result.mentor,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update mentor";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  if (!isSuperAdmin(token)) {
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
