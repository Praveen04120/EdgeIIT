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
    // 1. Fetch study resource assignments
    const { data: resAssignments, error: resError } = await supabase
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
          exam_category,
          subject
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

    if (resError) {
      return NextResponse.json({ success: false, error: resError.message }, { status: 500 });
    }

    // 2. Fetch test & question bank assignments
    const { data: testAssignments, error: testError } = await supabase
      .from("test_assignments")
      .select(
        `
        id,
        assignment_type,
        target_type,
        folder_id,
        test_id,
        batch_id,
        student_id,
        status,
        assigned_at,
        notes,
        test_folders (
          id,
          name,
          exam_category
        ),
        tests (
          id,
          title,
          exam_type,
          duration_minutes,
          total_marks,
          is_published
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

    if (testError) {
      return NextResponse.json({ success: false, error: testError.message }, { status: 500 });
    }

    // Normalize both into unified items
    const normalizedRes = (resAssignments || []).map((ra: any) => {
      let category = "RESOURCE";
      if (ra.study_resources?.resource_type === "MIND_MAP") {
        category = "MIND_MAP";
      } else if (ra.study_resources?.resource_type === "FORMULA_SHEET") {
        category = "FORMULA_SHEET";
      } else if (ra.resource_folders) {
        category = "RESOURCE_FOLDER";
      }

      return {
        ...ra,
        category,
        source_table: "resource_assignments",
        item_name:
          ra.assignment_type === "FOLDER"
            ? ra.resource_folders?.name || "Folder"
            : ra.study_resources?.title || "Resource",
        target_name:
          ra.target_type === "BATCH"
            ? ra.batches?.name || "Batch"
            : `${ra.students?.full_name || "Student"} (${ra.students?.student_id || ""})`,
      };
    });

    const normalizedTests = (testAssignments || []).map((ta: any) => {
      return {
        ...ta,
        category: "TEST",
        source_table: "test_assignments",
        item_name:
          ta.assignment_type === "FOLDER"
            ? ta.test_folders?.name || "Test Folder"
            : ta.tests?.title || "Individual Test",
        target_name:
          ta.target_type === "BATCH"
            ? ta.batches?.name || "Batch"
            : `${ta.students?.full_name || "Student"} (${ta.students?.student_id || ""})`,
      };
    });

    // Merge and sort by assigned_at descending
    const allAssignments = [...normalizedRes, ...normalizedTests].sort(
      (a, b) => new Date(b.assigned_at).getTime() - new Date(a.assigned_at).getTime()
    );

    return NextResponse.json({
      success: true,
      assignments: allAssignments,
      resourceAssignments: resAssignments || [],
      testAssignments: testAssignments || [],
    });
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
    const targetType: "BATCH" | "STUDENT" =
      String(body.targetType || "BATCH").toUpperCase() === "STUDENT" ? "STUDENT" : "BATCH";
    const batchId: string | null = body.batchId || body.targetBatchId || null;
    const studentIds: string[] = Array.isArray(body.studentIds)
      ? body.studentIds
      : body.studentId
      ? [body.studentId]
      : [];
    const notes = String(body.notes || "").trim();

    // Check if new 3-category structure is provided
    const testFolderId = body.testFolderId || null;
    const testId = body.testId || null;
    const mindMapsFolderId = body.mindMapsFolderId || null;
    const formulaSheetsFolderId = body.formulaSheetsFolderId || null;

    // Check if legacy single-assignment payload is provided
    const legacyFolderId = body.folderId || null;
    const legacyResourceId = body.resourceId || null;
    const legacyAssignmentType = body.assignmentType; // 'FOLDER' | 'RESOURCE' | 'TEST'

    // Determine target validity
    if (targetType === "BATCH" && !batchId) {
      return NextResponse.json({ success: false, error: "Please select a target batch." }, { status: 400 });
    }
    if (targetType === "STUDENT" && studentIds.length === 0) {
      return NextResponse.json({ success: false, error: "Please select at least one student." }, { status: 400 });
    }

    const assignedSummary: string[] = [];
    let createdCount = 0;

    // A. TEST & QUESTION BANK CATEGORY
    const effectiveTestId = testId;
    const effectiveTestFolderId = !effectiveTestId ? testFolderId : null;

    if (effectiveTestId || effectiveTestFolderId) {
      const assignmentType = effectiveTestId ? "TEST" : "FOLDER";

      if (targetType === "BATCH") {
        // Check duplicate
        let dup = supabase
          .from("test_assignments")
          .select("id")
          .eq("target_type", "BATCH")
          .eq("batch_id", batchId)
          .eq("status", "active");

        if (assignmentType === "FOLDER") dup = dup.eq("folder_id", effectiveTestFolderId);
        else dup = dup.eq("test_id", effectiveTestId);

        const { data: existing } = await dup;
        if (!existing || existing.length === 0) {
          const { error: insErr } = await supabase.from("test_assignments").insert({
            assignment_type: assignmentType,
            target_type: "BATCH",
            folder_id: effectiveTestFolderId,
            test_id: effectiveTestId,
            batch_id: batchId,
            status: "active",
            notes: notes || null,
          });
          if (!insErr) {
            createdCount++;
            assignedSummary.push(assignmentType === "TEST" ? "Individual Test" : "Test Folder");
          }
        }
      } else {
        // For individual students
        for (const sId of studentIds) {
          let dup = supabase
            .from("test_assignments")
            .select("id")
            .eq("target_type", "STUDENT")
            .eq("student_id", sId)
            .eq("status", "active");

          if (assignmentType === "FOLDER") dup = dup.eq("folder_id", effectiveTestFolderId);
          else dup = dup.eq("test_id", effectiveTestId);

          const { data: existing } = await dup;
          if (!existing || existing.length === 0) {
            const { error: insErr } = await supabase.from("test_assignments").insert({
              assignment_type: assignmentType,
              target_type: "STUDENT",
              folder_id: effectiveTestFolderId,
              test_id: effectiveTestId,
              student_id: sId,
              status: "active",
              notes: notes || null,
            });
            if (!insErr) createdCount++;
          }
        }
        assignedSummary.push(assignmentType === "TEST" ? "Individual Test" : "Test Folder");
      }
    }

    // B. MIND MAPS CATEGORY
    if (mindMapsFolderId) {
      if (targetType === "BATCH") {
        const { data: existing } = await supabase
          .from("resource_assignments")
          .select("id")
          .eq("target_type", "BATCH")
          .eq("batch_id", batchId)
          .eq("folder_id", mindMapsFolderId)
          .eq("status", "active");

        if (!existing || existing.length === 0) {
          const { error: insErr } = await supabase.from("resource_assignments").insert({
            assignment_type: "FOLDER",
            target_type: "BATCH",
            folder_id: mindMapsFolderId,
            batch_id: batchId,
            status: "active",
            notes: notes || null,
          });
          if (!insErr) {
            createdCount++;
            assignedSummary.push("Mind Maps Folder");
          }
        }
      } else {
        for (const sId of studentIds) {
          const { data: existing } = await supabase
            .from("resource_assignments")
            .select("id")
            .eq("target_type", "STUDENT")
            .eq("student_id", sId)
            .eq("folder_id", mindMapsFolderId)
            .eq("status", "active");

          if (!existing || existing.length === 0) {
            const { error: insErr } = await supabase.from("resource_assignments").insert({
              assignment_type: "FOLDER",
              target_type: "STUDENT",
              folder_id: mindMapsFolderId,
              student_id: sId,
              status: "active",
              notes: notes || null,
            });
            if (!insErr) createdCount++;
          }
        }
        assignedSummary.push("Mind Maps Folder");
      }
    }

    // C. FORMULA SHEETS CATEGORY
    if (formulaSheetsFolderId && formulaSheetsFolderId !== mindMapsFolderId) {
      if (targetType === "BATCH") {
        const { data: existing } = await supabase
          .from("resource_assignments")
          .select("id")
          .eq("target_type", "BATCH")
          .eq("batch_id", batchId)
          .eq("folder_id", formulaSheetsFolderId)
          .eq("status", "active");

        if (!existing || existing.length === 0) {
          const { error: insErr } = await supabase.from("resource_assignments").insert({
            assignment_type: "FOLDER",
            target_type: "BATCH",
            folder_id: formulaSheetsFolderId,
            batch_id: batchId,
            status: "active",
            notes: notes || null,
          });
          if (!insErr) {
            createdCount++;
            assignedSummary.push("Formula Sheets Folder");
          }
        }
      } else {
        for (const sId of studentIds) {
          const { data: existing } = await supabase
            .from("resource_assignments")
            .select("id")
            .eq("target_type", "STUDENT")
            .eq("student_id", sId)
            .eq("folder_id", formulaSheetsFolderId)
            .eq("status", "active");

          if (!existing || existing.length === 0) {
            const { error: insErr } = await supabase.from("resource_assignments").insert({
              assignment_type: "FOLDER",
              target_type: "STUDENT",
              folder_id: formulaSheetsFolderId,
              student_id: sId,
              status: "active",
              notes: notes || null,
            });
            if (!insErr) createdCount++;
          }
        }
        assignedSummary.push("Formula Sheets Folder");
      }
    }

    // D. FALLBACK FOR LEGACY SINGLE-RESOURCE/FOLDER PAYLOAD
    if (!effectiveTestId && !effectiveTestFolderId && !mindMapsFolderId && !formulaSheetsFolderId) {
      if (legacyFolderId || legacyResourceId) {
        const aType = legacyAssignmentType === "RESOURCE" ? "RESOURCE" : "FOLDER";
        if (targetType === "BATCH") {
          let dup = supabase
            .from("resource_assignments")
            .select("id")
            .eq("target_type", "BATCH")
            .eq("batch_id", batchId)
            .eq("status", "active");

          if (aType === "FOLDER") dup = dup.eq("folder_id", legacyFolderId);
          else dup = dup.eq("resource_id", legacyResourceId);

          const { data: existing } = await dup;
          if (existing && existing.length > 0) {
            return NextResponse.json(
              { success: false, error: "This resource or folder is already actively assigned to this batch." },
              { status: 400 }
            );
          }

          const { data: newAssignment, error } = await supabase
            .from("resource_assignments")
            .insert({
              assignment_type: aType,
              target_type: "BATCH",
              folder_id: aType === "FOLDER" ? legacyFolderId : null,
              resource_id: aType === "RESOURCE" ? legacyResourceId : null,
              batch_id: batchId,
              status: "active",
              notes: notes || null,
            })
            .select()
            .single();

          if (error) {
            return NextResponse.json({ success: false, error: error.message }, { status: 400 });
          }

          return NextResponse.json({
            success: true,
            assignment: newAssignment,
            message: "Successfully assigned to batch.",
          });
        } else {
          for (const sId of studentIds) {
            let dup = supabase
              .from("resource_assignments")
              .select("id")
              .eq("target_type", "STUDENT")
              .eq("student_id", sId)
              .eq("status", "active");

            if (aType === "FOLDER") dup = dup.eq("folder_id", legacyFolderId);
            else dup = dup.eq("resource_id", legacyResourceId);

            const { data: exists } = await dup;
            if (!exists || exists.length === 0) {
              await supabase.from("resource_assignments").insert({
                assignment_type: aType,
                target_type: "STUDENT",
                folder_id: aType === "FOLDER" ? legacyFolderId : null,
                resource_id: aType === "RESOURCE" ? legacyResourceId : null,
                student_id: sId,
                status: "active",
                notes: notes || null,
              });
              createdCount++;
            }
          }
          return NextResponse.json({
            success: true,
            count: createdCount,
            message: `Successfully assigned to ${createdCount} student(s).`,
          });
        }
      }

      // If absolutely nothing was selected
      return NextResponse.json(
        {
          success: false,
          error: "Please select at least one resource category to assign (Tests, Mind Maps, or Formula Sheets).",
        },
        { status: 400 }
      );
    }

    // Audit log
    await supabase.from("admin_audit_logs").insert({
      action: "ASSIGN_RESOURCES",
      entity_type: "assignments",
      entity_id: batchId || (studentIds.length === 1 ? studentIds[0] : "multiple_students"),
      details: {
        targetType,
        batchId,
        studentCount: targetType === "STUDENT" ? studentIds.length : undefined,
        assignedCategories: assignedSummary,
        createdCount,
      },
    });

    const categoryListText = assignedSummary.join(", ");
    return NextResponse.json({
      success: true,
      createdCount,
      message: `Assignment confirmed successfully! Granted access to: ${categoryListText || "Selected Resources"}.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create assignment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT: Revoke or reactivate assignment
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

    // Try resource_assignments first
    const { data: resData, error: resErr } = await supabase
      .from("resource_assignments")
      .update({ status: newStatus })
      .eq("id", id)
      .select("id");

    if (resData && resData.length > 0) {
      return NextResponse.json({
        success: true,
        message: `Assignment ${newStatus === "active" ? "reactivated" : "revoked"} successfully.`,
      });
    }

    // Try test_assignments
    const { data: testData, error: testErr } = await supabase
      .from("test_assignments")
      .update({ status: newStatus })
      .eq("id", id)
      .select("id");

    if (testData && testData.length > 0) {
      return NextResponse.json({
        success: true,
        message: `Test assignment ${newStatus === "active" ? "reactivated" : "revoked"} successfully.`,
      });
    }

    return NextResponse.json(
      { success: false, error: resErr?.message || testErr?.message || "Assignment not found" },
      { status: 404 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update assignment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE: Permanently delete assignment record (Crucial: NEVER deletes the underlying resource or test)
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
    const sourceTable = request.nextUrl.searchParams.get("table"); // 'resource_assignments' | 'test_assignments'

    if (!id) {
      return NextResponse.json({ success: false, error: "Missing assignment ID." }, { status: 400 });
    }

    let deleted = false;

    if (!sourceTable || sourceTable === "resource_assignments") {
      const { data, error } = await supabase
        .from("resource_assignments")
        .delete()
        .eq("id", id)
        .select("id");

      if (data && data.length > 0) {
        deleted = true;
      }
    }

    if (!deleted && (!sourceTable || sourceTable === "test_assignments")) {
      const { data, error } = await supabase
        .from("test_assignments")
        .delete()
        .eq("id", id)
        .select("id");

      if (data && data.length > 0) {
        deleted = true;
      }
    }

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Assignment record not found or already deleted." },
        { status: 404 }
      );
    }

    // Audit log
    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_ASSIGNMENT",
      entity_type: sourceTable || "assignments",
      entity_id: id,
      details: {
        timestamp: new Date().toISOString(),
        note: "Deleted assignment access. Underlying tests/resources remain intact.",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Assignment removed successfully. Student access has been revoked without modifying original study materials.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete assignment";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
