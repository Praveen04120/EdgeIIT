import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME } from "@/lib/adminAuth";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import TestsManagement from "@/components/admin/TestsManagement";

export default async function TestsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = await getVerifiedAdminSession(token);

  if (!session.valid || !session.role) {
    redirect("/AB/BC/CD/admin");
  }

  return <TestsManagement role={session.role} />;
}
