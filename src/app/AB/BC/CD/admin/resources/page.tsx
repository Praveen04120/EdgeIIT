import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, getAdminSession } from "@/lib/adminAuth";
import AssignmentsManagement from "@/components/admin/AssignmentsManagement";

export default async function ResourcesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = getAdminSession(token);

  if (!session.valid || !session.role) {
    redirect("/AB/BC/CD/admin");
  }

  if (session.role !== "super_admin") {
    redirect("/AB/BC/CD/admin/tests");
  }

  return <AssignmentsManagement />;
}
