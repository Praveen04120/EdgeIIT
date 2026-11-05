"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileQuestion,
  Clock,
  Award,
  Play,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  Filter,
  RefreshCw,
  X,
  ShieldCheck,
  Check,
  Eye,
  History,
  RotateCcw,
  Calendar,
} from "lucide-react";

export interface ExamAttemptSummary {
  id: string;
  attemptNumber: number;
  status: string;
  startedAt: string;
  submittedAt?: string;
  deadlineAt: string;
  totalScore: number;
  maxMarks: number;
  percentage: number;
  timeTakenSeconds?: number | null;
}

export interface TestItem {
  id: string;
  title: string;
  description?: string;
  instructions?: string;
  examType: "JEE" | "NEET";
  durationMinutes: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  questionCount: number;
  attemptStatus: "not_started" | "in_progress" | "completed";
  attemptCount?: number;
  attempts?: ExamAttemptSummary[];
  attempt?: ExamAttemptSummary | null;
}

export default function StudentTestsView() {
  const router = useRouter();
  const [tests, setTests] = useState<TestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [examFilter, setExamFilter] = useState("all");

  // Modals
  const [selectedTestForInstructions, setSelectedTestForInstructions] = useState<TestItem | null>(null);
  const [selectedTestForHistory, setSelectedTestForHistory] = useState<TestItem | null>(null);
  const [isReattemptFlow, setIsReattemptFlow] = useState(false);
  const [instructionsAccepted, setInstructionsAccepted] = useState(false);
  const [isStarting, setIsStarting] = useState(false);

  const fetchTests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/tests");
      const data = await res.json();
      if (data.success) {
        setTests(data.tests || []);
      } else {
        setError(data.error || "Failed to load examination tests");
      }
    } catch {
      setError("Network connection error while fetching tests");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTests();
  }, [fetchTests]);

  const handleStartExam = async (test: TestItem) => {
    setIsStarting(true);
    try {
      const res = await fetch("/api/student/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: test.id, isReattempt: isReattemptFlow }),
      });
      const data = await res.json();
      if (data.success) {
        router.push(`/student/exam/${test.id}`);
      } else {
        alert(data.error || "Could not initialize exam session.");
        setIsStarting(false);
      }
    } catch {
      alert("Failed to start examination. Please check your network connection.");
      setIsStarting(false);
    }
  };

  const filteredTests = tests.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "available" && t.attemptStatus === "not_started") ||
      (statusFilter === "in_progress" && t.attemptStatus === "in_progress") ||
      (statusFilter === "completed" && t.attemptStatus === "completed");
    const matchesExam = examFilter === "all" || t.examType === examFilter;
    return matchesSearch && matchesStatus && matchesExam;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-700 text-xs font-semibold mb-2">
            <FileQuestion className="w-3.5 h-3.5" />
            <span>NTA-Pattern CBT Exam Series</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#173F7A]">
            Computer-Based Examinations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Full-syllabus and chapter tests with real-time timers, question palette navigation, and negative marking.
          </p>
        </div>

        <button
          onClick={fetchTests}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assigned tests..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold focus:outline-none"
          >
            <option value="all">All Test Statuses</option>
            <option value="available">Available to Start</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed & Graded</option>
          </select>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-700 font-semibold focus:outline-none"
          >
            <option value="all">All Exams</option>
            <option value="JEE">JEE</option>
            <option value="NEET">NEET</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#173F7A]" />
          <span>Retrieving authenticated examination assignments...</span>
        </div>
      ) : filteredTests.length === 0 ? (
        <div className="p-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white space-y-2">
          <FileQuestion className="w-10 h-10 mx-auto text-slate-300" />
          <h3 className="text-sm font-bold text-slate-700">No Tests Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {tests.length === 0
              ? "Your enrolled cohort does not have any assigned tests yet. Your coordinator will publish upcoming mock tests here."
              : "No tests matched your search filter."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTests.map((test) => (
            <div
              key={test.id}
              className="p-6 rounded-3xl bg-white border border-slate-200 hover:border-slate-300 transition-all shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                    {test.examType}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      test.attemptStatus === "completed"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : test.attemptStatus === "in_progress"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {test.attemptStatus === "completed"
                      ? "Completed"
                      : test.attemptStatus === "in_progress"
                      ? "In Progress"
                      : "Available"}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#173F7A] line-clamp-2">
                  {test.title}
                </h3>

                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {test.description || "NTA pattern simulation with timed sections and negative marking."}
                </p>

                <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                      Duration
                    </span>
                    <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {test.durationMinutes} Mins
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                      Max Marks
                    </span>
                    <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <Award className="w-3.5 h-3.5 text-slate-400" />
                      {test.totalMarks} Marks
                    </span>
                  </div>

                  <div className="col-span-2 pt-1 text-[11px] text-slate-500 flex items-center justify-between">
                    <span>{test.questionCount} Questions</span>
                    <span className="font-medium">
                      +{test.positiveMarks} / -{test.negativeMarks} Marking
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                {test.attemptStatus === "in_progress" ? (
                  <Link
                    href={`/student/exam/${test.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Resume Active Exam</span>
                  </Link>
                ) : test.attemptCount && test.attemptCount > 0 ? (
                  <div className="space-y-2.5">
                    {/* Latest attempt summary pill */}
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-50/80 border border-emerald-200/60 text-xs">
                      <span className="text-[11px] font-semibold text-emerald-900">
                        Latest: <strong>{test.attempt?.totalScore}/{test.totalMarks}</strong> ({test.attempt?.percentage}%)
                      </span>
                      <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
                        {test.attemptCount} Attempt{test.attemptCount > 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setIsReattemptFlow(true);
                          setSelectedTestForInstructions(test);
                          setInstructionsAccepted(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors"
                        title="Start a fresh attempt"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-attempt</span>
                      </button>

                      <button
                        onClick={() => setSelectedTestForHistory(test)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 transition-colors"
                        title="View all past attempts & scorecards"
                      >
                        <History className="w-3.5 h-3.5 text-slate-500" />
                        <span>Test History</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setIsReattemptFlow(false);
                      setSelectedTestForInstructions(test);
                      setInstructionsAccepted(false);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Instructions & Start Test</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pre-Exam Instructions Modal */}
      {selectedTestForInstructions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-2xl bg-[#FFFDF9] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9]">
                  {selectedTestForInstructions.examType} Examination
                </span>
                <h2 className="text-lg font-bold font-display text-white !text-white">
                  {selectedTestForInstructions.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedTestForInstructions(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Instructions */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 leading-relaxed">
              {isReattemptFlow && (
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 flex items-start gap-3">
                  <RotateCcw className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Beginning Re-attempt #{(selectedTestForInstructions.attemptCount || 0) + 1}</p>
                    <p className="mt-0.5 text-blue-800">
                      You are starting a fresh attempt with a full examination timer and reset response palette. All your past {selectedTestForInstructions.attemptCount} attempt scorecard(s) remain safely saved in your Test History.
                    </p>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Important Candidate Instructions:</p>
                  <p className="mt-0.5 text-amber-900">
                    Please read the following guidelines carefully before starting. The exam runs with authentic NTA computer-based rules.
                  </p>
                </div>
              </div>

              {/* Timing & Scoring */}
              <div className="space-y-2">
                <h4 className="font-bold text-[#173F7A] text-sm uppercase tracking-wider">
                  1. Examination Structure & Marking Scheme
                </h4>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Total duration of this test is <strong>{selectedTestForInstructions.durationMinutes} minutes</strong>.</li>
                  <li>Total question count is <strong>{selectedTestForInstructions.questionCount} questions</strong> with maximum <strong>{selectedTestForInstructions.totalMarks} marks</strong>.</li>
                  <li><strong>Correct Answer:</strong> +{selectedTestForInstructions.positiveMarks} marks.</li>
                  <li><strong>Incorrect Answer:</strong> -{selectedTestForInstructions.negativeMarks} mark (Negative Marking).</li>
                  <li><strong>Unanswered:</strong> 0 marks.</li>
                </ul>
              </div>

              {/* Question Palette Symbol Legend */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-bold text-[#173F7A] text-sm uppercase tracking-wider">
                  2. Navigating Questions (Question Palette Legend)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-100">
                    <span className="w-6 h-6 rounded-lg bg-slate-300 text-slate-700 font-bold flex items-center justify-center text-[10px]">
                      1
                    </span>
                    <span>Not Visited</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-red-50">
                    <span className="w-6 h-6 rounded-lg bg-red-500 text-white font-bold flex items-center justify-center text-[10px]">
                      2
                    </span>
                    <span>Not Answered</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-50">
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px]">
                      3
                    </span>
                    <span>Answered</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50">
                    <span className="w-6 h-6 rounded-lg bg-purple-600 text-white font-bold flex items-center justify-center text-[10px]">
                      4
                    </span>
                    <span>Marked Review</span>
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-purple-50 col-span-2 sm:col-span-1">
                    <span className="w-6 h-6 rounded-lg bg-purple-600 text-white font-bold flex items-center justify-center text-[10px] relative">
                      5
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute top-0.5 right-0.5" />
                    </span>
                    <span>Answered & Review</span>
                  </div>
                </div>
              </div>

              {/* Autosave and Timer Note */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h4 className="font-bold text-[#173F7A] text-sm uppercase tracking-wider">
                  3. Autosave & Timer Countdown
                </h4>
                <p className="text-slate-600">
                  Every time you select an answer and click <strong>&ldquo;Save &amp; Next&rdquo;</strong>, your response is saved immediately. If you experience network fluctuation or refresh your browser, your saved responses will be automatically restored. When the timer reaches 00:00:00, your exam will be automatically submitted.
                </p>
              </div>

              {/* Declaration Checkbox */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 pt-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={instructionsAccepted}
                    onChange={(e) => setInstructionsAccepted(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded text-[#173F7A] focus:ring-[#173F7A]"
                  />
                  <span className="text-xs font-semibold text-slate-800">
                    I have read and understood all the examination instructions above. I declare that I will attempt this test under fair examination conditions.
                  </span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedTestForInstructions(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!instructionsAccepted || isStarting}
                onClick={() => handleStartExam(selectedTestForInstructions)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isStarting ? "Initializing..." : "Proceed to Examination"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEST ATTEMPT HISTORY MODAL */}
      {selectedTestForHistory && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-3xl bg-[#FFFDF9] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-5 text-white flex items-center justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#E5CBA9] text-[10px] font-bold uppercase tracking-wider mb-1">
                  <History className="w-3 h-3" />
                  <span>Attempt Records &bull; {selectedTestForHistory.attempts?.length || 0} Total</span>
                </div>
                <h2 className="text-lg font-bold font-display text-white !text-white">
                  {selectedTestForHistory.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedTestForHistory(null)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Attempts List */}
            <div className="p-6 overflow-y-auto space-y-4">
              {!selectedTestForHistory.attempts || selectedTestForHistory.attempts.length === 0 ? (
                <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 bg-white space-y-2">
                  <History className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-bold text-slate-600">No attempts recorded yet</p>
                  <p className="text-[11px] text-slate-400">
                    Once you start and complete this examination, your scores and detailed solutions will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100/70 rounded-xl">
                    <span className="col-span-2">Attempt</span>
                    <span className="col-span-3">Date &amp; Time</span>
                    <span className="col-span-2">Score</span>
                    <span className="col-span-2">Time Taken</span>
                    <span className="col-span-3 text-right">Review</span>
                  </div>

                  {selectedTestForHistory.attempts.map((att) => {
                    const dateFormatted = new Date(att.startedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    let timeDisplay = "—";
                    if (att.timeTakenSeconds) {
                      const mins = Math.floor(att.timeTakenSeconds / 60);
                      const secs = att.timeTakenSeconds % 60;
                      if (mins >= 60) {
                        const hrs = Math.floor(mins / 60);
                        const remMins = mins % 60;
                        timeDisplay = `${hrs}h ${remMins}m`;
                      } else {
                        timeDisplay = `${mins}m ${secs}s`;
                      }
                    }

                    return (
                      <div
                        key={att.id}
                        className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 transition-all shadow-xs flex flex-col sm:grid sm:grid-cols-12 sm:items-center gap-2 sm:gap-3 text-xs"
                      >
                        <div className="col-span-2 flex items-center justify-between sm:justify-start gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-extrabold text-[11px] border border-blue-200">
                            Attempt #{att.attemptNumber}
                          </span>
                        </div>

                        <div className="col-span-3 text-slate-600 flex items-center gap-1.5 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{dateFormatted}</span>
                        </div>

                        <div className="col-span-2">
                          <span className="font-extrabold text-slate-900 block">
                            {att.totalScore} / {att.maxMarks}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold">
                            {att.percentage}% Score
                          </span>
                        </div>

                        <div className="col-span-2 text-slate-600 flex items-center gap-1 text-[11px]">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{timeDisplay}</span>
                        </div>

                        <div className="col-span-3 flex items-center justify-end">
                          <Link
                            href={`/student/results/${att.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 transition-colors shadow-xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Scorecard &amp; Review &rarr;</span>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const testToReattempt = selectedTestForHistory;
                  setSelectedTestForHistory(null);
                  setIsReattemptFlow(true);
                  setSelectedTestForInstructions(testToReattempt);
                  setInstructionsAccepted(false);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-sm transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start New Re-attempt &rarr;</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTestForHistory(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
