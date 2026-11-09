"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import StudentNavbar from "@/components/student/StudentNavbar";
import ExamResultView from "@/components/student/ExamResultView";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface ResultPageProps {
  params: Promise<{
    attemptId: string;
  }>;
}

export default function StudentResultPage({ params }: ResultPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const attemptId = resolvedParams.attemptId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [student, setStudent] = useState<any>(null);
  const [resultData, setResultData] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadResults() {
      try {
        setLoading(true);
        setError(null);

        // 1. Session check
        const sRes = await fetch("/api/student/session");
        const sData = await sRes.json();
        if (!sData?.student || (!sData.authenticated && !sData.success)) {
          router.replace("/student");
          return;
        }

        if (isMounted) setStudent(sData.student);

        // 2. Fetch results
        const rRes = await fetch(`/api/student/exam/results?attemptId=${attemptId}`);
        const rData = await rRes.json();

        if (!isMounted) return;

        if (rData.success) {
          setResultData(rData);
        } else {
          setError(rData.error || "Failed to load examination results.");
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : "Network error loading scorecard";
        setError(msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (attemptId) {
      loadResults();
    }

    return () => {
      isMounted = false;
    };
  }, [attemptId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F4EE] flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin mx-auto" />
          <h2 className="text-lg font-bold font-display text-[#173F7A]">
            Evaluating Responses &amp; Generating Scorecard...
          </h2>
          <p className="text-xs text-slate-500">
            Authoritative marks calculation, subject breakdown, and detailed solution retrieval.
          </p>
        </div>
      </div>
    );
  }

  if (error || !resultData) {
    return (
      <div className="min-h-screen bg-[#F8F4EE]">
        {student && <StudentNavbar student={student} />}
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-800">Scorecard Unavailable</h2>
            <p className="mt-2 text-xs text-slate-600">{error}</p>
          </div>
          <div className="pt-2">
            <Link
              href="/student/tests"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F7A] text-white font-bold text-xs shadow-md hover:bg-[#1E4D8F] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Tests</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F4EE] text-slate-800 flex flex-col font-sans">
      <StudentNavbar student={student} />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ExamResultView scorecard={resultData.scorecard} review={resultData.review} />
      </main>
    </div>
  );
}
