import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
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

  // 2. Default Zero States
  let totalStudents = 0;
  let activeStudents = 0;
  let totalCourses = 0;
  let totalBatches = 0;
  const totalTests = 0; // Phase 2/3 Feature
  const totalResources = 0; // Phase 2/3 Feature
  let upcomingCounselling = 0;

  const dbConfigured = isSupabaseConfigured();
  let dbConnected = false;
  let dbError: string | null = null;

  if (dbConfigured) {
    const supabase = getSupabaseServerClient();
    if (supabase) {
      try {
        // Query genuine students count
        const { count: studentsCount, error: sErr } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true });
        if (!sErr && typeof studentsCount === "number") {
          totalStudents = studentsCount;
          dbConnected = true;
        }

        // Query genuine active students count
        const { count: activeCount, error: aErr } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("is_active", true);
        if (!aErr && typeof activeCount === "number") {
          activeStudents = activeCount;
        }

        // Query genuine courses count
        const { count: coursesCount, error: cErr } = await supabase
          .from("courses")
          .select("*", { count: "exact", head: true });
        if (!cErr && typeof coursesCount === "number") {
          totalCourses = coursesCount;
          dbConnected = true;
        }

        // Query genuine batches count
        const { count: batchesCount, error: bErr } = await supabase
          .from("batches")
          .select("*", { count: "exact", head: true });
        if (!bErr && typeof batchesCount === "number") {
          totalBatches = batchesCount;
        }

        // Query genuine upcoming counselling sessions
        const { count: counselCount, error: counsErr } = await supabase
          .from("counselling_sessions")
          .select("*", { count: "exact", head: true })
          .gte("scheduled_at", new Date().toISOString())
          .eq("status", "scheduled");
        if (!counsErr && typeof counselCount === "number") {
          upcomingCounselling = counselCount;
        }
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
