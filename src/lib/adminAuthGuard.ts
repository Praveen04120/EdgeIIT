import { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, AdminRole, getAdminSession } from "./adminAuth";
import { getSupabaseServerClient } from "./supabaseServer";
import { getRoleSessionVersion } from "./securityCredentials";

export async function getVerifiedAdminSession(
  requestOrToken: NextRequest | string | null | undefined,
  forceRefresh = false
): Promise<{ valid: boolean; role?: AdminRole; ver?: number }> {
  let token: string | null | undefined = null;
  if (typeof requestOrToken === "string") {
    token = requestOrToken;
  } else if (requestOrToken && typeof requestOrToken === "object" && "cookies" in requestOrToken) {
    token = requestOrToken.cookies.get(ADMIN_COOKIE_NAME)?.value;
  }

  const session = getAdminSession(token);
  if (!session.valid || !session.role) {
    return { valid: false };
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return session;
  }

  const currentVersion = await getRoleSessionVersion(supabase, session.role, forceRefresh);
  const tokenVersion = session.ver ?? 1;
  if (tokenVersion !== currentVersion) {
    return { valid: false };
  }

  return { valid: true, role: session.role, ver: tokenVersion };
}
