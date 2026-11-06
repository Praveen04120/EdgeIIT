import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getTestFolderMemberships,
  updateTestFolderMemberships,
} from "@/lib/testFolders";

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
    const testId = request.nextUrl.searchParams.get("testId");
    if (!testId) {
      return NextResponse.json({ success: false, error: "Missing testId parameter" }, { status: 400 });
    }

    // 1. Fetch test details
    const { data: test, error: tErr } = await supabase
      .from("tests")
      .select("id, title, exam_type, folder_id")
      .eq("id", testId)
      .maybeSingle();

    if (tErr || !test) {
      return NextResponse.json({ success: false, error: "Test not found." }, { status: 404 });
    }

    // 2. Fetch all available test folders
    const { data: folders, error: fErr } = await supabase
      .from("test_folders")
      .select("id, name, exam_category")
      .order("name", { ascending: true });

    if (fErr) {
      return NextResponse.json({ success: false, error: fErr.message }, { status: 500 });
    }

    // 3. Fetch current folder memberships for this test
    const currentFolderIds = await getTestFolderMemberships(supabase, testId);

    return NextResponse.json({
      success: true,
      test: {
        id: test.id,
        title: test.title,
        examType: test.exam_type,
        primaryFolderId: test.folder_id,
      },
      currentFolderIds,
      availableFolders: folders || [],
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
    const testId = body.testId;
    const folderIds = Array.isArray(body.folderIds) ? body.folderIds : [];

    if (!testId) {
      return NextResponse.json({ success: false, error: "Missing testId" }, { status: 400 });
    }

    const result = await updateTestFolderMemberships(supabase, testId, folderIds);

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error || "Failed to update folders" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Test folder memberships updated successfully.",
      folderIds: result.folderIds,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
