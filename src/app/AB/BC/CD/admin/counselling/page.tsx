import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { CalendarCheck } from "lucide-react";

export default async function CounsellingPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Counselling Links & IITian Mentorship"
      subtitle="Manage dedicated Calendly scheduling links for each student batch and monitor 1-on-1 mentor-student progress consultations."
      phase="Phase 2"
      icon={CalendarCheck}
      databaseTable="public.counselling_sessions"
      plannedFeatures={[
        "Batch-specific Calendly appointment link routing",
        "Assigned IITian mentor scheduling management",
        "Session attendance logging and meeting notes",
        "Upcoming sessions calendar view and notification triggers",
      ]}
    />
  );
}
