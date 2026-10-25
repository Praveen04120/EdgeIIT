import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { BrainCircuit } from "lucide-react";

export default async function MindMapsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Mind Maps & Formula Sheets"
      subtitle="Organize chapter-wise visual revision trees, formula cheat sheets, and high-yield notes linked directly to secure Google Drive folders."
      phase="Phase 2"
      icon={BrainCircuit}
      databaseTable="public.study_resources"
      plannedFeatures={[
        "Google Drive folder and file linking with preview thumbnails",
        "Subject-wise tagging (Physics, Chemistry, Mathematics, Biology)",
        "Chapter-wise categorization and revision difficulty tags",
        "Direct watermarking and view-only permissions for active students",
        "Version control for updated formula sheets and study notes",
      ]}
    />
  );
}
