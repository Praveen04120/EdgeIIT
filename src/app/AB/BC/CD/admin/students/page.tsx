import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { Users } from "lucide-react";

export default async function StudentsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Students & Access Management"
      subtitle="Manage enrolled student records, issue unique Student IDs, generate temporary passwords, and verify manual offline/online fee payments."
      phase="Phase 2"
      icon={Users}
      databaseTable="public.students"
      plannedFeatures={[
        "Automatic Student ID generation (e.g. EDGE-2026-0001)",
        "Secure student credential provisioning & password reset",
        "Manual payment verification and fee status toggles",
        "Student enrollment status management (active / suspended / completed)",
        "Batch assignments and multi-batch cross-enrollments",
        "Target exam tracking (JEE Main, Advanced, NEET, Foundation)",
      ]}
    />
  );
}
