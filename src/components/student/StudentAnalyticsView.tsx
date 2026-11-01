"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  BarChart3,
  TrendingUp,
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  Calendar,
  Eye,
  RefreshCw,
  AlertCircle,
  Play,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";

interface AttemptHistoryItem {
  attemptId: string;
  testId: string;
  testTitle: string;
  examType: "JEE" | "NEET";
  submittedAt: string;
  timeSpentMinutes: number;
  score: number;
  maxMarks: number;
  percentage: number;
  accuracy: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
}

interface AnalyticsData {
  summary: {
    totalCompleted: number;
    averagePercentage: number;
    highestScore: number;
    overallAccuracy: number;
  };
  attemptsHistory: AttemptHistoryItem[];
  subjectAccuracy: Record<
    string,
    {
      accuracy: number;
      questionsAttempted: number;
      netScore: number;
    }
  >;
}

export default function StudentAnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/analytics");
      const json = await res.json();
      if (json.success) {
        setData(json);
      } else {
        setError(json.error || "Failed to load examination analytics");
      }
    } catch {
      setError("Network error while loading analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-[#173F7A] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-500">Computing genuine examination analytics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
        <p className="text-sm font-bold text-rose-900">{error || "Unable to display analytics"}</p>
        <button
          onClick={fetchAnalytics}
          className="px-4 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  const { summary, attemptsHistory, subjectAccuracy } = data;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold mb-2">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>CBT Diagnostics &amp; Trends</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            Performance Analytics
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Objective performance metrics calculated exclusively from your completed JEE/NEET test attempts.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {summary.totalCompleted === 0 ? (
        /* Honest Empty State */
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-4 max-w-xl mx-auto shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-[#173F7A]/10 text-[#173F7A] flex items-center justify-center mx-auto">
            <BarChart3 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-lg font-display text-slate-900">
              No Completed Tests Yet
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Once you complete your assigned JEE or NEET computer-based mock tests, your authoritative scores, subject accuracy, and performance progression will automatically appear here.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/student/tests"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-md transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Explore Assigned Tests</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* 2. Primary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl bg-gradient-to-br from-[#173F7A] to-[#315C96] text-white shadow-md">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5CBA9] block">
                Tests Completed
              </span>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-white !text-white">
                {summary.totalCompleted}
              </p>
              <p className="mt-1 text-xs text-white/70">Verified attempts evaluated</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Average Score %
              </span>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A]">
                {summary.averagePercentage}%
              </p>
              <p className="mt-1 text-xs text-slate-500">Across all completed papers</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Overall Accuracy
              </span>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-emerald-600">
                {summary.overallAccuracy}%
              </p>
              <p className="mt-1 text-xs text-slate-500">Correct answers / Attempted</p>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Highest Score
              </span>
              <p className="mt-2 text-3xl sm:text-4xl font-extrabold font-display text-amber-600">
                {summary.highestScore}
              </p>
              <p className="mt-1 text-xs text-slate-500">Peak performance mark</p>
            </div>
          </div>

          {/* 3. Subject-Wise Accuracy Cards */}
          {Object.keys(subjectAccuracy).length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#173F7A]" />
                <h3 className="font-bold text-base font-display text-[#173F7A]">
                  Subject-Wise Diagnostic Accuracy
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(subjectAccuracy).map(([subj, stats]) => (
                  <div
                    key={subj}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#173F7A]">{subj}</span>
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        {stats.accuracy}% Accuracy
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#173F7A] h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, stats.accuracy))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 font-medium">
                      <span>{stats.questionsAttempted} Questions attempted</span>
                      <span className="font-bold text-slate-800">Net: {stats.netScore} Marks</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Complete Test Attempt History Table */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base font-display text-[#173F7A]">
                  Attempt History &amp; Verified Scorecards
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Detailed timeline of your evaluated examination papers.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-y border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Examination Title</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-center">Score</th>
                    <th className="py-3 px-4 text-center">Percentage</th>
                    <th className="py-3 px-4 text-center">Accuracy</th>
                    <th className="py-3 px-4 text-center">Breakdown (C / I / S)</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {attemptsHistory.map((att) => (
                    <tr key={att.attemptId} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900 leading-tight">{att.testTitle}</p>
                        <span className="text-[10px] text-slate-400 font-semibold uppercase">
                          {att.examType} CBT
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {new Date(att.submittedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-[#173F7A]">
                        {att.score} / {att.maxMarks}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold">
                        {att.percentage}%
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {att.accuracy}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono text-[11px] text-slate-600">
                        <span className="text-emerald-600 font-bold">{att.correctCount}</span> /{" "}
                        <span className="text-rose-600 font-bold">{att.incorrectCount}</span> /{" "}
                        <span className="text-slate-400">{att.unansweredCount}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          href={`/student/results/${att.attemptId}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#173F7A]/10 hover:bg-[#173F7A] text-[#173F7A] hover:text-white font-bold text-xs transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Scorecard</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
