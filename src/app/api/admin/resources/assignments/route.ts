import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { data: assignments, error } = await supabase
      .from("resource_assignments")
      .select(
        `
        id,
        assignment_type,
        target_type,
        folder_id,
        resource_id,
        batch_id,
        student_id,
        status,
        assigned_at,
        notes,
        resource_folders (
          id,
          name,
          exam_category
        ),
        study_resources (
          id,
          title,
          resource_type,
          subject,
          chapter
        ),
        batches (
          id,
          name,
          academic_year
        ),
        students (
          id,
          student_id,
          full_name,
          email
        )
      `
      )
      .order("assigned_at", { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, assignments: assignments || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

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
    const assignmentType = body.assignmentType; // 'FOLDER' | 'RESOURCE'
    const targetType = body.targetType; // 'BATCH' | 'STUDENT'
    const folderId = body.folderId || null;
    const resourceId = body.resourceId || null;
    const batchId = body.batchId || null;
    const studentIds: string[] = Array.isArray(body.studentIds)
      ? body.studentIds
      : body.studentId
      ? [body.studentId]
      : [];
    const notes = String(body.notes || "").trim();

    if (!assignmentType || !targetType) {
      return NextResponse.json({ success: false, error: "Assignment type and target type are required" }, { status: 400 });
    }

    if (assignmentType === "FOLDER" && !folderId) {
      return NextResponse.json({ success: false, error: "Please select a resource folder" }, { status: 400 });
    }

    if (assignmentType === "RESOURCE" && !resourceId) {
      return NextResponse.json({ success: false, error: "Please select a study resource" }, { status: 400 });
    }

    if (targetType === "BATCH") {
      if (!batchId) {
        return NextResponse.json({ success: false, error: "Please select a target batch" }, { status: 400 });
      }

      // Check for duplicate active assignment
      let dupQuery = supabase
        .from("resource_assignments")
        .select("id")
        .eq("target_type", "BATCH")
        .eq("batch_id", batchId)
        .eq("status", "active");

      if (assignmentType === "FOLDER") {
        dupQuery = dupQuery.eq("folder_id", folderId);
      } else {
        dupQuery = dupQuery.eq("resource_id", resourceId);
      }

      const { data: existing } = await dupQuery;
      if (existing && existing.length > 0) {
        return NextResponse.json(
          { success: false, error: "This resource or folder is already actively assigned to this batch." },
          { status: 400 }
        );
      }

      const { data: newAssignment, error } = await supabase
        .from("resource_assignments")
        .insert({
          assignment_type: assignmentType,
          target_type: "BATCH",
          folder_id: folderId,
          resource_id: resourceId,
          batch_id: batchId,
          status: "active",
          notes: notes || null,
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 400 });
      }

      return NextResponse.json({ success: true, assignment: newAssignment, message: "Successfully assigned to batch." });
    } else {
      // Individual student(s)
      if (studentIds.length === 0) {
        return NextResponse.json({ success: false, error: "Please select at least one student" }, { status: 400 });
      }

      const created: unknown[] = [];
      for (const sId of studentIds) {
        // Check duplicate
        let dup = supabase
          .from("resource_assignments")
          .select("id")
          .eq("target_type", "STUDENT")
          .eq("student_id", sId)
          .eq("status", "active");

        if (assignmentType === "FOLDER") dup = dup.eq("folder_id", folderId);
        else dup = dup.eq("resource_id", resourceId);

        const { data: exists } = await dup;
        if (!exists || exists.length === 0) {
          const { data: ins } = await supabase
            .from("resource_assignments")
            .insert({
              assignment_type: assignmentType,
              target_type: "STUDENT",
              folder_id: folderId,
              resource_id: resourceId,
              student_id: sId,
              status: "active",
              notes: notes || null,
            })
            .select()
            .single();
          if (ins) created.push(ins);
        }
      }

      return NextResponse.json({
        success: true,
        count: created.length,
        message: `Successfully assigned to ${created.length} student(s).`,
      });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create assignment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT / DELETE: Revoke assignment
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
    const action = body.action || "revoke";

    if (!id) {
      return NextResponse.json({ success: false, error: "Assignment ID required" }, { status: 400 });
    }

    const newStatus = action === "reactivate" ? "active" : "revoked";

    const { error } = await supabase
      .from("resource_assignments")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: `Assignment ${newStatus === "active" ? "reactivated" : "revoked"} successfully.` });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update assignment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
