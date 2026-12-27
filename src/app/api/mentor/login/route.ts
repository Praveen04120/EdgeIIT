export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllMentors, sanitizeMentor } from "@/lib/mentors";
import {
  MENTOR_COOKIE_NAME,
  MENTOR_SESSION_MAX_AGE_SECONDS,
  checkMentorRateLimit,
  createMentorSessionToken,
  recordMentorFailedAttempt,
  resetMentorRateLimit,
  verifyMentorPassword,
} from "@/lib/mentorAuth";
import { verifyMentorGate } from "@/lib/securityCredentials";

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  const rateLimit = checkMentorRateLimit(ip);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: `Too many failed login attempts. Try again in ${rateLimit.waitSeconds} seconds.`,
      },
      { status: 429 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { success: false, error: "Authentication service temporarily unavailable." },
      { status: 500 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const mentorCode = String(body.mentorId || body.mentorCode || "").trim().toUpperCase();
    const password = String(body.password || "");
    const gatePasscode = body.gatePasscode !== undefined ? String(body.gatePasscode) : undefined;

    if (!mentorCode || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter both your Mentor ID and password." },
        { status: 400 }
      );
    }

    // 1. Optional portal-level access gate (separate from individual mentor credentials)
    const gateCheck = await verifyMentorGate(supabase, gatePasscode);
    if (!gateCheck.allowed) {
      recordMentorFailedAttempt(ip);
      return NextResponse.json(
        { success: false, error: gateCheck.error || "Invalid portal access passcode." },
        { status: 401 }
      );
    }

    // 2. Look up mentor strictly by unique Mentor ID
    const mentors = await getAllMentors(supabase);
    const mentor = mentors.find(
      (m) => (m.mentor_code || "").trim().toUpperCase() === mentorCode
    );

    if (!mentor || !mentor.password_hash) {
      recordMentorFailedAttempt(ip);
      return NextResponse.json(
        { success: false, error: "Invalid Mentor ID or password." },
        { status: 401 }
      );
    }

    if (!mentor.is_active) {
      return NextResponse.json(
        {
          success: false,
          error: "Your mentor account has been deactivated. Please contact EdgeIIT administration.",
        },
        { status: 403 }
      );
    }

    if (!verifyMentorPassword(password, mentor.password_hash)) {
      const fail = recordMentorFailedAttempt(ip);
      if (fail.isLocked) {
        return NextResponse.json(
          { success: false, error: "Too many failed attempts. Account temporarily locked for 15 minutes." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { success: false, error: "Invalid Mentor ID or password." },
        { status: 401 }
      );
    }

    resetMentorRateLimit(ip);

    const token = createMentorSessionToken({
      mentorId: mentor.id,
      mentorCode: mentor.mentor_code!,
      name: mentor.name,
      sessionVersion: mentor.session_version ?? 1,
      gateVersion: gateCheck.gateVersion,
    });

    const response = NextResponse.json({
      success: true,
      mentor: sanitizeMentor(mentor),
      message: "Signed in to EdgeIIT Mentor Portal.",
    });

    response.cookies.set({
      name: MENTOR_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MENTOR_SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Mentor authentication error.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
