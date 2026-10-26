"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import StudentNavbar from "@/components/student/StudentNavbar";
import StudentFormulaSheetsView from "@/components/student/StudentFormulaSheetsView";
import { Loader2 } from "lucide-react";

export default function StudentFormulaSheetsPage() {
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
      <div className="min-h-screen bg-[#FFFDF9] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin" />
      </div>
    );
  }

  if (!student) return null;

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-slate-800 flex flex-col font-sans">
      <StudentNavbar student={student} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <StudentFormulaSheetsView />
      </main>
    </div>
  );
}
