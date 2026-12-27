import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "@/lib/adminAuth";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  AitsFolderRecord,
  createAitsFolder,
  createAitsPaper,
  deleteAitsFolder,
  deleteAitsPaper,
  getHydratedAitsData,
  publishAitsSchedule,
  publishSingleAitsPaper,
  reorderAitsPaperSequence,
  unpublishSingleAitsPaper,
  updateAitsFolder,
} from "@/lib/aits";
import { getAllAitsSchedules } from "@/lib/aitsSchedules";

export const dynamic = "force-dynamic";

async function authorizeAitsRequest(request: NextRequest): Promise<
  | { authorized: true; role: AdminRole }
  | { authorized: false; response: NextResponse }
> {
  const session = await getVerifiedAdminSession(request);
  if (!session.valid || !session.role) {
    return {
      authorized: false,
      response: NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (session.role !== "super_admin" && session.role !== "test_manager") {
    return {
      authorized: false,
      response: NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 }),
    };
  }
  return { authorized: true, role: session.role };
}

function sanitizeFolderForRole(folder: AitsFolderRecord, role: AdminRole): AitsFolderRecord {
  if (role === "super_admin") {
    return folder;
  }
  return {
    ...folder,
    assignedBatchIds: [],
  };
}

export async function GET(request: NextRequest) {
  const auth = await authorizeAitsRequest(request);
  if (!auth.authorized) {
    return auth.response;
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    if (auth.role === "super_admin") {
      const [{ folders, papers }, schedules, { data: batches }] = await Promise.all([
        getHydratedAitsData(supabase),
        getAllAitsSchedules(supabase, true),
        supabase.from("batches").select("id, name, is_active, courses(name, exam_category)").order("name"),
      ]);

      return NextResponse.json({
        success: true,
        folders,
        papers,
        schedules,
        batches: batches || [],
      });
    }

    const { folders, papers } = await getHydratedAitsData(supabase);

    return NextResponse.json({
      success: true,
      folders: folders.map((folder) => sanitizeFolderForRole(folder, auth.role)),
      papers,
      schedules: {},
      batches: [],
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed loading AITS configuration.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await authorizeAitsRequest(request);
  if (!auth.authorized) {
    return auth.response;
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const action = body.action as string;

    if (action === "create_paper") {
      const res = await createAitsPaper(
        {
          aitsFolderId: body.aitsFolderId,
          title: body.title || "",
          description: body.description,
          instructions: body.instructions,
          examType: body.examType,
          durationMinutes:
            body.durationMinutes !== undefined && body.durationMinutes !== ""
              ? Number(body.durationMinutes)
              : body.duration_minutes !== undefined && body.duration_minutes !== ""
                ? Number(body.duration_minutes)
                : undefined,
          totalMarks: body.totalMarks,
          defaultPositiveMarks: body.defaultPositiveMarks,
          defaultNegativeMarks: body.defaultNegativeMarks,
          sequenceNumber:
            body.sequenceNumber !== undefined && body.sequenceNumber !== ""
              ? Number(body.sequenceNumber)
              : undefined,
        },
        supabase
      );
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, paper: res.paper });
    }

    if (action === "create_folder") {
      const assignedBatchIds =
        auth.role === "super_admin" && Array.isArray(body.assignedBatchIds)
          ? body.assignedBatchIds
          : [];
      const res = await createAitsFolder(
        {
          name: body.name || "",
          description: body.description,
          trackKey: body.trackKey || "CUSTOM",
          examCategory: body.examCategory || "BOTH",
          assignedBatchIds,
        },
        supabase
      );
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        folder: res.folder ? sanitizeFolderForRole(res.folder, auth.role) : undefined,
      });
    }

    if (action === "preview_schedule" || action === "publish_schedule") {
      if (!body.folderId) {
        return NextResponse.json({ success: false, error: "folderId is required." }, { status: 400 });
      }
      const res = await publishAitsSchedule(
        body.folderId,
        { previewOnly: action === "preview_schedule" },
        supabase
      );
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        folder: res.folder,
        plan: res.plan,
        alreadyPublished: res.alreadyPublished,
        warnings: res.warnings || [],
      });
    }

    if (action === "publish_paper") {
      if (!body.testId) {
        return NextResponse.json({ success: false, error: "testId is required." }, { status: 400 });
      }
      const res = await publishSingleAitsPaper(
        body.testId,
        { scheduledDate: body.scheduledDate || null },
        supabase
      );
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({
        success: true,
        paper: res.paper,
        scheduledDate: res.scheduledDate,
      });
    }

    if (action === "unpublish_paper") {
      if (!body.testId) {
        return NextResponse.json({ success: false, error: "testId is required." }, { status: 400 });
      }
      const res = await unpublishSingleAitsPaper(body.testId, supabase);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    if (action === "reorder_paper") {
      if (!body.testId || (body.direction !== "up" && body.direction !== "down")) {
        return NextResponse.json(
          { success: false, error: "testId and valid direction ('up' | 'down') are required." },
          { status: 400 }
        );
      }
      const res = await reorderAitsPaperSequence(body.testId, body.direction, supabase);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Invalid AITS action." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AITS operation failed.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const auth = await authorizeAitsRequest(request);
  if (!auth.authorized) {
    return auth.response;
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    if (!body.folderId) {
      return NextResponse.json({ success: false, error: "folderId is required." }, { status: 400 });
    }
    const res = await updateAitsFolder(
      body.folderId,
      {
        name: body.name,
        description: body.description,
        examCategory: body.examCategory,
        assignedBatchIds: auth.role === "super_admin" ? body.assignedBatchIds : undefined,
        isActive: body.isActive,
      },
      supabase
    );
    if (!res.success) {
      return NextResponse.json({ success: false, error: res.error }, { status: 400 });
    }
    return NextResponse.json({
      success: true,
      folder: res.folder ? sanitizeFolderForRole(res.folder, auth.role) : undefined,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed updating AITS folder.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await authorizeAitsRequest(request);
  if (!auth.authorized) {
    return auth.response;
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const testId = searchParams.get("test_id")?.trim();
    const folderId = searchParams.get("folder_id")?.trim();

    if (testId) {
      const res = await deleteAitsPaper(testId, supabase);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    if (folderId) {
      const res = await deleteAitsFolder(folderId, supabase);
      if (!res.success) {
        return NextResponse.json({ success: false, error: res.error }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: "Specify test_id or folder_id to delete." },
      { status: 400 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed deleting AITS entry.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
