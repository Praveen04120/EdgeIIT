"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { PredictionResult } from "@/lib/predictionEngine";
import {
  Award,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  BarChart3,
  ArrowLeft,
  Printer,
  ChevronRight,
  ZoomIn,
  X,
  Sparkles,
  BookOpen,
  Filter,
  Check,
  Target,
  TrendingUp,
  Info,
} from "lucide-react";

interface ReviewItem {
  questionNumber: number;
  subject: string;
  chapter: string;
  questionType: "MCQ_SINGLE" | "NUMERICAL";
  questionText: string;
  questionImageUrl: string | null;
  options: {
    letter: string;
    text: string;
    imageUrl: string | null;
    isCorrect?: boolean;
  }[];
  studentAnswer: string;
  correctAnswer: string;
  status: "correct" | "incorrect" | "unanswered";
  marksAwarded: number;
  positiveMarks: number;
  negativeMarks: number;
  solutionText: string | null;
  solutionImageUrl: string | null;
}

interface ScorecardData {
  attemptId: string;
  testId: string;
  testTitle: string;
  examType: "JEE" | "NEET";
  startedAt: string;
  submittedAt: string;
  timeSpentSeconds: number;
  totalScore: number;
  maxMarks: number;
  percentage: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  isTerminated?: boolean;
  terminationReason?: string | null;
  prediction?: PredictionResult;
  subjectBreakdown: Record<
    string,
    {
      totalQuestions: number;
      attempted: number;
      correct: number;
      incorrect: number;
      unanswered: number;
      marks: number;
    }
  >;
}

interface ExamResultViewProps {
  scorecard: ScorecardData;
  review: ReviewItem[];
}

export default function ExamResultView({ scorecard, review }: ExamResultViewProps) {
  const [filterStatus, setFilterStatus] = useState<"all" | "correct" | "incorrect" | "unanswered">("all");
  const [filterSubject, setFilterSubject] = useState<string>("all");
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Available subjects
  const subjects = React.useMemo(() => {
    const set = new Set<string>();
    review.forEach((r) => {
      if (r.subject) set.add(r.subject);
    });
    return Array.from(set);
  }, [review]);

  // Filtered review questions
  const filteredReview = review.filter((item) => {
    const matchesStatus = filterStatus === "all" || item.status === filterStatus;
    const matchesSubject = filterSubject === "all" || item.subject === filterSubject;
    return matchesStatus && matchesSubject;
  });

  // Calculate Accuracy
  const attemptedCount = scorecard.correctCount + scorecard.incorrectCount;
  const accuracyPercentage =
    attemptedCount > 0 ? Math.round((scorecard.correctCount / attemptedCount) * 100) : 0;

  // Format time spent
  const formatTimeSpent = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    if (m >= 60) {
      const h = Math.floor(m / 60);
      const remM = m % 60;
      return `${h}h ${remM}m ${s}s`;
    }
    return `${m}m ${s}s`;
  };

  return (
    <div className="space-y-8 animate-fadeIn print:space-y-4">
      {/* 1. Header & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5 print:hidden">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/student/tests"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#173F7A] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Tests</span>
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            Examination Scorecard
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {scorecard.testTitle} • {scorecard.examType} Evaluation Report
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Scorecard</span>
          </button>
          <Link
            href="/student"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors"
          >
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>

      {/* Termination Notice if exam was ended due to 3 violations */}
      {scorecard.isTerminated && (
        <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 text-xs flex items-start gap-3">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-bold text-sm text-rose-800">
              Examination Terminated Due to Integrity Violations
            </h4>
            <p className="mt-1 leading-relaxed text-rose-900">
              {scorecard.terminationReason ||
                "This examination was automatically terminated because the permitted window/tab switch violation limit (3 strikes) was exceeded. Recorded responses up to termination have been evaluated."}
            </p>
          </div>
        </div>
      )}

      {/* 2. Primary KPI Score Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Score */}
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#173F7A] to-[#315C96] text-white shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5CBA9]">
              Total Score
            </span>
            <Award className="w-4 h-4 text-[#E5CBA9]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold font-display text-white !text-white">
              {scorecard.totalScore}
            </span>
            <span className="text-sm font-semibold text-white/70">/ {scorecard.maxMarks}</span>
          </div>
          <div className="mt-2 text-xs font-semibold text-[#E5CBA9]">
            {scorecard.percentage}% Aggregate
          </div>
        </div>

        {/* Accuracy */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Accuracy
            </span>
            <BarChart3 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-extrabold font-display text-emerald-600">
              {accuracyPercentage}%
            </span>
          </div>
          <div className="mt-2 text-xs font-semibold text-slate-500">
            {scorecard.correctCount} of {attemptedCount} attempted
          </div>
        </div>

        {/* Time Spent */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Time Spent
            </span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold font-display text-slate-800">
              {formatTimeSpent(scorecard.timeSpentSeconds)}
            </span>
          </div>
          <div className="mt-2 text-xs font-semibold text-slate-500">
            Official attempt duration
          </div>
        </div>

        {/* Questions Breakdown Pill */}
        <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Question Status
          </span>
          <div className="grid grid-cols-3 gap-1 text-center mt-2">
            <div className="bg-emerald-50 rounded-xl p-1.5 border border-emerald-100">
              <span className="text-emerald-700 font-extrabold text-base block">
                {scorecard.correctCount}
              </span>
              <span className="text-[9px] font-bold uppercase text-emerald-800">Correct</span>
            </div>
            <div className="bg-rose-50 rounded-xl p-1.5 border border-rose-100">
              <span className="text-rose-700 font-extrabold text-base block">
                {scorecard.incorrectCount}
              </span>
              <span className="text-[9px] font-bold uppercase text-rose-800">Incorrect</span>
            </div>
            <div className="bg-slate-100 rounded-xl p-1.5 border border-slate-200">
              <span className="text-slate-700 font-extrabold text-base block">
                {scorecard.unansweredCount}
              </span>
              <span className="text-[9px] font-bold uppercase text-slate-600">Skipped</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Subject-Wise Performance Breakdown Table */}
      {scorecard.subjectBreakdown && Object.keys(scorecard.subjectBreakdown).length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#173F7A]" />
            <h3 className="font-bold text-base font-display text-[#173F7A]">
              Subject-Wise Performance Breakdown
            </h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4 text-center">Total Questions</th>
                  <th className="py-3 px-4 text-center">Attempted</th>
                  <th className="py-3 px-4 text-center text-emerald-600">Correct</th>
                  <th className="py-3 px-4 text-center text-rose-600">Incorrect</th>
                  <th className="py-3 px-4 text-center text-slate-500">Unanswered</th>
                  <th className="py-3 px-4 text-right">Marks Obtained</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {Object.entries(scorecard.subjectBreakdown).map(([sub, stats]) => (
                  <tr key={sub} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-[#173F7A]">{sub}</td>
                    <td className="py-3 px-4 text-center">{stats.totalQuestions}</td>
                    <td className="py-3 px-4 text-center">{stats.attempted}</td>
                    <td className="py-3 px-4 text-center font-bold text-emerald-600">
                      {stats.correct}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-rose-600">
                      {stats.incorrect}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-500">{stats.unanswered}</td>
                    <td className="py-3 px-4 text-right font-extrabold text-[#173F7A]">
                      {stats.marks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Expected Percentile & Rank Projections */}
      {scorecard.prediction && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#173F7A]/10 text-[#173F7A] flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base font-display text-[#173F7A]">
                  Expected Percentile & Rank Projections
                </h3>
                <p className="text-xs text-slate-500">
                  Calibrated statistical projections based on historical multi-year shift difficulty distributions.
                </p>
              </div>
            </div>
            {scorecard.prediction.isApplicable && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-auto">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Calibrated Model {scorecard.prediction.modelVersion}
              </span>
            )}
          </div>

          {scorecard.prediction.isApplicable ? (
            <div className="space-y-6">
              {/* Primary Cards: Overall Percentile & Overall Rank Range */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Overall Estimated Percentile */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#173F7A] to-[#122B52] text-white p-5 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                      Estimated Percentile
                    </span>
                    <TrendingUp className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="my-4">
                    <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white font-display">
                      {scorecard.prediction.overallPercentile.toFixed(2)}
                      <span className="text-xl sm:text-2xl font-bold text-blue-200 ml-1">%ile</span>
                    </div>
                    <p className="text-xs text-blue-200/90 mt-1">
                      Calculated based on your total score of{" "}
                      <strong className="text-white">{scorecard.totalScore}</strong> / {scorecard.maxMarks} against{" "}
                      {scorecard.examType === "NEET" ? "10-year empirical NEET" : "5-year empirical JEE Main shift"} data.
                    </p>
                  </div>
                  <div className="text-[11px] text-blue-200/75 border-t border-white/10 pt-2 flex items-center justify-between">
                    <span>Baseline Difficulty: Moderately accessible (3/5)</span>
                    <span className="font-mono">v{scorecard.prediction.modelVersion}</span>
                  </div>
                </div>

                {/* Overall Estimated Rank Range */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white p-5 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                      {scorecard.examType === "NEET" ? "Estimated All India Rank Range" : "Estimated Overall Rank Range"}
                    </span>
                    <Award className="w-5 h-5 text-amber-200" />
                  </div>
                  <div className="my-4">
                    <div className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-display">
                      {scorecard.prediction.overallRankRange.display}
                    </div>
                    <p className="text-xs text-amber-100/90 mt-1">
                      Projected AIR bracket among{" "}
                      {scorecard.examType === "NEET" ? "~24 lakh annual NEET candidates" : "~15 lakh annual JEE Main candidates"}.
                    </p>
                  </div>
                  <div className="text-[11px] text-amber-100/80 border-t border-white/15 pt-2 flex items-center justify-between">
                    <span>Rank Projection: Non-linear empirical band</span>
                    <span className="font-mono">{scorecard.prediction.datasetVersion}</span>
                  </div>
                </div>
              </div>

              {/* Subject-Wise Estimated Percentiles Grid */}
              {Object.keys(scorecard.prediction.subjectPercentiles || {}).length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Subject-Wise Estimated Percentiles
                    </h4>
                    <span className="text-[11px] text-slate-500">
                      Independent per-subject calibration
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {Object.entries(scorecard.prediction.subjectPercentiles).map(([subj, data]) => (
                      <div
                        key={subj}
                        className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#173F7A]">{subj}</span>
                          <span className="text-xs font-semibold text-slate-600 font-mono">
                            {data.score} / {data.maxMarks}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between">
                          <span className="text-xl font-extrabold text-slate-900 font-display">
                            {data.percentile.toFixed(2)}
                            <span className="text-xs font-semibold text-slate-500 ml-1">%ile</span>
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Estimated Percentile
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prominent Disclaimer Card */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs leading-relaxed flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold text-amber-950 block mb-0.5">Disclaimer & Assessment Note:</strong>
                  {scorecard.prediction.disclaimer}
                </div>
              </div>
            </div>
          ) : (
            /* Friendly informative message when not applicable */
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <Info className="w-6 h-6 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-800">
                Pattern-Specific Calibrated Feature
              </h4>
              <p className="text-xs text-slate-600 max-w-xl mx-auto">
                {scorecard.prediction.statusMessage ||
                  "Percentile & rank predictions are calibrated specifically for full-syllabus JEE Main (300 marks) and NEET (720 marks) test patterns. This test follows a custom pattern."}
              </p>
            </div>
          )}
        </div>
      )}

      {/* 4. Detailed Question Review & Solutions */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-bold text-lg font-display text-slate-800">
              Detailed Question-by-Question Solutions
            </h3>
            <p className="text-xs text-slate-500">
              Review your submitted answers alongside verified correct answers and detailed explanations.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {/* Status Filter */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setFilterStatus("all")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filterStatus === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                All ({review.length})
              </button>
              <button
                onClick={() => setFilterStatus("correct")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filterStatus === "correct"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-emerald-700"
                }`}
              >
                Correct ({scorecard.correctCount})
              </button>
              <button
                onClick={() => setFilterStatus("incorrect")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filterStatus === "incorrect"
                    ? "bg-rose-600 text-white shadow-xs"
                    : "text-rose-700"
                }`}
              >
                Incorrect ({scorecard.incorrectCount})
              </button>
              <button
                onClick={() => setFilterStatus("unanswered")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filterStatus === "unanswered"
                    ? "bg-slate-700 text-white shadow-xs"
                    : "text-slate-600"
                }`}
              >
                Skipped ({scorecard.unansweredCount})
              </button>
            </div>

            {/* Subject Filter Dropdown if multi-subject */}
            {subjects.length > 1 && (
              <select
                value={filterSubject}
                onChange={(e) => setFilterSubject(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Questions List */}
        <div className="space-y-6">
          {filteredReview.map((item) => {
            const isCorrect = item.status === "correct";
            const isIncorrect = item.status === "incorrect";

            return (
              <div
                key={item.questionNumber}
                className={`bg-white rounded-3xl border p-5 sm:p-6 shadow-xs space-y-4 transition-all ${
                  isCorrect
                    ? "border-emerald-200"
                    : isIncorrect
                    ? "border-rose-200"
                    : "border-slate-200"
                }`}
              >
                {/* Question Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md bg-[#173F7A]/10 text-[#173F7A] font-bold text-xs uppercase tracking-wider">
                      Q.{item.questionNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {item.subject} {item.chapter ? `• ${item.chapter}` : ""}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {item.questionType === "MCQ_SINGLE" ? "MCQ" : "Numerical"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Correct (+{item.marksAwarded})</span>
                      </span>
                    ) : isIncorrect ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold border border-rose-200">
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Incorrect ({item.marksAwarded})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold border border-slate-200">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Not Attempted (0)</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Question Text */}
                {item.questionText && (
                  <div className="text-sm sm:text-base font-medium text-slate-900 whitespace-pre-line leading-relaxed">
                    {item.questionText}
                  </div>
                )}

                {/* Question Diagram */}
                {item.questionImageUrl && (
                  <div className="p-2 bg-slate-50 rounded-2xl border border-slate-200 max-w-xl relative group">
                    <img
                      src={item.questionImageUrl}
                      alt={`Question ${item.questionNumber} Diagram`}
                      className="max-h-72 w-auto object-contain rounded-xl mx-auto cursor-zoom-in"
                      onClick={() => setZoomedImage(item.questionImageUrl)}
                    />
                    <button
                      onClick={() => setZoomedImage(item.questionImageUrl)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors opacity-80 group-hover:opacity-100"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Options display for MCQs */}
                {item.questionType === "MCQ_SINGLE" && item.options && item.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {item.options.map((opt) => {
                      const isStudentChoice = item.studentAnswer.includes(`Option ${opt.letter}`);
                      const isCorrectAnswer = opt.isCorrect;

                      let optClass = "bg-white border-slate-200";
                      let letterBadge = "bg-slate-100 text-slate-700";

                      if (isCorrectAnswer) {
                        optClass = "bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-400";
                        letterBadge = "bg-emerald-600 text-white";
                      } else if (isStudentChoice && !isCorrectAnswer) {
                        optClass = "bg-rose-50/80 border-rose-300 ring-1 ring-rose-400";
                        letterBadge = "bg-rose-600 text-white";
                      }

                      return (
                        <div
                          key={opt.letter}
                          className={`p-3 rounded-2xl border flex items-start gap-3 transition-colors ${optClass}`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${letterBadge}`}
                          >
                            {opt.letter}
                          </span>
                          <div className="flex-1 text-xs">
                            {opt.text && (
                              <p className="font-medium text-slate-800 leading-snug">{opt.text}</p>
                            )}
                            {opt.imageUrl && (
                              <img
                                src={opt.imageUrl}
                                alt={`Option ${opt.letter}`}
                                className="mt-2 max-h-32 w-auto object-contain rounded-lg border border-slate-200 cursor-zoom-in"
                                onClick={() => setZoomedImage(opt.imageUrl)}
                              />
                            )}
                            <div className="mt-1 flex items-center gap-2">
                              {isCorrectAnswer && (
                                <span className="text-[10px] font-bold text-emerald-700 flex items-center gap-1">
                                  <Check className="w-3 h-3" /> Correct Answer
                                </span>
                              )}
                              {isStudentChoice && (
                                <span className="text-[10px] font-bold text-slate-600">
                                  (Your Choice)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Answer Summary Card */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">
                      Your Submitted Answer:
                    </span>
                    <span
                      className={`font-bold ${
                        isCorrect
                          ? "text-emerald-700"
                          : isIncorrect
                          ? "text-rose-700"
                          : "text-slate-500"
                      }`}
                    >
                      {item.studentAnswer}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">
                      Correct Answer:
                    </span>
                    <span className="font-bold text-emerald-800">{item.correctAnswer}</span>
                  </div>
                </div>

                {/* Detailed Solution Box */}
                <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-900">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Detailed Solution &amp; Explanation</span>
                  </div>

                  {item.solutionText ? (
                    <div className="text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed font-sans">
                      {item.solutionText}
                    </div>
                  ) : item.solutionImageUrl ? null : (
                    <p className="text-xs text-slate-500 italic">
                      Solution explanation not available for this question.
                    </p>
                  )}

                  {item.solutionImageUrl && (
                    <div className="pt-2">
                      <img
                        src={item.solutionImageUrl}
                        alt="Detailed Solution Diagram"
                        className="max-h-80 w-auto object-contain rounded-xl border border-amber-200 bg-white p-2 cursor-zoom-in"
                        onClick={() => setZoomedImage(item.solutionImageUrl)}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out animate-fadeIn print:hidden"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-white p-2 rounded-2xl overflow-hidden shadow-2xl">
            <button
              onClick={() => setZoomedImage(null)}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-black/70 text-white hover:bg-black transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={zoomedImage}
              alt="Enlarged Solution Diagram"
              className="max-h-[85vh] w-auto object-contain mx-auto rounded-lg"
            />
          </div>
        </div>
      )}
    </div>
  );
}
