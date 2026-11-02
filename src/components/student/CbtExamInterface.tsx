"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Clock,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Send,
  RotateCcw,
  ShieldAlert,
  Loader2,
  Check,
  X,
  ZoomIn,
  Menu,
  Shield,
  AlertOctagon,
  FileText,
} from "lucide-react";

export type QuestionStatus =
  | "not_visited"
  | "not_answered"
  | "answered"
  | "marked_for_review"
  | "answered_and_marked_for_review";

export interface ExamQuestion {
  testQuestionId: string;
  questionId: string;
  order: number;
  section: string;
  subject: string;
  chapter: string;
  questionType: "MCQ_SINGLE" | "MCQ_MULTIPLE" | "NUMERICAL";
  questionText: string;
  questionImageUrl: string | null;
  positiveMarks: number;
  negativeMarks: number;
  options: {
    id: string;
    letter: string;
    text: string;
    imageUrl: string | null;
  }[];
}

export interface StudentResponse {
  selectedOptionId?: string | null;
  selectedOptionLetter?: string | null;
  selectedOptionIds?: string[]; // for multi-correct
  numericalValue?: string | null;
  responseStatus: QuestionStatus;
}

interface CbtExamInterfaceProps {
  test: {
    id: string;
    title: string;
    examType: "JEE" | "NEET";
    durationMinutes: number;
    totalMarks: number;
    positiveMarks: number;
    negativeMarks: number;
    totalQuestions: number;
    instructions?: string;
  };
  attempt: {
    id: string;
    startedAt: string;
    deadlineAt: string;
    remainingSeconds: number;
    violationCount?: number;
  };
  questions: ExamQuestion[];
  initialResponses: Record<string, StudentResponse>;
  student: {
    fullName: string;
    studentId: string;
    course?: string;
    batch?: string;
  };
}

export default function CbtExamInterface({
  test,
  attempt,
  questions,
  initialResponses,
  student,
}: CbtExamInterfaceProps) {
  const router = useRouter();

  // 1. Navigation & State
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, StudentResponse>>(initialResponses);
  const [activeSubject, setActiveSubject] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [autosaveStatus, setAutosaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);

  // Pre-exam instructions modal
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Exam Integrity & Violations (3 Strikes Rule)
  const [violationCount, setViolationCount] = useState<number>(attempt.violationCount || 0);
  const [violationWarning, setViolationWarning] = useState<string | null>(null);
  const [isTerminated, setIsTerminated] = useState<boolean>(
    (attempt.violationCount || 0) >= 3
  );
  const violationLockRef = useRef(false);

  // Group questions by section/subject
  const subjects = React.useMemo(() => {
    const list: string[] = [];
    questions.forEach((q) => {
      const sub = q.section || q.subject || "General";
      if (!list.includes(sub)) list.push(sub);
    });
    return list;
  }, [questions]);

  // Set initial active subject
  useEffect(() => {
    if (subjects.length > 0 && !activeSubject) {
      setActiveSubject(subjects[0]);
    }
  }, [subjects, activeSubject]);

  // Current question
  const currentQuestion = questions[currentIndex] || questions[0];

  // Current question response draft state
  const currentResponse = currentQuestion
    ? responses[currentQuestion.questionId] || { responseStatus: "not_visited" }
    : { responseStatus: "not_visited" as QuestionStatus };

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(
    currentResponse.selectedOptionId || null
  );
  const [selectedMultiIds, setSelectedMultiIds] = useState<string[]>(
    currentResponse.selectedOptionIds || []
  );
  const [numericalInput, setNumericalInput] = useState<string>(
    currentResponse.numericalValue ? String(currentResponse.numericalValue) : ""
  );

  // Sync state whenever currentIndex changes
  useEffect(() => {
    if (!currentQuestion) return;
    const resp = responses[currentQuestion.questionId] || { responseStatus: "not_visited" };
    setSelectedOptionId(resp.selectedOptionId || null);

    // Multi-select option letters parse
    if (resp.selectedOptionLetter && (!resp.selectedOptionIds || resp.selectedOptionIds.length === 0)) {
      const letters = resp.selectedOptionLetter.split(/[\s,]+/).map((l) => l.trim().toUpperCase());
      const matchedIds = currentQuestion.options
        .filter((opt) => letters.includes(opt.letter.toUpperCase()))
        .map((opt) => opt.id);
      setSelectedMultiIds(matchedIds);
    } else {
      setSelectedMultiIds(resp.selectedOptionIds || []);
    }

    setNumericalInput(resp.numericalValue ? String(resp.numericalValue) : "");

    // If status was not_visited, mark as not_answered upon opening
    if (!resp.responseStatus || resp.responseStatus === "not_visited") {
      setResponses((prev) => ({
        ...prev,
        [currentQuestion.questionId]: {
          ...resp,
          responseStatus: "not_answered",
        },
      }));
      // Persist not_answered status to server
      saveResponseToServer(currentQuestion.questionId, {
        ...resp,
        responseStatus: "not_answered",
      });
    }

    // Sync active subject tab to match current question's section
    const sub = currentQuestion.section || currentQuestion.subject;
    if (sub && sub !== activeSubject) {
      setActiveSubject(sub);
    }
  }, [currentIndex, currentQuestion]);

  // 2. Timer Countdown synchronized with server deadline
  const [remainingTime, setRemainingTime] = useState<number>(() => {
    const deadlineMs = new Date(attempt.deadlineAt).getTime();
    return Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
  });

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleFinalSubmit = useCallback(async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/student/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: attempt.id }),
      });

      const data = await res.json();
      if (data.success) {
        router.push(`/student/results/${attempt.id}`);
      } else {
        setSubmitError(data.error || "Failed to submit examination. Retrying...");
        setIsSubmitting(false);
      }
    } catch {
      setSubmitError(
        "Network failure during submission. Please check connection and click submit again."
      );
      setIsSubmitting(false);
    }
  }, [isSubmitting, attempt.id, router]);

  useEffect(() => {
    if (isTerminated) return;

    const tick = () => {
      const deadlineMs = new Date(attempt.deadlineAt).getTime();
      const diff = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingTime(diff);

      if (diff <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        // Time expired! Auto-submit
        handleFinalSubmit();
      }
    };

    tick();
    timerRef.current = setInterval(tick, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [attempt.deadlineAt, handleFinalSubmit, isTerminated]);

  // Format remaining seconds into HH:MM:SS
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
      .toString()
      .padStart(2, "0")}`;
  };

  // 3. Tab Switching & Browser Back Navigation Violation Handler
  const recordViolation = useCallback(
    async (violationType: "tab_switch" | "window_blur" | "back_navigation") => {
      if (isTerminated || violationLockRef.current) return;
      violationLockRef.current = true;

      try {
        const res = await fetch("/api/student/exam/violation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            attemptId: attempt.id,
            violationType,
          }),
        });

        const data = await res.json();
        if (data.success) {
          setViolationCount(data.violationCount);
          if (data.isTerminated) {
            setIsTerminated(true);
            if (timerRef.current) clearInterval(timerRef.current);
          } else {
            setViolationWarning(
              data.message ||
                `Warning: Window switch detected (${data.violationCount}/3). You have ${data.remainingWarnings} warning(s) remaining.`
            );
          }
        }
      } catch (err) {
        console.error("Violation recording error:", err);
      } finally {
        setTimeout(() => {
          violationLockRef.current = false;
        }, 1500);
      }
    },
    [attempt.id, isTerminated]
  );

  useEffect(() => {
    if (isTerminated) return;

    // A. Detect Tab Switch / Window Blur
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        recordViolation("tab_switch");
      }
    };

    // B. Detect Back Navigation
    const handlePopState = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
      recordViolation("back_navigation");
    };

    window.history.pushState(null, "", window.location.href);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [recordViolation, isTerminated]);

  // 4. Autosave Helper
  const saveResponseToServer = async (
    qId: string,
    resp: {
      selectedOptionId?: string | null;
      selectedOptionLetter?: string | null;
      numericalValue?: string | null;
      responseStatus: QuestionStatus;
    }
  ) => {
    if (isTerminated) return;
    setAutosaveStatus("saving");
    try {
      const res = await fetch("/api/student/exam/save-response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId: attempt.id,
          questionId: qId,
          selectedOptionId: resp.selectedOptionId || null,
          selectedOptionLetter: resp.selectedOptionLetter || null,
          numericalValue: resp.numericalValue || null,
          responseStatus: resp.responseStatus,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAutosaveStatus("saved");
      } else {
        setAutosaveStatus("error");
      }
    } catch {
      setAutosaveStatus("error");
    }
  };

  // 5. Action Handlers

  // Save & Next
  const handleSaveAndNext = () => {
    if (!currentQuestion || isTerminated) return;

    let hasAnswer = false;
    let selectedLetter: string | null = null;
    let optIdToSave: string | null = null;

    if (currentQuestion.questionType === "MCQ_SINGLE") {
      if (selectedOptionId) {
        hasAnswer = true;
        optIdToSave = selectedOptionId;
        const opt = currentQuestion.options.find((o) => o.id === selectedOptionId);
        selectedLetter = opt?.letter || null;
      }
    } else if (currentQuestion.questionType === "MCQ_MULTIPLE") {
      if (selectedMultiIds.length > 0) {
        hasAnswer = true;
        const matchedLetters = currentQuestion.options
          .filter((o) => selectedMultiIds.includes(o.id))
          .map((o) => o.letter)
          .sort();
        selectedLetter = matchedLetters.join(", ");
        optIdToSave = selectedMultiIds[0] || null;
      }
    } else {
      if (numericalInput.trim() !== "") {
        hasAnswer = true;
      }
    }

    const newStatus: QuestionStatus = hasAnswer ? "answered" : "not_answered";
    const updatedResp: StudentResponse = {
      selectedOptionId: optIdToSave,
      selectedOptionLetter: selectedLetter,
      selectedOptionIds: selectedMultiIds,
      numericalValue: currentQuestion.questionType === "NUMERICAL" ? numericalInput.trim() : null,
      responseStatus: newStatus,
    };

    setResponses((prev) => ({
      ...prev,
      [currentQuestion.questionId]: updatedResp,
    }));

    saveResponseToServer(currentQuestion.questionId, updatedResp);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Save & Mark for Review
  const handleSaveAndMarkForReview = () => {
    if (!currentQuestion || isTerminated) return;

    let hasAnswer = false;
    let selectedLetter: string | null = null;
    let optIdToSave: string | null = null;

    if (currentQuestion.questionType === "MCQ_SINGLE") {
      if (selectedOptionId) {
        hasAnswer = true;
        optIdToSave = selectedOptionId;
        const opt = currentQuestion.options.find((o) => o.id === selectedOptionId);
        selectedLetter = opt?.letter || null;
      }
    } else if (currentQuestion.questionType === "MCQ_MULTIPLE") {
      if (selectedMultiIds.length > 0) {
        hasAnswer = true;
        const matchedLetters = currentQuestion.options
          .filter((o) => selectedMultiIds.includes(o.id))
          .map((o) => o.letter)
          .sort();
        selectedLetter = matchedLetters.join(", ");
        optIdToSave = selectedMultiIds[0] || null;
      }
    } else {
      if (numericalInput.trim() !== "") {
        hasAnswer = true;
      }
    }

    const newStatus: QuestionStatus = hasAnswer
      ? "answered_and_marked_for_review"
      : "marked_for_review";

    const updatedResp: StudentResponse = {
      selectedOptionId: optIdToSave,
      selectedOptionLetter: selectedLetter,
      selectedOptionIds: selectedMultiIds,
      numericalValue: currentQuestion.questionType === "NUMERICAL" ? numericalInput.trim() : null,
      responseStatus: newStatus,
    };

    setResponses((prev) => ({
      ...prev,
      [currentQuestion.questionId]: updatedResp,
    }));

    saveResponseToServer(currentQuestion.questionId, updatedResp);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Mark for Review & Next (without answer)
  const handleMarkForReviewAndNext = () => {
    if (!currentQuestion || isTerminated) return;

    const updatedResp: StudentResponse = {
      selectedOptionId: null,
      selectedOptionLetter: null,
      selectedOptionIds: [],
      numericalValue: null,
      responseStatus: "marked_for_review",
    };

    setSelectedOptionId(null);
    setSelectedMultiIds([]);
    setNumericalInput("");

    setResponses((prev) => ({
      ...prev,
      [currentQuestion.questionId]: updatedResp,
    }));

    saveResponseToServer(currentQuestion.questionId, updatedResp);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  // Clear Response
  const handleClearResponse = () => {
    if (!currentQuestion || isTerminated) return;

    setSelectedOptionId(null);
    setSelectedMultiIds([]);
    setNumericalInput("");

    const updatedResp: StudentResponse = {
      selectedOptionId: null,
      selectedOptionLetter: null,
      selectedOptionIds: [],
      numericalValue: null,
      responseStatus: "not_answered",
    };

    setResponses((prev) => ({
      ...prev,
      [currentQuestion.questionId]: updatedResp,
    }));

    saveResponseToServer(currentQuestion.questionId, updatedResp);
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  // Question summary counts
  const summaryCounts = React.useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let notVisited = 0;
    let markedForReview = 0;
    let answeredAndMarked = 0;

    questions.forEach((q) => {
      const resp = responses[q.questionId];
      if (!resp || resp.responseStatus === "not_visited") {
        notVisited++;
      } else if (resp.responseStatus === "answered") {
        answered++;
      } else if (resp.responseStatus === "not_answered") {
        notAnswered++;
      } else if (resp.responseStatus === "marked_for_review") {
        markedForReview++;
      } else if (resp.responseStatus === "answered_and_marked_for_review") {
        answeredAndMarked++;
      }
    });

    return { answered, notAnswered, notVisited, markedForReview, answeredAndMarked };
  }, [questions, responses]);

  // Subject-wise question filter
  const activeSubjectQuestions = questions.filter(
    (q) => (q.section || q.subject || "General") === activeSubject
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans select-none relative">
      {/* 1. Official CBT Header */}
      <header className="bg-[#173F7A] text-white px-4 py-2.5 shadow-md flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1 rounded-lg">
            <Image
              src="/images/logo-horizontal-transparent.png"
              alt="EdgeIIT"
              width={110}
              height={32}
              className="h-6 w-auto object-contain"
              priority
            />
          </div>
          <div className="border-l border-white/20 pl-3">
            <h1 className="font-bold text-sm sm:text-base leading-tight font-display tracking-tight text-white line-clamp-1">
              {test.title}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-[#E5CBA9] font-medium">
              <span>{test.examType === "NEET" ? "NEET Practice CBT" : "JEE Main CBT"}</span>
              <span>•</span>
              <span>{questions.length} Questions</span>
              <span>•</span>
              <span>{test.totalMarks} Marks</span>
            </div>
          </div>
        </div>

        {/* Candidate Info, Timer, & Controls */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Candidate Pill */}
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-white/10 rounded-xl text-xs border border-white/10">
            <div className="w-6 h-6 rounded-full bg-[#E5CBA9] text-[#173F7A] font-bold text-[11px] flex items-center justify-center">
              {student.fullName.charAt(0)}
            </div>
            <div className="text-left leading-tight">
              <p className="font-semibold text-white">{student.fullName}</p>
              <p className="text-[10px] text-slate-300 font-mono">{student.studentId}</p>
            </div>
          </div>

          {/* Remaining Time Box */}
          <div
            className={`flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl font-mono text-sm sm:text-base font-bold tracking-wider shadow-inner border transition-all ${
              remainingTime <= 300
                ? "bg-rose-600 text-white border-rose-400 animate-pulse"
                : remainingTime <= 900
                ? "bg-amber-500 text-slate-950 border-amber-300"
                : "bg-white text-[#173F7A] border-white/20"
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5 leading-none">
              <span className="text-[9px] uppercase tracking-wider font-sans opacity-75 hidden sm:inline">
                Time Left:
              </span>
              <span>{formatTime(remainingTime)}</span>
            </div>
          </div>

          {/* Instructions button */}
          <button
            onClick={() => setShowInstructionsModal(true)}
            title="View Instructions"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <FileText className="w-4 h-4" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors hidden sm:block"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Mobile Palette Drawer Toggle */}
          <button
            onClick={() => setShowMobilePalette(!showMobilePalette)}
            title="Toggle Question Palette"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors lg:hidden"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. Section Navigation Tabs & Autosave Pill */}
      <div className="bg-[#FFFDF9] border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto shrink-0 shadow-xs">
        <div className="flex items-center gap-1 sm:gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 hidden sm:inline">
            Sections:
          </span>
          {subjects.map((sub) => {
            const count = questions.filter(
              (q) => (q.section || q.subject || "General") === sub
            ).length;
            const answeredInSub = questions.filter((q) => {
              if ((q.section || q.subject || "General") !== sub) return false;
              const r = responses[q.questionId];
              return (
                r &&
                (r.responseStatus === "answered" ||
                  r.responseStatus === "answered_and_marked_for_review")
              );
            }).length;

            const isActive = activeSubject === sub;

            return (
              <button
                key={sub}
                onClick={() => {
                  setActiveSubject(sub);
                  const targetIdx = questions.findIndex(
                    (q) => (q.section || q.subject || "General") === sub
                  );
                  if (targetIdx !== -1) setCurrentIndex(targetIdx);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 border ${
                  isActive
                    ? "bg-[#173F7A] text-white border-[#173F7A] shadow-xs"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{sub}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {answeredInSub}/{count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Autosave Status Indicator */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
            {autosaveStatus === "saving" ? (
              <>
                <Loader2 className="w-3 h-3 text-amber-500 animate-spin" />
                <span className="text-amber-700 font-semibold">Autosaving...</span>
              </>
            ) : autosaveStatus === "saved" ? (
              <>
                <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
                <span className="text-emerald-700 font-semibold">Autosaved</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3 h-3 text-rose-500" />
                <span className="text-rose-700 font-semibold">Sync pending</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. Main CBT Examination Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left/Center: Question Presentation & Answering Area */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-white p-4 sm:p-6 lg:border-r border-slate-200">
          {currentQuestion ? (
            <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col justify-between space-y-6">
              {/* Question Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-[#173F7A]/10 text-[#173F7A] font-bold text-xs uppercase tracking-wider">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {currentQuestion.subject}{" "}
                    {currentQuestion.chapter ? `• ${currentQuestion.chapter}` : ""}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {currentQuestion.questionType === "MCQ_SINGLE"
                      ? "Single Correct MCQ"
                      : currentQuestion.questionType === "MCQ_MULTIPLE"
                      ? "Multiple Correct MCQ"
                      : "Numerical Answer"}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    +{currentQuestion.positiveMarks} Correct
                  </span>
                  <span className="text-rose-700 font-bold bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    -{currentQuestion.negativeMarks} Incorrect
                  </span>
                </div>
              </div>

              {/* Question Content */}
              <div className="space-y-4 text-slate-900 leading-relaxed text-sm sm:text-base">
                {/* Question Text */}
                {currentQuestion.questionText && (
                  <div className="whitespace-pre-line font-medium text-slate-800 leading-relaxed">
                    {currentQuestion.questionText}
                  </div>
                )}

                {/* Question Diagram */}
                {currentQuestion.questionImageUrl && (
                  <div className="my-4 p-2 bg-slate-50 rounded-2xl border border-slate-200 max-w-2xl relative group">
                    <img
                      src={currentQuestion.questionImageUrl}
                      alt={`Question ${currentIndex + 1} Diagram`}
                      className="max-h-80 w-auto object-contain rounded-xl mx-auto cursor-zoom-in"
                      onClick={() => setZoomedImage(currentQuestion.questionImageUrl)}
                    />
                    <button
                      onClick={() => setZoomedImage(currentQuestion.questionImageUrl)}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition-colors opacity-80 group-hover:opacity-100"
                      title="Enlarge Diagram"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Options / Input Section */}
                <div className="pt-4 border-t border-slate-100">
                  {currentQuestion.questionType === "MCQ_SINGLE" ? (
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Select one option:
                      </p>
                      {currentQuestion.options.map((opt) => {
                        const isSelected = selectedOptionId === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-[#173F7A]/5 border-[#173F7A] ring-2 ring-[#173F7A]/20"
                                : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${currentQuestion.questionId}`}
                              checked={isSelected}
                              onChange={() => setSelectedOptionId(opt.id)}
                              className="w-4 h-4 mt-1 text-[#173F7A] focus:ring-[#173F7A] border-slate-300"
                            />
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? "bg-[#173F7A] text-white"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {opt.letter}
                                </span>
                                {opt.text && (
                                  <span className="text-sm font-medium text-slate-800">
                                    {opt.text}
                                  </span>
                                )}
                              </div>

                              {opt.imageUrl && (
                                <div className="mt-2 pl-8">
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Option ${opt.letter}`}
                                    className="max-h-40 w-auto object-contain rounded-lg border border-slate-200 cursor-zoom-in"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setZoomedImage(opt.imageUrl);
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : currentQuestion.questionType === "MCQ_MULTIPLE" ? (
                    /* Multiple Correct MCQ */
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Select one or more correct options:
                      </p>
                      {currentQuestion.options.map((opt) => {
                        const isSelected = selectedMultiIds.includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-[#173F7A]/5 border-[#173F7A] ring-2 ring-[#173F7A]/20"
                                : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              name={`question-${currentQuestion.questionId}`}
                              checked={isSelected}
                              onChange={() => {
                                if (isSelected) {
                                  setSelectedMultiIds((prev) => prev.filter((id) => id !== opt.id));
                                } else {
                                  setSelectedMultiIds((prev) => [...prev, opt.id]);
                                }
                              }}
                              className="w-4 h-4 mt-1 rounded text-[#173F7A] focus:ring-[#173F7A] border-slate-300"
                            />
                            <div className="flex-1 space-y-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? "bg-[#173F7A] text-white"
                                      : "bg-slate-100 text-slate-700"
                                  }`}
                                >
                                  {opt.letter}
                                </span>
                                {opt.text && (
                                  <span className="text-sm font-medium text-slate-800">
                                    {opt.text}
                                  </span>
                                )}
                              </div>

                              {opt.imageUrl && (
                                <div className="mt-2 pl-8">
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Option ${opt.letter}`}
                                    className="max-h-40 w-auto object-contain rounded-lg border border-slate-200 cursor-zoom-in"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setZoomedImage(opt.imageUrl);
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    /* Numerical Question Input */
                    <div className="space-y-4 max-w-md">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                          Enter Numerical Value:
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="any"
                            placeholder="e.g. 24 or 3.14"
                            value={numericalInput}
                            onChange={(e) => setNumericalInput(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-lg font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent bg-slate-50"
                          />
                          {numericalInput && (
                            <button
                              type="button"
                              onClick={() => setNumericalInput("")}
                              className="px-3 py-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                          Enter numeric integers or decimals. Standard rounding applies.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save &amp; Next</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndMarkForReview}
                    className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Save &amp; Mark for Review</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearResponse}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear Response</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleMarkForReviewAndNext}
                    className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Mark for Review &amp; Next</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                    className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors disabled:opacity-40"
                    title="Previous Question"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex === questions.length - 1}
                    onClick={() =>
                      setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="p-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors disabled:opacity-40"
                    title="Next Question"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
              No questions found for this examination.
            </div>
          )}
        </div>

        {/* Right Sidebar / Collapsible Drawer: Question Palette */}
        <div
          className={`w-full lg:w-80 bg-[#FFFDF9] border-t lg:border-t-0 border-slate-200 flex flex-col shrink-0 ${
            showMobilePalette ? "block" : "hidden lg:flex"
          }`}
        >
          {/* Status Legend */}
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
              Question Palette Legend
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-emerald-600 text-white font-bold flex items-center justify-center shrink-0">
                  {summaryCounts.answered}
                </span>
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-rose-600 text-white font-bold flex items-center justify-center shrink-0">
                  {summaryCounts.notAnswered}
                </span>
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center shrink-0">
                  {summaryCounts.notVisited}
                </span>
                <span>Not Visited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-purple-600 text-white font-bold flex items-center justify-center shrink-0">
                  {summaryCounts.markedForReview}
                </span>
                <span>Marked for Review</span>
              </div>
              <div className="col-span-2 flex items-center gap-2 pt-1 border-t border-slate-200/60">
                <span className="w-6 h-6 rounded-md bg-purple-600 text-white font-bold flex items-center justify-center shrink-0 relative">
                  {summaryCounts.answeredAndMarked}
                  <span className="w-2 h-2 rounded-full bg-emerald-400 absolute top-0.5 right-0.5" />
                </span>
                <span>Answered &amp; Marked for Review (Evaluated)</span>
              </div>
            </div>
          </div>

          {/* Question Number Grid for Active Subject */}
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                {activeSubject} Questions ({activeSubjectQuestions.length})
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeSubjectQuestions.map((q) => {
                const globalIdx = questions.findIndex((g) => g.questionId === q.questionId);
                const isCurrent = globalIdx === currentIndex;
                const resp = responses[q.questionId];
                const status = resp ? resp.responseStatus : "not_visited";

                let btnClass = "bg-white border-slate-300 text-slate-700 hover:bg-slate-50";
                let hasDot = false;

                if (status === "answered") {
                  btnClass = "bg-emerald-600 border-emerald-600 text-white";
                } else if (status === "not_answered") {
                  btnClass = "bg-rose-600 border-rose-600 text-white";
                } else if (status === "marked_for_review") {
                  btnClass = "bg-purple-600 border-purple-600 text-white";
                } else if (status === "answered_and_marked_for_review") {
                  btnClass = "bg-purple-600 border-purple-600 text-white";
                  hasDot = true;
                }

                return (
                  <button
                    key={q.questionId}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(globalIdx);
                      setShowMobilePalette(false);
                    }}
                    className={`h-9 rounded-lg font-bold text-xs flex items-center justify-center border transition-all relative ${btnClass} ${
                      isCurrent ? "ring-2 ring-offset-1 ring-[#173F7A] scale-105 shadow-sm" : ""
                    }`}
                  >
                    {globalIdx + 1}
                    {hasDot && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 absolute top-1 right-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit Test Button */}
          <div className="p-4 bg-slate-50 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Submit Examination</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Submission Confirmation Modal with Question Status Summary */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9]">
                  Confirm Final Submission
                </span>
                <h2 className="text-lg font-bold font-display text-white">{test.title}</h2>
              </div>
              <button
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
                className="p-1 rounded-full hover:bg-white/10 text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-3 text-xs">
                <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Are you sure you want to finish?</p>
                  <p className="mt-0.5 text-amber-900 leading-relaxed">
                    Once submitted, you will not be able to change any of your responses. Your test
                    will be evaluated instantly and your detailed scorecard will be generated.
                  </p>
                </div>
              </div>

              {/* Subject Breakdown Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Subject</th>
                      <th className="py-2.5 px-3 text-center">Total</th>
                      <th className="py-2.5 px-3 text-center text-emerald-700">Answered</th>
                      <th className="py-2.5 px-3 text-center text-rose-700">Unanswered</th>
                      <th className="py-2.5 px-3 text-center text-purple-700">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {subjects.map((sub) => {
                      const subQs = questions.filter(
                        (q) => (q.section || q.subject || "General") === sub
                      );
                      const answered = subQs.filter((q) => {
                        const r = responses[q.questionId];
                        return (
                          r &&
                          (r.responseStatus === "answered" ||
                            r.responseStatus === "answered_and_marked_for_review")
                        );
                      }).length;
                      const marked = subQs.filter((q) => {
                        const r = responses[q.questionId];
                        return (
                          r &&
                          (r.responseStatus === "marked_for_review" ||
                            r.responseStatus === "answered_and_marked_for_review")
                        );
                      }).length;
                      const unanswered = subQs.length - answered;

                      return (
                        <tr key={sub}>
                          <td className="py-2 px-3 font-bold text-[#173F7A]">{sub}</td>
                          <td className="py-2 px-3 text-center">{subQs.length}</td>
                          <td className="py-2 px-3 text-center font-bold text-emerald-600">
                            {answered}
                          </td>
                          <td className="py-2 px-3 text-center text-rose-600">{unanswered}</td>
                          <td className="py-2 px-3 text-center text-purple-600">{marked}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                  {submitError}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowSubmitModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Return to Test
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Grading &amp; Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Yes, Submit Exam</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. DIAGRAM FULLSCREEN ZOOM MODAL */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out animate-fadeIn"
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
              alt="Enlarged Diagram"
              className="max-h-[85vh] w-auto object-contain mx-auto rounded-lg"
            />
          </div>
        </div>
      )}

      {/* 6. TAB SWITCH / NAVIGATION WARNING MODAL (Strikes 1 & 2) */}
      {violationWarning && !isTerminated && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 border-2 border-rose-500 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold text-[10px] uppercase tracking-wider">
                Exam Policy Violation Strike {violationCount} of 3
              </span>
              <h3 className="text-lg font-bold text-slate-800 mt-2">
                Window Switch Activity Recorded
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                You have switched away from the active examination window or attempted back navigation.
                This incident has been securely recorded on the server.
              </p>
              <p className="text-xs font-bold text-rose-700 mt-2">
                Warning: Reaching 3 violations will immediately terminate and submit your examination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViolationWarning(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors"
            >
              I Understand &amp; Return to Exam
            </button>
          </div>
        </div>
      )}

      {/* 7. THREE-STRIKE TERMINATION MODAL */}
      {isTerminated && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 border-2 border-rose-600 shadow-2xl space-y-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertOctagon className="w-8 h-8" />
            </div>
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] uppercase tracking-wider">
                Examination Terminated
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-2 font-display">
                Permitted Violation Limit Exceeded
              </h2>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Your examination has been automatically ended because 3 confirmed window/tab switch
                or browser navigation violations were recorded during your attempt.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                All responses recorded up to the moment of termination have been saved and
                submitted.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="w-full py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>View Evaluation Scorecard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. INSTRUCTIONS MODAL */}
      {showInstructionsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="bg-[#173F7A] p-5 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9]">
                  {test.examType} Exam Instructions
                </span>
                <h2 className="text-base font-bold text-white">{test.title}</h2>
              </div>
              <button
                onClick={() => setShowInstructionsModal(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs text-slate-700 leading-relaxed flex-1">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#173F7A] mb-1">General Examination Rules:</p>
                <ul className="list-disc pl-4 space-y-1 text-slate-600">
                  <li>Total Duration: {test.durationMinutes} minutes.</li>
                  <li>Total Marks: {test.totalMarks} points across {questions.length} questions.</li>
                  <li>Positive Marks: +{test.positiveMarks} for every correct response.</li>
                  <li>Negative Marks: -{test.negativeMarks} for every incorrect response.</li>
                  <li>No negative marks are deducted for unattempted questions.</li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <p className="font-bold text-rose-800 mb-1">Anti-Cheating Integrity Rules:</p>
                <ul className="list-disc pl-4 space-y-1 text-rose-900">
                  <li>Do not switch browser tabs, open other applications, or minimize this window.</li>
                  <li>Do not press the browser back button or refresh the page unnecessarily.</li>
                  <li>Each detected event records an integrity violation strike.</li>
                  <li>Reaching 3 strikes will automatically terminate your exam session.</li>
                </ul>
              </div>

              {test.instructions && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <p className="font-bold text-blue-900 mb-1">Test Specific Instructions:</p>
                  <p className="whitespace-pre-line text-blue-950">{test.instructions}</p>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowInstructionsModal(false)}
                className="px-5 py-2 rounded-xl bg-[#173F7A] text-white font-bold text-xs"
              >
                Close &amp; Continue Test
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
