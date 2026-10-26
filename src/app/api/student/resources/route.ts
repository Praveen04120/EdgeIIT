import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const student = await getAuthenticatedStudent(request);

  if (!student) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const batchId = student.enrollment?.batch_id;
    const studentDbId = student.id;

    // 1. Fetch active assignments for this student or student's batch
    let assignmentQuery = supabase
      .from("resource_assignments")
      .select("id, assignment_type, target_type, folder_id, resource_id, status")
      .eq("status", "active");

    if (batchId) {
      assignmentQuery = assignmentQuery.or(
        `and(target_type.eq.BATCH,batch_id.eq.${batchId}),and(target_type.eq.STUDENT,student_id.eq.${studentDbId})`
      );
    } else {
      assignmentQuery = assignmentQuery.eq("target_type", "STUDENT").eq("student_id", studentDbId);
    }

    const { data: assignments, error: aError } = await assignmentQuery;
    if (aError) {
      return NextResponse.json({ success: true, mindMaps: [], formulaSheets: [] });
    }

    const folderIds = (assignments || [])
      .filter((a) => a.assignment_type === "FOLDER" && a.folder_id)
      .map((a) => a.folder_id);

    const individualResourceIds = (assignments || [])
      .filter((a) => a.assignment_type === "RESOURCE" && a.resource_id)
      .map((a) => a.resource_id);

    // 2. Fetch the corresponding study resources
    let resourcesQuery = supabase
      .from("study_resources")
      .select(
        `
        id,
        folder_id,
        title,
        resource_type,
        google_drive_url,
        exam_category,
        subject,
        chapter,
        description,
        is_active,
        created_at
      `
      )
      .eq("is_active", true);

    const conditions: string[] = [];
    if (folderIds.length > 0) {
      conditions.push(`folder_id.in.(${folderIds.join(",")})`);
    }
    if (individualResourceIds.length > 0) {
      conditions.push(`id.in.(${individualResourceIds.join(",")})`);
    }

    if (conditions.length === 0) {
      // No assignments granted yet
      return NextResponse.json({ success: true, mindMaps: [], formulaSheets: [] });
    }

    resourcesQuery = resourcesQuery.or(conditions.join(","));
    const { data: resources, error: rError } = await resourcesQuery.order("subject", { ascending: true });

    if (rError) {
      return NextResponse.json({ success: true, mindMaps: [], formulaSheets: [] });
    }

    const mindMaps = (resources || []).filter((r) => r.resource_type === "MIND_MAP");
    const formulaSheets = (resources || []).filter((r) => r.resource_type === "FORMULA_SHEET");

    return NextResponse.json({
      success: true,
      mindMaps,
      formulaSheets,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
