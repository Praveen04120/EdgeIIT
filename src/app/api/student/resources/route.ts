import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedStudent } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getResourceIdsForFolders } from "@/lib/mindMapFolders";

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
      return NextResponse.json({ success: true, mindMaps: [] });
    }

    const folderIds = (assignments || [])
      .filter((a) => a.assignment_type === "FOLDER" && a.folder_id)
      .map((a) => a.folder_id as string);

    const individualResourceIds = (assignments || [])
      .filter((a) => a.assignment_type === "RESOURCE" && a.resource_id)
      .map((a) => a.resource_id as string);

    // Fetch resources belonging to assigned folders via memberships as well
    const membershipResourceIds = await getResourceIdsForFolders(supabase, folderIds);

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

    const allAllowedResourceIds = Array.from(
      new Set([...individualResourceIds, ...membershipResourceIds])
    );

    const conditions: string[] = [];
    if (folderIds.length > 0) {
      conditions.push(`folder_id.in.(${folderIds.join(",")})`);
    }
    if (allAllowedResourceIds.length > 0) {
      conditions.push(`id.in.(${allAllowedResourceIds.join(",")})`);
    }

    if (conditions.length === 0) {
      // No assignments granted yet
      return NextResponse.json({ success: true, mindMaps: [] });
    }

    resourcesQuery = resourcesQuery
      .eq("resource_type", "MIND_MAP")
      .or(conditions.join(","));
    const { data: resources, error: rError } = await resourcesQuery.order("subject", { ascending: true });

    if (rError) {
      return NextResponse.json({ success: true, mindMaps: [] });
    }

    const mindMaps = (resources || [])
      .filter((r) => r.resource_type === "MIND_MAP")
      .map((r) => ({
        ...r,
        google_drive_url: r.google_drive_url,
        googleDriveUrl: r.google_drive_url, // camelCase for frontend compatibility
        course: r.exam_category,
      }));

    return NextResponse.json({
      success: true,
      mindMaps,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
