import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, getAdminSession } from "@/lib/adminAuth";
import MentorManagement from "@/components/admin/MentorManagement";

export const dynamic = "force-dynamic";

export default async function MentorsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = getAdminSession(token);

  if (!session.valid || !session.role) {
    redirect("/AB/BC/CD/admin");
  }

  // Part 6.1: Strictly Super Admin only; Test Manager is redirected
  if (session.role !== "super_admin") {
    redirect("/AB/BC/CD/admin/tests");
  }

  return <MentorManagement />;
}
