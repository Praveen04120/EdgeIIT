import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { normalizeBatchKey } from "@/lib/batchPosters";
import {
  ensureAitsScheduleBucketSupport,
  getAllAitsSchedules,
  removeBatchAitsScheduleRecord,
  saveBatchAitsScheduleRecord,
} from "@/lib/aitsSchedules";

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const schedules = await getAllAitsSchedules(supabase, true);
  return NextResponse.json({ success: true, schedules });
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Super Admin access required to upload batch AITS schedules." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const formData = await request.formData();
    const batchId = (formData.get("batchId") as string | null)?.trim() || "";
    const file = formData.get("file") as File | null;

    if (!batchId) {
      return NextResponse.json({ success: false, error: "batchId is required" }, { status: 400 });
    }
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: "A schedule file (PDF or image) is required" }, { status: 400 });
    }

    const mimeType = (file.type || "").toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { success: false, error: "Unsupported format. Please upload PDF, PNG, JPG, or WebP." },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: "File size must be between 1 byte and 15 MB." },
        { status: 400 }
      );
    }

    const { data: batchData, error: bErr } = await supabase
      .from("batches")
      .select("id, name, courses(title)")
      .eq("id", batchId)
      .single();

    if (bErr || !batchData) {
      return NextResponse.json({ success: false, error: "Target batch not found." }, { status: 404 });
    }

    const batchName = batchData.name;
    const courseTitle = (batchData.courses as any)?.title || "";
    const courseCode = normalizeBatchKey(batchName || courseTitle);
    const existingMap = await getAllAitsSchedules(supabase, true);
    const previousStoragePath = existingMap[batchId]?.storagePath;

    await ensureAitsScheduleBucketSupport(supabase);

    const extFromName = file.name.split(".").pop()?.toLowerCase();
    let ext = extFromName || (mimeType === "application/pdf" ? "pdf" : "png");
    if (ext === "jpeg") ext = "jpg";

    const safeSlug = courseCode.toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    const newStoragePath = `aits-schedules/${safeSlug}_${batchId}_${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("batch-posters")
      .upload(newStoragePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (uploadError || !uploadData) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to upload schedule to storage: ${uploadError?.message || "Unknown upload error"}`,
        },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage
      .from("batch-posters")
      .getPublicUrl(uploadData.path);

    const saveResult = await saveBatchAitsScheduleRecord(
      {
        batchId,
        batchName,
        courseCode,
        fileUrl: urlData.publicUrl,
        storagePath: uploadData.path,
        fileName: file.name || `EdgeIIT-AITS-Schedule-${safeSlug}.${ext}`,
        mimeType,
        fileSizeBytes: file.size,
        updatedAt: new Date().toISOString(),
      },
      supabase
    );

    if (!saveResult.success) {
      await supabase.storage.from("batch-posters").remove([uploadData.path]);
      return NextResponse.json(
        { success: false, error: saveResult.error || "Failed saving schedule metadata." },
        { status: 500 }
      );
    }

    if (previousStoragePath && previousStoragePath !== uploadData.path) {
      await supabase.storage.from("batch-posters").remove([previousStoragePath]);
    }

    return NextResponse.json({
      success: true,
      schedule: saveResult.schedule,
      message: `AITS schedule uploaded for ${batchName}.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed uploading AITS schedule.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized admin access" }, { status: 401 });
  }

  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Super Admin access required." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const batchId = searchParams.get("batchId")?.trim();
  if (!batchId) {
    return NextResponse.json({ success: false, error: "batchId query parameter is required." }, { status: 400 });
  }

  const { data: batchData } = await supabase
    .from("batches")
    .select("id, name")
    .eq("id", batchId)
    .single();

  const res = await removeBatchAitsScheduleRecord(
    batchId,
    batchData?.name || batchId,
    supabase
  );
  if (!res.success) {
    return NextResponse.json({ success: false, error: res.error }, { status: 400 });
  }

  return NextResponse.json({ success: true, message: "AITS schedule removed." });
}
