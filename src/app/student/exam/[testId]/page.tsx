"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import CbtExamInterface, {
  ExamQuestion,
  StudentResponse,
} from "@/components/student/CbtExamInterface";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface ExamPageProps {
  params: Promise<{
    testId: string;
  }>;
}

export default function StudentExamPage({ params }: ExamPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const testId = resolvedParams.testId;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [examData, setExamData] = useState<{
    test: any;
    attempt: any;
    questions: ExamQuestion[];
    savedResponses: Record<string, StudentResponse>;
    student: any;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function initExam() {
      try {
        setLoading(true);
        setError(null);

        // 1. Check student session
        const sessionRes = await fetch("/api/student/session");
        const sessionData = await sessionRes.json();

        if (!sessionData?.student || (!sessionData.authenticated && !sessionData.success)) {
          router.replace("/student");
          return;
        }

        // 2. Start / Resume exam attempt
        const startRes = await fetch("/api/student/exam/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ testId }),
        });

        const startData = await startRes.json();

        if (!isMounted) return;

        if (startData.isCompleted && startData.attemptId) {
          // Already submitted, redirect to results scorecard
          router.replace(`/student/results/${startData.attemptId}`);
          return;
        }

        if (!startData.success) {
          setError(startData.error || "Unable to initialize examination session.");
          setLoading(false);
          return;
        }

        setExamData({
          test: startData.test,
          attempt: startData.attempt,
          questions: startData.questions,
          savedResponses: startData.savedResponses || {},
          student: sessionData.student,
        });
      } catch (err: unknown) {
        if (!isMounted) return;
        const msg = err instanceof Error ? err.message : "Failed to load examination";
        setError(msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (testId) {
      initExam();
    }

    return () => {
      isMounted = false;
    };
  }, [testId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F4EE] flex flex-col items-center justify-center p-4">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#173F7A] animate-spin mx-auto" />
          <h2 className="text-lg font-bold font-display text-[#173F7A]">
            Initializing Examination Environment...
          </h2>
          <p className="text-xs text-slate-500 max-w-sm">
            Verifying candidate credentials, synchronizing server timer, and loading questions.
          </p>
        </div>
      </div>
    );
  }

  if (error || !examData) {
    return (
      <div className="min-h-screen bg-[#F8F4EE] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display text-slate-800">
              Examination Access Issue
            </h2>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">{error}</p>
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
    <CbtExamInterface
      test={examData.test}
      attempt={examData.attempt}
      questions={examData.questions}
      initialResponses={examData.savedResponses}
      student={examData.student}
    />
  );
}
