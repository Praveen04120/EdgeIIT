export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import {
  getMentorGateStatus,
  getStoredAuthConfig,
  rotateManagedPassword,
  updateMentorGateConfig,
} from "@/lib/securityCredentials";

/**
 * GET /api/admin/password
 * Returns non-sensitive metadata for Test Manager and Mentor Portal Gate only.
 * Super Admin self-password management is permanently disabled.
 */
export async function GET(request: NextRequest) {
  const session = await getVerifiedAdminSession(request, true);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Super Admin authorization required." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const [tmCfg, gateStatus] = await Promise.all([
    getStoredAuthConfig(supabase, "test_manager", true),
    getMentorGateStatus(supabase, true),
  ]);

  return NextResponse.json(
    {
      success: true,
      testManager: {
        usingCustomHash: Boolean(tmCfg?.password_hash),
        sessionVersion: tmCfg?.session_version ?? 1,
        updatedAt: tmCfg?.updated_at ?? null,
      },
      mentorPortalGate: gateStatus,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * POST /api/admin/password
 * Manages credentials exclusively for separate portals:
 * - target: "test_manager" (Super Admin only; invalidates all Test Manager sessions)
 * - target: "mentor_portal_gate" (Super Admin only; toggles/updates optional extra portal passcode & invalidates Mentor sessions)
 *
 * Super Admin self-password rotation is permanently disabled and rejected with 403.
 */
export async function POST(request: NextRequest) {
  const session = await getVerifiedAdminSession(request, true);
  if (!session.valid) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (session.role !== "super_admin") {
    return NextResponse.json(
      { success: false, error: "Access denied: Only Super Admin can manage portal passwords." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  try {
    const body = await request.json().catch(() => ({}));
    const target = String(body.target || "").trim();

    if (target === "super_admin") {
      return NextResponse.json(
        {
          success: false,
          error: "Admin Portal password cannot be changed from inside the Admin Portal.",
        },
        { status: 403 }
      );
    }

    if (target === "test_manager") {
      const newPassword = String(body.newPassword || "");
      const confirmPassword = String(body.confirmPassword || "");

      if (!newPassword.trim() || newPassword.trim().length < 8) {
        return NextResponse.json(
          { success: false, error: "New Test Manager password must be at least 8 characters long." },
          { status: 400 }
        );
      }
      if (confirmPassword !== newPassword) {
        return NextResponse.json(
          { success: false, error: "New password and confirmation do not match." },
          { status: 400 }
        );
      }

      const rotated = await rotateManagedPassword(supabase, "test_manager", newPassword.trim(), {
        rotatedBy: "super_admin",
        ip,
      });

      if (!rotated.success) {
        return NextResponse.json({ success: false, error: rotated.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        target: "test_manager",
        sessionVersion: rotated.sessionVersion,
        updatedAt: rotated.updatedAt,
        message: "Test Management Portal password updated successfully. All active Test Manager sessions have been invalidated.",
      });
    }

    if (target === "mentor_portal_gate") {
      const enabled = Boolean(body.enabled);
      const newPassword = body.newPassword ? String(body.newPassword) : undefined;
      const confirmPassword = body.confirmPassword !== undefined ? String(body.confirmPassword) : undefined;

      if (newPassword && newPassword.trim()) {
        if (newPassword.trim().length < 8) {
          return NextResponse.json(
            { success: false, error: "Mentor Portal access passcode must be at least 8 characters long." },
            { status: 400 }
          );
        }
        if (confirmPassword !== undefined && confirmPassword !== newPassword) {
          return NextResponse.json(
            { success: false, error: "Passcode and confirmation do not match." },
            { status: 400 }
          );
        }
      }

      const updated = await updateMentorGateConfig(supabase, {
        enabled,
        newPassword: newPassword?.trim() || undefined,
        ip,
      });

      if (!updated.success) {
        return NextResponse.json({ success: false, error: updated.error }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        target: "mentor_portal_gate",
        enabled: updated.enabled,
        sessionVersion: updated.sessionVersion,
        updatedAt: updated.updatedAt,
        message: updated.enabled
          ? "Mentor Portal access gate updated and active. All existing mentor sessions have been invalidated."
          : "Mentor Portal access gate disabled. All existing mentor sessions have been invalidated.",
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid password target." },
      { status: 400 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed updating password configuration.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
