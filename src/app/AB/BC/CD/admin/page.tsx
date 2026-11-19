import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, getAdminSession } from "@/lib/adminAuth";
import AdminLoginGate from "@/components/admin/AdminLoginGate";
import AdminOverview from "@/components/admin/AdminOverview";

export default async function AdminRootPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = getAdminSession(token);

  // If unauthenticated: dedicated admin password screen
  if (!session.valid || !session.role) {
    return <AdminLoginGate />;
  }

  // If authenticated as Test Manager: landing page is strictly Test Management
  if (session.role === "test_manager") {
    redirect("/AB/BC/CD/admin/tests");
  }

  // If Super Admin: full Overview dashboard
  return <AdminOverview />;
}
