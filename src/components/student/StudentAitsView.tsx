"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Award,
  Calendar,
  Clock,
  CheckCircle2,
  Play,
  Lock,
  BookOpen,
  Download,
  RefreshCw,
  AlertCircle,
  Trophy,
  ExternalLink,
  Timer,
} from "lucide-react";

interface AitsTestItem {
  id: string;
  aitsFolderId: string;
  aitsFolderName: string;
  sequenceNumber: number;
  title: string;
  description: string | null;
  examType: "JEE" | "NEET";
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
  scheduledDate: string | null;
  formattedDate: string;
  windowLabel: string;
  availabilityStatus: "live_soon" | "live" | "in_progress" | "completed" | "missed";
  canStart: boolean;
  canResume: boolean;
  canViewResult: boolean;
  canViewSolutions: boolean;
  windowStartIso: string | null;
  windowEndIso: string | null;
  statusReason: string;
  attempt: {
    id: string;
    status: string;
    startedAt: string;
    submittedAt: string | null;
    deadlineAt: string;
    totalScore: number | null;
    maxMarks: number;
    percentage: number | null;
  } | null;
}

interface BatchScheduleInfo {
  fileUrl: string;
  downloadUrl: string;
  fileName: string;
  mimeType: string;
  batchName: string;
  updatedAt: string;
}

export default function StudentAitsView() {
  const [tests, setTests] = useState<AitsTestItem[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<BatchScheduleInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingTestId, setStartingTestId] = useState<string | null>(null);

  const fetchAits = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/aits", { cache: "no-store" });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Unable to load AITS tests right now.");
      } else {
        setFolders(data.folders || []);
        setTests(data.tests || []);
        setSchedule(data.schedule || null);
      }
    } catch {
      if (!silent) setError("Network error loading your AITS dashboard.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load + lightweight periodic refresh + visibility sync so 9:00 AM IST unlock triggers automatically
  useEffect(() => {
    fetchAits(false);
    const interval = setInterval(() => {
      fetchAits(true);
    }, 30000);

    const onVis = () => {
      if (document.visibilityState === "visible") fetchAits(true);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [fetchAits]);

  // Schedule exact boundary wakeup when an upcoming window opens/closes within 3 hours
  useEffect(() => {
    const now = Date.now();
    const upcomingMs = tests
      .flatMap((t) => [
        t.windowStartIso ? new Date(t.windowStartIso).getTime() : 0,
        t.windowEndIso ? new Date(t.windowEndIso).getTime() : 0,
      ])
      .filter((ms) => ms > now && ms - now <= 3 * 60 * 60 * 1000)
      .sort((a, b) => a - b)[0];

    if (!upcomingMs) return;
    const delay = Math.max(500, upcomingMs - now + 750);
    const timer = setTimeout(() => {
      fetchAits(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [tests, fetchAits]);

  const handleStartTest = async (testId: string) => {
    setStartingTestId(testId);
    setError(null);
    try {
      const res = await fetch("/api/student/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Unable to start this AITS examination.");
        await fetchAits(true);
        setStartingTestId(null);
        return;
      }
      window.location.href = `/student/exam/${testId}`;
    } catch {
      setError("Network error launching exam window.");
      setStartingTestId(null);
    }
  };

  const completedCount = tests.filter((t) => t.availabilityStatus === "completed").length;
  const availableCount = tests.filter(
    (t) => t.availabilityStatus === "live" || t.availabilityStatus === "in_progress"
  ).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#173F7A] via-[#1E4D8F] to-[#315C96] rounded-3xl p-5 sm:p-8 text-white shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#E5CBA9] text-xs font-bold border border-white/10">
            <Trophy className="w-3.5 h-3.5" />
            <span>All India Test Series (AITS)</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold font-display tracking-tight text-white !text-white">
            All India Test Series
          </h1>
          <p className="text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
            National-level weekly mock tests with detailed performance analytics and solutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {schedule && (
            <>
              <a
                href={schedule.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Schedule</span>
              </a>
              <a
                href={schedule.downloadUrl}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#E5CBA9] hover:bg-[#d8bb94] text-[#173F7A] text-xs font-extrabold transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Schedule</span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => fetchAits(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/15 transition-colors"
            aria-label="Refresh AITS tests"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Clean Summary Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-slate-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Tests
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-[#173F7A] mt-1">
            {loading ? "..." : tests.length}
          </div>
        </div>
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-slate-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Available Now
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
            {loading ? "..." : availableCount}
          </div>
        </div>
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF9] border border-slate-200">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Completed
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            {loading ? "..." : completedCount}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* AITS Papers List */}
      {loading ? (
        <div className="p-10 sm:p-12 rounded-3xl bg-[#FFFDF9] border border-slate-200 text-center text-sm text-slate-500">
          Loading tests...
        </div>
      ) : tests.length === 0 ? (
        <div className="p-10 sm:p-12 rounded-3xl bg-[#FFFDF9] border border-dashed border-slate-300 text-center space-y-2">
          <Award className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            No AITS tests available yet
          </h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tests.map((test) => {
            const badge =
              test.availabilityStatus === "live"
                ? { label: "Available", cls: "bg-emerald-100 text-emerald-800 border-emerald-300" }
                : test.availabilityStatus === "in_progress"
                  ? { label: "In Progress", cls: "bg-amber-100 text-amber-800 border-amber-300" }
                  : test.availabilityStatus === "completed"
                    ? { label: "Completed", cls: "bg-blue-100 text-[#173F7A] border-blue-200" }
                    : test.availabilityStatus === "missed"
                      ? { label: "Missed", cls: "bg-rose-100 text-rose-800 border-rose-200" }
                      : { label: "Coming Soon", cls: "bg-slate-100 text-slate-700 border-slate-200" };

            return (
              <div
                key={test.id}
                className="p-5 sm:p-6 rounded-3xl bg-[#FFFDF9] border border-slate-200 shadow-xs flex flex-col justify-between gap-4 hover:border-[#173F7A]/40 transition-all min-w-0"
              >
                <div className="space-y-2.5 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#173F7A]/10 text-[#173F7A] text-[11px] font-extrabold">
                      Test #{test.sequenceNumber} &bull; {test.examType}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border shrink-0 ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-extrabold text-[#202124] leading-snug break-words">
                    {test.title}
                  </h3>

                  {test.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 break-words">{test.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#173F7A] shrink-0" />
                      <span className="font-bold">{test.formattedDate}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Timer className="w-3.5 h-3.5 text-[#315C96] shrink-0" />
                      <span>
                        {test.durationMinutes} min &bull; {test.questionCount} Qs
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800">
                      Max Marks: {test.totalMarks}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  {test.availabilityStatus === "completed" && test.attempt ? (
                    <span className="text-xs font-bold text-[#173F7A]">
                      Score: {test.attempt.totalScore ?? 0} / {test.attempt.maxMarks} ({test.attempt.percentage ?? 0}%)
                    </span>
                  ) : (
                    <span />
                  )}

                  {test.availabilityStatus === "live" && (
                    <button
                      type="button"
                      disabled={startingTestId === test.id}
                      onClick={() => handleStartTest(test.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-xs disabled:opacity-50"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{startingTestId === test.id ? "Launching..." : "Start Now"}</span>
                    </button>
                  )}

                  {test.availabilityStatus === "in_progress" && (
                    <Link
                      href={`/student/exam/${test.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Resume Test</span>
                    </Link>
                  )}

                  {test.availabilityStatus === "completed" && test.attempt && (
                    <Link
                      href={`/student/results/${test.attempt.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-extrabold shadow-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>View Result</span>
                    </Link>
                  )}

                  {test.availabilityStatus === "missed" && (
                    <Link
                      href={`/student/aits/solutions/${test.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-xs"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>View Solutions</span>
                    </Link>
                  )}

                  {test.availabilityStatus === "live_soon" && (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200 text-slate-600 text-xs font-bold cursor-not-allowed"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Coming Soon</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
