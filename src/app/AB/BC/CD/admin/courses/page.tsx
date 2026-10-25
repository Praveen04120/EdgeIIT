import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { GraduationCap } from "lucide-react";

export default async function CoursesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Courses & Batches Management"
      subtitle="Configure academic programs for JEE and NEET, set up academic-year batches, define starting dates, and assign batch mentors."
      phase="Phase 2"
      icon={GraduationCap}
      databaseTable="public.courses & public.batches"
      plannedFeatures={[
        "Course catalog configuration (JEE 11/12/Dropper, NEET 11/12/Dropper)",
        "Batch creation and academic year scheduling (e.g. 2026–2027)",
        "Batch-specific mentor assignments and student caps",
        "Configuring batch-dedicated Calendly consultation URLs",
        "Active / Archive status controls for concluded batches",
      ]}
    />
  );
}
