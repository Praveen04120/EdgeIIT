"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  FileQuestion,
  BrainCircuit,
  CalendarCheck,
  Award,
  Clock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Play,
  TrendingUp,
  User,
  GraduationCap,
  Sparkles,
  ExternalLink,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

interface StudentDashboardProps {
  student: {
    id: string;
    studentId: string;
    fullName: string;
    email: string;
    phone: string;
    targetExam: string;
    targetYear: string;
    course: string;
    batch: string;
    batchId?: string;
    paymentStatus: string;
    calendlyLink?: string | null;
    hasPublishedAits?: boolean;
    aitsCount?: number;
  };
}

export default function StudentDashboard({ student }: StudentDashboardProps) {
  const [tests, setTests] = useState<any[]>([]);
  const [mindMapsCount, setMindMapsCount] = useState(0);
  const [counsellingLink, setCounsellingLink] = useState<string | null>(student.calendlyLink || null);
  const [counsellingInfo, setCounsellingInfo] = useState<{
    isPaidBatch: boolean;
    calendlyLink?: string | null;
    activeBooking?: any;
  }>({
    isPaidBatch: student.paymentStatus === "verified" || Boolean(student.batchId),
    calendlyLink: student.calendlyLink || null,
    activeBooking: null,
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, rRes, cRes] = await Promise.all([
        fetch("/api/student/tests"),
        fetch("/api/student/resources"),
        fetch("/api/student/counselling"),
      ]);

      const tData = await tRes.json();
      const rData = await rRes.json();
      const cData = await cRes.json();

      if (tData.success) {
        setTests(tData.tests || []);
      }
      if (rData.success) {
        setMindMapsCount((rData.mindMaps || []).length);
      }
      if (cData.success && cData.counselling) {
        setCounsellingInfo({
          isPaidBatch: cData.counselling.isPaidBatch ?? (student.paymentStatus === "verified" || Boolean(student.batchId)),
          calendlyLink: cData.counselling.calendlyLink || null,
          activeBooking: cData.counselling.activeBooking || null,
        });
        if (cData.counselling.calendlyLink) {
          setCounsellingLink(cData.counselling.calendlyLink);
        }
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Derived test buckets
  const inProgressTest = tests.find((t) => t.attemptStatus === "in_progress");
  const completedTests = tests.filter((t) => t.attemptStatus === "completed");
  const availableTests = tests.filter((t) => t.attemptStatus === "not_started");

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* 1. Welcome Profile Banner */}
      <div className="bg-gradient-to-br from-[#173F7A] via-[#1E4D8F] to-[#315C96] rounded-3xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-[#E5CBA9] text-xs font-bold border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              <span>EdgeIIT Candidate Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-white !text-white">
              Welcome back, {student.fullName}!
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-xl leading-relaxed">
              Targeting {student.targetExam} ({student.targetYear}). Track your assigned CBT mock tests, review chapter visual mind maps, and consult your IITian mentor.
            </p>
          </div>

          <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2 text-xs">
            <div className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/10 font-mono text-[11px] font-bold text-white !text-white">
              ID: {student.studentId}
            </div>
            <div className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/10 flex items-center gap-1.5 font-medium text-white !text-white">
              <GraduationCap className="w-3.5 h-3.5 text-[#E5CBA9]" />
              <span>{student.batch}</span>
            </div>
            <div
              className={`px-3 py-1 rounded-full font-bold text-[10px] uppercase tracking-wider ${
                student.paymentStatus === "verified"
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                  : student.paymentStatus === "partial"
                  ? "bg-sky-500/25 text-sky-100 border border-sky-300/40"
                  : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
              }`}
            >
              {student.paymentStatus === "verified"
                ? "Verified Enrollment"
                : student.paymentStatus === "partial"
                ? "Partial Payment Pending"
                : "Pending Verification"}
            </div>
          </div>
        </div>
      </div>

      {/* 2. In-Progress Test Alert Banner (if active) */}
      {inProgressTest && (
        <div className="p-5 sm:p-6 rounded-3xl bg-amber-50 border-2 border-amber-300 text-amber-950 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-pulse-subtle">
          <div className="flex items-start gap-3.5">
            <div className="p-3 rounded-2xl bg-amber-500 text-white shrink-0">
              <Clock className="w-6 h-6 animate-spin" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 bg-amber-200/60 px-2 py-0.5 rounded-md">
                Active Examination In Progress
              </span>
              <h3 className="text-base sm:text-lg font-bold text-amber-950 mt-1">
                {inProgressTest.title}
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                Your examination timer is running. Click resume to restore your saved responses.
              </p>
            </div>
          </div>

          <Link
            href={`/student/exam/${inProgressTest.id}`}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm transition-all shadow-md shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume Examination Now</span>
          </Link>
        </div>
      )}

      {/* 3. Core Metric Cards (AITS shown dynamically only when published/assigned to student's batch) */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-2 ${
          student.hasPublishedAits ? "lg:grid-cols-4" : "lg:grid-cols-3"
        } gap-4 sm:gap-5`}
      >
        {/* CBT Tests */}
        <Link
          href="/student/tests"
          className="p-5 rounded-3xl bg-[#FFFDF9] border border-slate-200 hover:border-[#173F7A]/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-[#173F7A] transition-colors">
              CBT Mock Tests
            </span>
            <div className="p-2.5 rounded-2xl bg-purple-50 text-purple-700 group-hover:scale-105 transition-transform">
              <FileQuestion className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#202124]">
              {loading ? "..." : tests.length}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{completedTests.length} completed</span>
              <span className="text-[#173F7A] font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                View &rarr;
              </span>
            </p>
          </div>
        </Link>

        {/* All India Test Series (AITS) — Dynamic Visibility (only when published & assigned) */}
        {student.hasPublishedAits && (
          <Link
            href="/student/aits"
            className="p-5 rounded-3xl bg-[#FFFDF9] border border-slate-200 hover:border-[#173F7A]/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
          >
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-[#173F7A] transition-colors">
                AITS Series
              </span>
              <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-700 group-hover:scale-105 transition-transform">
                <Award className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xl font-extrabold text-[#173F7A]">
                All India Test Series
              </div>
              <p className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                <span>
                  {student.aitsCount
                    ? `${student.aitsCount} published paper${student.aitsCount === 1 ? "" : "s"}`
                    : "Mock tests & solutions"}
                </span>
                <span className="text-[#173F7A] font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                  Open &rarr;
                </span>
              </p>
            </div>
          </Link>
        )}

        {/* Mind Maps */}
        <Link
          href="/student/mind-maps"
          className="p-5 rounded-3xl bg-[#FFFDF9] border border-slate-200 hover:border-[#173F7A]/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-[#173F7A] transition-colors">
              Mind Maps
            </span>
            <div className="p-2.5 rounded-2xl bg-blue-50 text-blue-700 group-hover:scale-105 transition-transform">
              <BrainCircuit className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-3xl font-extrabold text-[#202124]">
              {loading ? "..." : mindMapsCount}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>Google Drive visual charts</span>
              <span className="text-[#173F7A] font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                Explore &rarr;
              </span>
            </p>
          </div>
        </Link>

        {/* IITian Counselling */}
        <Link
          href="/student/counselling"
          className="p-5 rounded-3xl bg-[#FFFDF9] border border-slate-200 hover:border-[#173F7A]/40 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
        >
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-[#173F7A] transition-colors">
              1-on-1 Counselling
            </span>
            <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-700 group-hover:scale-105 transition-transform">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="text-sm font-bold text-[#173F7A]">
              {counsellingInfo.activeBooking
                ? "Active Booking"
                : counsellingInfo.isPaidBatch
                ? "Mentorship Active"
                : counsellingLink
                ? "Calendly Active"
                : "Cohort Enrolled"}
            </div>
            <p className="text-xs text-slate-500 mt-1 flex items-center justify-between">
              <span>{counsellingInfo.activeBooking ? "View session details" : "Schedule IITian session"}</span>
              <span className="text-[#173F7A] font-semibold group-hover:translate-x-0.5 transition-transform inline-flex items-center">
                {counsellingInfo.activeBooking ? "Manage \u2192" : "Book \u2192"}
              </span>
            </p>
          </div>
        </Link>
      </div>

      {/* 4. Main Section: Available Tests & Quick Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Left 2 Cols: Assigned Tests */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#173F7A] font-display">
                Assigned CBT Mock Tests
              </h2>
              <p className="text-xs text-slate-500">
                Official NTA pattern practice tests for {student.targetExam}
              </p>
            </div>
            <Link
              href="/student/tests"
              className="text-xs font-bold text-[#173F7A] hover:underline inline-flex items-center gap-1"
            >
              <span>View All Tests</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-xs flex items-center justify-center gap-2 bg-[#FFFDF9] rounded-3xl border border-slate-200">
              <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
              <span>Loading assigned examination tests...</span>
            </div>
          ) : tests.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-slate-300 bg-[#FFFDF9] space-y-2">
              <FileQuestion className="w-10 h-10 mx-auto text-slate-300" />
              <h3 className="text-sm font-bold text-slate-700">No Tests Assigned Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Your cohort coordinator will publish and assign mock examinations here according to your academic schedule.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tests.slice(0, 3).map((test) => (
                <div
                  key={test.id}
                  className="p-5 rounded-3xl bg-[#FFFDF9] border border-slate-200 hover:border-slate-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                        {test.examType}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500 font-medium">
                        {test.questionCount} Questions • {test.durationMinutes} Mins • {test.totalMarks} Marks
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#202124] line-clamp-1">{test.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      Marking: +{test.positiveMarks} / -{test.negativeMarks} per question
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {test.attemptStatus === "completed" ? (
                      <Link
                        href={`/student/results/${test.attempt?.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Score: {test.attempt?.totalScore}/{test.totalMarks}</span>
                      </Link>
                    ) : test.attemptStatus === "in_progress" ? (
                      <Link
                        href={`/student/exam/${test.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white transition-colors shadow-xs"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Resume</span>
                      </Link>
                    ) : (
                      <Link
                        href={`/student/tests`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#173F7A] hover:bg-[#315C96] text-white transition-colors shadow-xs"
                      >
                        <span>Start Test</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: IITian Counselling & Resources Quick Access */}
        <div className="space-y-5">
          {/* IITian Counselling Box */}
          <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-[#173F7A] text-white shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-[#173F7A] text-sm">1-on-1 IITian Mentorship</h3>
                <p className="text-xs text-slate-600">Personalized strategy sessions</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Book your 1-on-1 consultation with an IITian to review exam temperament, clear study backlogs, and plan test pacing.
            </p>

            {counsellingInfo.isPaidBatch ? (
              <Link
                href="/student/counselling"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white font-bold text-xs shadow-xs transition-colors"
              >
                <span>
                  {counsellingInfo.activeBooking
                    ? "View Mentorship Booking"
                    : "Book Mentorship Session"}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            ) : counsellingLink ? (
              <a
                href={counsellingLink}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white font-bold text-xs shadow-xs transition-colors"
              >
                <span>Book Free Session</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <div className="p-3 rounded-xl bg-white/60 text-xs text-slate-500 text-center border border-slate-200">
                Cohort link being configured by your coordinator.
              </div>
            )}
          </div>

          {/* Quick Study Resources Widget */}
          <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-slate-200 space-y-3">
            <h3 className="font-bold text-[#173F7A] text-sm">Quick Visual Resources</h3>
            <p className="text-xs text-slate-500">
              High-yield chapter diagrams stored on Google Drive.
            </p>
            <div className="pt-1 flex flex-col gap-2">
              <Link
                href="/student/mind-maps"
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-[#F1E4D2]/30 text-xs font-semibold text-slate-700 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-blue-600" />
                  <span>Mind Maps</span>
                </div>
                <span className="font-mono text-slate-400">{mindMapsCount} files</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
