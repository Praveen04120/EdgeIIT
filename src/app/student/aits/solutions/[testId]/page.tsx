"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import StudentNavbar from "@/components/student/StudentNavbar";
import StudentAitsSolutionsView from "@/components/student/StudentAitsSolutionsView";
import { Loader2 } from "lucide-react";

export default function StudentAitsSolutionsPage({
  params,
}: {
  params: Promise<{ testId: string }>;
}) {
  const { testId } = use(params);
  const router = useRouter();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function checkSession() {
      try {
        const res = await fetch("/api/student/session");
        const data = await res.json();
        if (!data?.student || (!data.authenticated && !data.success)) {
          router.replace("/student");
          return;
        }
        if (isMounted) setStudent(data.student);
      } catch {
        router.replace("/student");
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    checkSession();
    return () => {
      isMounted = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F4EE] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin" />
      </div>
    );
  }

  if (!student) return null;

  return (
    <div className="min-h-screen bg-[#F8F4EE]">
      <StudentNavbar student={student} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <StudentAitsSolutionsView testId={testId} />
      </main>
    </div>
  );
}
