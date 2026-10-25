import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminPlaceholderSection from "@/components/admin/AdminPlaceholderSection";
import { FileQuestion } from "lucide-react";

export default async function TestsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    redirect("/AB/BC/CD/admin");
  }

  return (
    <AdminPlaceholderSection
      title="Tests & Question Bank"
      subtitle="Author question banks, define subjects and chapters, configure NTA-standard marking schemes, and schedule full mock tests."
      phase="Phase 2 / Phase 3"
      icon={FileQuestion}
      databaseTable="public.tests & public.questions"
      plannedFeatures={[
        "Question Bank hierarchy: Subject > Chapter > Topic > Question",
        "Rich-text equation and LaTeX formula support for math & chemistry",
        "Single-choice (MCQ) and numerical response questions",
        "NTA-pattern negative marking schemes (+4 / -1 rules)",
        "Timed test duration configuration (e.g. 180 minutes)",
        "Detailed step-by-step solutions for post-exam review",
      ]}
    />
  );
}
