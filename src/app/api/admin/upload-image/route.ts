import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import crypto from "crypto";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export async function POST(request: NextRequest) {
  // 1. Session verification (including live session_version revocation)
  const adminSession = await getVerifiedAdminSession(request);
  if (!adminSession.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Database client is not configured" },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ success: false, error: "No image file provided" }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Invalid image format. Allowed: PNG, JPEG, WEBP, GIF" },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, error: "File exceeds maximum size limit of 5MB" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = file.name.split(".").pop() || "png";
    const filename = `${Date.now()}_${crypto.randomBytes(6).toString("hex")}.${ext}`;
    const filePath = `questions/${filename}`;

    // Upload to Supabase Storage bucket 'question-images'
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("question-images")
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[Storage Upload Error]:", uploadError);
      return NextResponse.json(
        { success: false, error: `Upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    const { data: urlData } = supabase.storage
      .from("question-images")
      .getPublicUrl(uploadData.path);

    return NextResponse.json({
      success: true,
      url: urlData.publicUrl,
      path: uploadData.path,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error during upload";
    console.error("[Upload Exception]:", err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
