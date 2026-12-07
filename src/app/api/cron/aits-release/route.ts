import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getHydratedAitsData } from "@/lib/aits";
import { evaluateAitsStatus, getIstDateString } from "@/lib/aitsSchedule";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

/**
 * Idempotent Vercel Cron / health check endpoint for weekly Sunday AITS release.
 * Authoritative unlock logic enforces Sunday 9:00 AM - 3:00 PM IST automatically
 * so even delayed cron invocations never prevent eligible students from starting on time.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  const adminToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;

  const isCronAuthorized = !cronSecret || authHeader === `Bearer ${cronSecret}`;
  const isAdminAuthorized = verifyAdminSessionToken(adminToken);

  if (!isCronAuthorized && !isAdminAuthorized) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const nowMs = Date.now();
  const todayIst = getIstDateString(nowMs);
  const { papers } = await getHydratedAitsData(supabase);

  const todaysPapers = papers.filter((p) => p.isSchedulePublished && p.scheduledDate === todayIst);
  const summary = todaysPapers.map((p) => ({
    testId: p.testId,
    title: p.title,
    sequenceNumber: p.sequenceNumber,
    scheduledDate: p.scheduledDate,
    status: evaluateAitsStatus({
      scheduledDate: p.scheduledDate,
      isSchedulePublished: p.isSchedulePublished,
      nowMs,
    }).status,
  }));

  return NextResponse.json({
    success: true,
    checkedAtIstDate: todayIst,
    activeSundayPapersCount: todaysPapers.length,
    papers: summary,
  });
}
