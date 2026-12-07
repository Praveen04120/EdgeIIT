import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllAitsSchedules } from "@/lib/aitsSchedules";
import { batchKeyToSlug, normalizeBatchKey } from "@/lib/batchPosters";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ batchId: string }> }
) {
  const { batchId } = await params;
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const schedules = await getAllAitsSchedules(supabase);
  const decoded = decodeURIComponent(batchId || "").trim();
  const normalized = normalizeBatchKey(decoded);
  const slug = batchKeyToSlug(decoded);

  const schedule = schedules[decoded] || schedules[normalized] || schedules[slug] || null;
  if (!schedule || !schedule.fileUrl) {
    return NextResponse.json(
      { success: false, error: "AITS schedule not available for this batch." },
      { status: 404 }
    );
  }

  const download = new URL(request.url).searchParams.get("download") === "1";

  try {
    const upstream = await fetch(schedule.fileUrl, { cache: "no-store" });
    if (!upstream.ok) {
      return NextResponse.redirect(schedule.fileUrl);
    }
    const bytes = await upstream.arrayBuffer();
    const safeFilename = (schedule.fileName || `EdgeIIT-AITS-Schedule-${slug}.pdf`).replace(
      /["\r\n]/g,
      ""
    );

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": schedule.mimeType || upstream.headers.get("content-type") || "application/pdf",
        "Content-Disposition": download
          ? `attachment; filename="${safeFilename}"`
          : `inline; filename="${safeFilename}"`,
        "Cache-Control": "public, max-age=60, s-maxage=60",
      },
    });
  } catch {
    return NextResponse.redirect(schedule.fileUrl);
  }
}
