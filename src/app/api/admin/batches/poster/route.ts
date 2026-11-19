import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getAllBatchPosters,
  saveBatchPosterRecord,
  removeBatchPosterRecord,
  normalizeBatchKey,
} from "@/lib/batchPosters";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB limit for high-res 1920x1080 posters
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/jpg"];

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Posters." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const searchParams = request.nextUrl.searchParams;
    const batchId = searchParams.get("batchId");

    const allPosters = await getAllBatchPosters(supabase);

    if (batchId) {
      const poster = allPosters[batchId] || null;
      return NextResponse.json({ success: true, poster });
    }

    return NextResponse.json({ success: true, posters: allPosters });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve poster";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // 1. Session authorization
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Posters." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const batchId = String(formData.get("batchId") || "").trim();
    const fit = (String(formData.get("fit") || "cover") === "contain" ? "contain" : "cover") as "cover" | "contain";
    const position = String(formData.get("position") || "center").trim();

    if (!batchId) {
      return NextResponse.json({ success: false, error: "Batch ID is required" }, { status: 400 });
    }

    if (!file) {
      return NextResponse.json({ success: false, error: "No image file provided" }, { status: 400 });
    }

    // 2. File validations
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid file format. Please upload a high-resolution PNG, WebP, or JPEG image (1920 × 1080 recommended).",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "File exceeds the 10MB size limit. Please upload an image under 10MB." },
        { status: 400 }
      );
    }

    // 3. Verify batch existence in database
    const { data: batchData, error: batchLookupErr } = await supabase
      .from("batches")
      .select("id, name, courses(code)")
      .eq("id", batchId)
      .single();

    if (batchLookupErr || !batchData) {
      return NextResponse.json(
        { success: false, error: `Batch not found in database: ${batchLookupErr?.message || batchId}` },
        { status: 404 }
      );
    }

    const batchName = batchData.name || "Batch";
    const courseCode = normalizeBatchKey((batchData as any).courses?.code || batchName);

    // 4. Check if an existing custom poster was previously uploaded to safely clean up later
    const allPosters = await getAllBatchPosters(supabase);
    const existingPoster = allPosters[batchId] || null;
    const oldStoragePath = existingPoster?.storagePath;

    // 5. Upload new image buffer to Supabase Storage with optimized display variant
    const buffer = Buffer.from(await file.arrayBuffer());
    let ext = file.name.split(".").pop()?.toLowerCase() || "webp";
    if (ext === "jpeg") ext = "jpg";
    const timestamp = Date.now();

    // Preserve original uploaded file as source of truth
    if (ext !== "webp") {
      try {
        await supabase.storage
          .from("batch-posters")
          .upload(`posters/originals/${batchId}_${timestamp}.${ext}`, buffer, {
            contentType: file.type,
            upsert: true,
          });
      } catch (origErr) {
        console.warn("[Batch Poster] Notice preserving original:", origErr);
      }
    }

    // Generate high-fidelity WebP display variant (quality: 90, zero cropping, full resolution)
    let displayBuffer = buffer;
    let displayExt = ext;
    let displayContentType = file.type;

    try {
      const sharp = (await import("sharp")).default;
      displayBuffer = await sharp(buffer)
        .webp({ quality: 90, effort: 4 })
        .toBuffer();
      displayExt = "webp";
      displayContentType = "image/webp";
    } catch (sharpErr) {
      console.warn("[Batch Poster] Sharp optimization fallback to raw buffer:", sharpErr);
    }

    const newStoragePath = `posters/${batchId}_${timestamp}.${displayExt}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("batch-posters")
      .upload(newStoragePath, displayBuffer, {
        contentType: displayContentType,
        upsert: true,
      });

    if (uploadError) {
      console.error("[Batch Poster Upload Error]:", uploadError);
      return NextResponse.json(
        { success: false, error: `Failed to upload image to storage: ${uploadError.message}` },
        { status: 500 }
      );
    }

    // 6. Generate public URL for the uploaded poster
    const { data: urlData } = supabase.storage
      .from("batch-posters")
      .getPublicUrl(uploadData.path);

    const publicUrl = urlData.publicUrl;

    // 7. Persist to database (dual-storage)
    const saveResult = await saveBatchPosterRecord(
      {
        batchId,
        batchName,
        courseCode,
        posterUrl: publicUrl,
        storagePath: uploadData.path,
        fit,
        position,
      },
      supabase
    );

    if (!saveResult.success || !saveResult.poster) {
      // Rollback newly uploaded file on DB failure
      await supabase.storage.from("batch-posters").remove([uploadData.path]);
      return NextResponse.json(
        { success: false, error: saveResult.error || "Failed to update database record" },
        { status: 500 }
      );
    }

    // 8. Safe replacement: only now remove old storage object if path changed
    if (oldStoragePath && oldStoragePath !== uploadData.path) {
      try {
        await supabase.storage.from("batch-posters").remove([oldStoragePath]);
      } catch (cleanErr) {
        console.warn("[Batch Poster Old Storage Cleanup Notice]:", (cleanErr as Error)?.message);
      }
    }

    // 9. Revalidate public paths so ISR immediately serves the updated poster
    try {
      revalidatePath("/");
      revalidatePath("/batches");
      revalidatePath("/batches/[batchId]", "page");
      revalidatePath("/iitian-mentorship");
      revalidatePath("/jee-preparation");
      revalidatePath("/jee-test-series");
      revalidatePath("/neet-preparation");
      revalidatePath("/neet-test-series");
      revalidatePath("/mind-maps-formula-sheets");
    } catch (revalErr) {
      console.warn("[Batch Poster Revalidation Notice]:", revalErr);
    }

    return NextResponse.json({
      success: true,
      poster: saveResult.poster,
      message: `Poster for "${batchName}" saved successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error during poster upload";
    console.error("[Batch Poster Exception]:", err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  // 1. Session authorization
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Batch Posters." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const batchId = String(body.batchId || "").trim();

    if (!batchId) {
      return NextResponse.json({ success: false, error: "Batch ID is required" }, { status: 400 });
    }

    // Find existing poster record
    const allPosters = await getAllBatchPosters(supabase);
    const existing = allPosters[batchId];

    const removeResult = await removeBatchPosterRecord(
      {
        batchId,
        batchName: existing?.batchName,
        courseCode: existing?.courseCode,
        storagePath: existing?.storagePath,
      },
      supabase
    );

    if (!removeResult.success) {
      return NextResponse.json(
        { success: false, error: removeResult.error || "Failed to remove poster" },
        { status: 500 }
      );
    }

    // Revalidate public paths so ISR immediately serves the default poster
    try {
      revalidatePath("/");
      revalidatePath("/batches");
      revalidatePath("/batches/[batchId]", "page");
      revalidatePath("/iitian-mentorship");
      revalidatePath("/jee-preparation");
      revalidatePath("/jee-test-series");
      revalidatePath("/neet-preparation");
      revalidatePath("/neet-test-series");
      revalidatePath("/mind-maps-formula-sheets");
    } catch (revalErr) {
      console.warn("[Batch Poster Removal Revalidation Notice]:", revalErr);
    }

    return NextResponse.json({
      success: true,
      message: "Custom poster removed. Default approved fallback poster is restored.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error during poster removal";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
