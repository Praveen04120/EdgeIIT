export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllMentors } from "@/lib/mentors";
import { getMentorGateStatus } from "@/lib/securityCredentials";
import {
  MENTOR_COOKIE_NAME,
  MENTOR_SESSION_MAX_AGE_SECONDS,
  createMentorSessionToken,
} from "@/lib/mentorAuth";

async function issueMentorPortalSession(request: NextRequest, mentorId: string) {
  const adminSession = await getVerifiedAdminSession(request, true);
  if (!adminSession.valid) {
    return {
      ok: false as const,
      status: 401,
      error: "Unauthorized: Admin session required.",
    };
  }
  if (adminSession.role !== "super_admin") {
    return {
      ok: false as const,
      status: 403,
      error: "Access denied: Only Super Admin can open a mentor's portal.",
    };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return { ok: false as const, status: 500, error: "Database not configured." };
  }

  const cleanId = String(mentorId || "").trim();
  if (!cleanId) {
    return { ok: false as const, status: 400, error: "Mentor ID is required." };
  }

  const [mentors, gateStatus] = await Promise.all([
    getAllMentors(supabase),
    getMentorGateStatus(supabase, true),
  ]);

  const mentor = mentors.find((m) => m.id === cleanId);
  if (!mentor) {
    return { ok: false as const, status: 404, error: "Mentor not found." };
  }
  if (!mentor.is_active) {
    return {
      ok: false as const,
      status: 403,
      error: "Cannot open portal for an inactive mentor. Activate the mentor first.",
    };
  }
  if (!mentor.mentor_code) {
    return {
      ok: false as const,
      status: 400,
      error: "This mentor does not have a Mentor ID yet. Click Reset Password to issue one.",
    };
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  const sessionToken = createMentorSessionToken({
    mentorId: mentor.id,
    mentorCode: mentor.mentor_code,
    name: mentor.name,
    sessionVersion: mentor.session_version ?? 1,
    gateVersion: gateStatus.sessionVersion,
  });

  // Log under a dedicated audit entity_type so getAllMentors() is NEVER shadowed!
  await supabase.from("admin_audit_logs").insert({
    action: "ADMIN_OPENED_MENTOR_PORTAL",
    entity_type: "mentor_portal_audit",
    entity_id: mentor.id,
    ip_address: clientIp,
    details: {
      mentor_id: mentor.id,
      mentor_code: mentor.mentor_code,
      mentor_name: mentor.name,
      opened_at: new Date().toISOString(),
    },
  });

  return {
    ok: true as const,
    mentor,
    sessionToken,
  };
}

function attachMentorCookie(response: NextResponse, sessionToken: string) {
  response.cookies.set({
    name: MENTOR_COOKIE_NAME,
    value: sessionToken,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MENTOR_SESSION_MAX_AGE_SECONDS,
  });
}

/**
 * GET /api/admin/mentors/open-portal?mentorId=...
 * Direct link navigation target for Admin -> Mentor Management -> Open Portal.
 * Sets HttpOnly mentor session cookie and 302-redirects to /AB/BC/CD/mentor (zero blank tabs or URL secrets).
 */
export async function GET(request: NextRequest) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return NextResponse.json({ success: false, error: "Cross-site navigation blocked." }, { status: 403 });
  }

  const mentorId = request.nextUrl.searchParams.get("mentorId") || "";
  const result = await issueMentorPortalSession(request, mentorId);

  if (!result.ok) {
    return NextResponse.json(
      { success: false, error: result.error },
      { status: result.status, headers: { "Cache-Control": "no-store" } }
    );
  }

  const response = NextResponse.redirect(new URL("/AB/BC/CD/mentor", request.url), {
    status: 302,
  });
  response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  attachMentorCookie(response, result.sessionToken);
  return response;
}

/**
 * POST /api/admin/mentors/open-portal
 * Preserved for programmatic callers.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await issueMentorPortalSession(request, String(body.mentorId || ""));
    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status, headers: { "Cache-Control": "no-store" } }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        redirectUrl: "/AB/BC/CD/mentor",
        mentorName: result.mentor.name,
        mentorCode: result.mentor.mentor_code,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
    attachMentorCookie(response, result.sessionToken);
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed opening mentor portal.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
