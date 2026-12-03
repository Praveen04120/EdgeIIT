import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  // 1. Authenticate Request
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const isAuthenticated = verifyAdminSessionToken(token);

  if (!isAuthenticated) {
    return NextResponse.json(
      { success: false, error: "Unauthorized admin access" },
      { status: 401 }
    );
  }

  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Overview Stats." },
      { status: 403 }
    );
  }

  // 2. Default Zero States
  let totalStudents = 0;
  let activeStudents = 0;
  let totalCourses = 0;
  let totalBatches = 0;
  let totalTests = 0;
  let totalResources = 0;
  let upcomingCounselling = 0;

  const dbConfigured = isSupabaseConfigured();
  let dbConnected = false;
  let dbError: string | null = null;

  if (dbConfigured) {
    const supabase = getSupabaseServerClient();
    if (supabase) {
      try {
        const nowIso = new Date().toISOString();
        const [sRes, aRes, cRes, bRes, tRes, rRes, counsRes] = await Promise.all([
          supabase.from("students").select("*", { count: "exact", head: true }),
          supabase.from("students").select("*", { count: "exact", head: true }).eq("is_active", true),
          supabase.from("courses").select("*", { count: "exact", head: true }),
          supabase.from("batches").select("*", { count: "exact", head: true }),
          supabase.from("tests").select("*", { count: "exact", head: true }),
          supabase.from("study_resources").select("*", { count: "exact", head: true }),
          supabase
            .from("counselling_sessions")
            .select("*", { count: "exact", head: true })
            .gte("scheduled_at", nowIso)
            .eq("status", "scheduled"),
        ]);

        if (!sRes.error && typeof sRes.count === "number") {
          totalStudents = sRes.count;
          dbConnected = true;
        }
        if (!aRes.error && typeof aRes.count === "number") activeStudents = aRes.count;
        if (!cRes.error && typeof cRes.count === "number") {
          totalCourses = cRes.count;
          dbConnected = true;
        }
        if (!bRes.error && typeof bRes.count === "number") totalBatches = bRes.count;
        if (!tRes.error && typeof tRes.count === "number") totalTests = tRes.count;
        if (!rRes.error && typeof rRes.count === "number") totalResources = rRes.count;
        if (!counsRes.error && typeof counsRes.count === "number") upcomingCounselling = counsRes.count;
      } catch (err) {
        console.error("[Admin Stats] Supabase query error:", err);
        dbError = "Database query failed or tables not yet created";
      }
    }
  }

  return NextResponse.json({
    success: true,
    stats: {
      totalStudents,
      activeStudents,
      totalCourses,
      totalBatches,
      totalTests,
      totalResources,
      upcomingCounselling,
    },
    database: {
      isConfigured: dbConfigured,
      isConnected: dbConnected,
      error: dbError,
    },
  });
}
