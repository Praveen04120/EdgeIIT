import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { FolderTree } from "lucide-react";

export default async function ResourcesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Resource Assignments"
      subtitle="Control batch-level and individual student access permissions for test series, revision packs, and proprietary study resources."
      phase="Phase 2"
      icon={FolderTree}
      databaseTable="public.resource_assignments"
      plannedFeatures={[
        "Batch-wide bulk material unlock (e.g. all Class 11 JEE students)",
        "Individual student resource assignment and access expiration dates",
        "Prerequisite tracking (unlock tests only after completing practice sets)",
        "Audit log tracking when students access sensitive material",
      ]}
    />
  );
}
