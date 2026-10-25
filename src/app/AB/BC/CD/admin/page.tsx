import React from "react";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminLoginGate from "@/components/admin/AdminLoginGate";
import AdminOverview from "@/components/admin/AdminOverview";

export default async function AdminRootPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const isAuthenticated = verifyAdminSessionToken(token);

  // If unauthenticated: dedicated admin password screen
  if (!isAuthenticated) {
    return <AdminLoginGate />;
  }

  // If authenticated: full Overview dashboard
  return <AdminOverview />;
}
