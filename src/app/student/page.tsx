"use client";

import React, { useState, useEffect } from "react";
import StudentNavbar from "@/components/student/StudentNavbar";
import StudentDashboard from "@/components/student/StudentDashboard";
import StudentLoginGate from "@/components/student/StudentLoginGate";
import StudentRegistrationFlow from "@/components/student/StudentRegistrationFlow";
import { Loader2 } from "lucide-react";

export default function StudentPortalRootPage() {
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [regToken, setRegToken] = useState<string | null>(null);

  const checkSession = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/student/session");
      const data = await res.json();
      if ((data.authenticated || data.success) && data.student) {
        setStudent(data.student);
      } else {
        setStudent(null);
      }
    } catch {
      setStudent(null);
    } finally {
      setLoading(false);
    }
  };

  // Check URL query parameters for registration token immediately so registration screen never waits on session check
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const token = params.get("reg_token");
      if (token) {
        setRegToken(token);
        setLoading(false);
        return;
      }
    }
    checkSession();
  }, []);

  const handleLoginSuccess = (studentData?: any) => {
    if (studentData) {
      setStudent(studentData);
    }
    checkSession();
  };

  const handleRegistrationComplete = () => {
    // Clear registration token from URL
    setRegToken(null);
    if (typeof window !== "undefined" && window.history?.replaceState) {
      window.history.replaceState({}, document.title, "/student");
    }
    checkSession();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F4EE] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin" />
      </div>
    );
  }

  // 1. If customer has a verified post-payment registration token, show registration flow
  if (regToken) {
    return (
      <StudentRegistrationFlow
        token={regToken}
        onRegistrationComplete={handleRegistrationComplete}
      />
    );
  }

  // 2. If unauthenticated, show dedicated student login gate
  if (!student) {
    return <StudentLoginGate onLoginSuccess={handleLoginSuccess} />;
  }

  // 3. If authenticated, show full student portal layout
  return (
    <div className="min-h-screen bg-[#F8F4EE] text-slate-800 flex flex-col font-sans">
      <StudentNavbar student={student} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <StudentDashboard student={student} />
      </main>
    </div>
  );
}
