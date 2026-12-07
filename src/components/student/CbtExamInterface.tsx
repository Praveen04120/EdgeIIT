"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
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
  User,
  Globe,
  ArrowDown,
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
  const [isPaletteCollapsed, setIsPaletteCollapsed] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");

  // Pre-exam instructions modal
  const [showInstructionsModal, setShowInstructionsModal] = useState(false);

  // Exam Integrity & Violations (3 Strikes Rule)
  const [violationCount, setViolationCount] = useState<number>(attempt.violationCount || 0);
  const [violationWarning, setViolationWarning] = useState<string | null>(null);
  const [showBackWarning, setShowBackWarning] = useState<boolean>(false);
  const [isTerminated, setIsTerminated] = useState<boolean>(
    (attempt.violationCount || 0) >= 3
  );
  const violationLockRef = useRef(false);
  const lastViolationTimeRef = useRef<number>(0);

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

  // 2. Timer Countdown synchronized with server-authoritative deadline
  const [liveDeadlineAt, setLiveDeadlineAt] = useState<string>(attempt.deadlineAt);
  const [liveDurationMinutes, setLiveDurationMinutes] = useState<number>(test.durationMinutes);
  const [durationSyncNotice, setDurationSyncNotice] = useState<string | null>(null);
  const lastSyncRef = useRef<number>(Date.now());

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

  const applyServerTiming = useCallback(
    (payload: { deadlineAt?: string; durationMinutes?: number; isExpired?: boolean; expired?: boolean }) => {
      if (typeof payload.durationMinutes === "number" && payload.durationMinutes > 0) {
        setLiveDurationMinutes((prev) => {
          if (prev !== payload.durationMinutes) {
            setDurationSyncNotice(
              `Test duration updated by administrator to ${payload.durationMinutes} minutes. Timer synchronized without resetting your attempt.`
            );
          }
          return payload.durationMinutes!;
        });
      }
      if (payload.deadlineAt) {
        setLiveDeadlineAt(payload.deadlineAt);
        const diff = Math.max(0, Math.floor((new Date(payload.deadlineAt).getTime() - Date.now()) / 1000));
        setRemainingTime(diff);
        if (diff <= 0 || payload.isExpired || payload.expired) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleFinalSubmit();
        }
      }
    },
    [handleFinalSubmit]
  );

  const syncAttemptTiming = useCallback(
    async (force = false) => {
      if (isTerminated || isSubmitting) return;
      const now = Date.now();
      if (!force && now - lastSyncRef.current < 4000) return;
      lastSyncRef.current = now;

      try {
        const res = await fetch(`/api/student/exam/sync?attemptId=${encodeURIComponent(attempt.id)}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.success) {
          applyServerTiming(data);
        }
      } catch {
        // Offline/network glitch; will resync automatically on reconnect or next interaction
      }
    },
    [attempt.id, isTerminated, isSubmitting, applyServerTiming]
  );

  useEffect(() => {
    if (isTerminated) return;

    const tick = () => {
      const deadlineMs = new Date(liveDeadlineAt).getTime();
      const diff = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setRemainingTime(diff);

      if (diff <= 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        // Time expired! Auto-submit preserving all saved answers
        handleFinalSubmit();
      }
    };

    tick();
    timerRef.current = setInterval(tick, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [liveDeadlineAt, handleFinalSubmit, isTerminated]);

  // Synchronize timing on reconnect, tab focus/visibility resume, and lightweight heartbeat
  useEffect(() => {
    if (isTerminated) return;
    const onOnline = () => syncAttemptTiming(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") syncAttemptTiming(true);
    };
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibility);

    const syncInterval = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") {
        syncAttemptTiming(false);
      }
    }, 20000);

    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(syncInterval);
    };
  }, [syncAttemptTiming, isTerminated]);

  // Trigger lightweight sync when navigating between already-visited questions
  useEffect(() => {
    if (!currentQuestion) return;
    const resp = responses[currentQuestion.questionId];
    if (resp && resp.responseStatus && resp.responseStatus !== "not_visited") {
      syncAttemptTiming(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  // Format remaining seconds into HH:MM:SS
  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
      .toString()
      .padStart(2, "0")}`;
  };

  // 3. Tab Switching Violation Handler (De-duplicated & Guarded)
  const recordViolation = useCallback(
    async (violationType: "tab_switch" | "window_blur") => {
      if (isTerminated || violationLockRef.current) return;

      // De-duplicate rapid events within 3000ms
      const now = Date.now();
      if (now - lastViolationTimeRef.current < 3000) {
        return;
      }
      lastViolationTimeRef.current = now;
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
        }, 3000);
      }
    },
    [attempt.id, isTerminated]
  );

  useEffect(() => {
    if (isTerminated || isSubmitting) return;

    // A. Detect Tab Switch / Window Blur
    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        recordViolation("tab_switch");
      }
    };

    // B. Block Back Navigation & Show Warning (Prompt to Stay vs End Examination)
    const handlePopState = (e: PopStateEvent) => {
      e.preventDefault();
      window.history.pushState(null, "", window.location.href);
      setShowBackWarning(true);
    };

    // C. Protect Against Accidental Page Reload / Tab Close
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "You have an active examination in progress. Leaving now will risk losing unsaved answers.";
      return e.returnValue;
    };

    window.history.pushState(null, "", window.location.href);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [recordViolation, isTerminated, isSubmitting]);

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
        applyServerTiming(data);
      } else {
        if (data.expired) {
          applyServerTiming(data);
        }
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

  // Two-digit question formatting matching NTA layout (01, 02, etc.)
  const formatTwoDigit = (num: number) => {
    return num < 10 ? `0${num}` : `${num}`;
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
    <div className="min-h-screen bg-[#F4F6F9] text-slate-800 flex flex-col font-sans select-none relative">
      {/* 1. Official Top Header (NTA-Style White Header with EdgeIIT Branding) */}
      <header className="bg-white border-b border-slate-300 px-4 py-2 flex items-center justify-between z-30 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <Image
            src="/images/logo-horizontal-transparent.png"
            alt="EdgeIIT — Examination Portal"
            width={130}
            height={36}
            className="h-8 sm:h-9 w-auto object-contain"
            priority
          />
          <div className="hidden md:block border-l border-slate-300 pl-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#173F7A]">
              EdgeIIT Online Testing Service
            </span>
          </div>
        </div>

        {/* Top Right: English Medium Badge, Help & Fullscreen Controls (Home button removed during active exam) */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-300 bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>English</span>
          </div>

          {/* Instructions Modal Trigger Button (NTA-style purple round badge) */}
          <button
            type="button"
            onClick={() => setShowInstructionsModal(true)}
            title="View Test Instructions"
            className="w-7 h-7 rounded-full bg-[#6A1B9A] hover:bg-[#4A148C] text-white flex items-center justify-center text-xs font-bold transition-colors shadow-xs"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen Mode"
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors hidden sm:block"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Mobile Palette Drawer Toggle */}
          <button
            type="button"
            onClick={() => setShowMobilePalette(!showMobilePalette)}
            title="Toggle Question Palette"
            className="p-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 transition-colors lg:hidden"
          >
            <Menu className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 2. Candidate & Exam Information Section (Exact NTA Reference Arrangement) */}
      <section className="bg-white border-b border-slate-300 px-4 py-3 sm:py-3.5 shadow-xs shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Left: Silhouette Avatar & Candidate/Exam Metadata */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Square Candidate Silhouette Placeholder Frame */}
            <div className="w-18 h-18 sm:w-20 sm:h-20 bg-slate-100 border border-slate-300 rounded flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              <svg className="w-14 h-14 sm:w-16 sm:h-16 text-slate-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            </div>

            {/* Candidate & Exam Metadata Rows with Orange Highlighting */}
            <div className="space-y-0.5 text-xs sm:text-sm">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-slate-700 w-28 sm:w-32 shrink-0">Candidate Name</span>
                <span className="text-slate-500 font-bold">:</span>
                <span className="font-bold text-[#E65100] truncate max-w-xs sm:max-w-md">{student.fullName}</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-slate-700 w-28 sm:w-32 shrink-0">Exam Name</span>
                <span className="text-slate-500 font-bold">:</span>
                <span className="font-bold text-[#E65100] truncate max-w-xs sm:max-w-md">{test.title}</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-slate-700 w-28 sm:w-32 shrink-0">Subject Name</span>
                <span className="text-slate-500 font-bold">:</span>
                <span className="font-bold text-[#E65100]">{activeSubject || test.examType}</span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-semibold text-slate-700 w-28 sm:w-32 shrink-0">Remaining Time</span>
                <span className="text-slate-500 font-bold">:</span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded font-mono font-bold text-xs sm:text-sm tracking-wider text-white shadow-2xs ${
                    remainingTime <= 300
                      ? "bg-rose-600 animate-pulse"
                      : remainingTime <= 900
                      ? "bg-amber-600"
                      : "bg-[#0088CC]"
                  }`}
                >
                  {formatTime(remainingTime)}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Secondary Language Medium Box (English Only) */}
          <div className="hidden md:flex flex-col items-end gap-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              Language / माध्यम
            </label>
            <div className="border border-slate-300 rounded px-3 py-1 text-xs font-bold bg-white text-slate-700 shadow-2xs">
              English
            </div>
          </div>
        </div>
      </section>

      {/* Live Duration Sync Notification */}
      {durationSyncNotice && (
        <div className="bg-blue-50 border-b border-blue-200 px-4 py-2 text-xs text-blue-900 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#173F7A] shrink-0" />
            <span className="font-semibold">{durationSyncNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDurationSyncNotice(null)}
            className="text-blue-700 hover:text-blue-950 font-bold text-xs px-2 py-0.5 rounded hover:bg-blue-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3. Subject Navigation Tabs Bar */}
      <div className="bg-[#EBEFF5] border-b border-slate-300 px-4 py-1.5 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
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
                type="button"
                onClick={() => {
                  setActiveSubject(sub);
                  const targetIdx = questions.findIndex(
                    (q) => (q.section || q.subject || "General") === sub
                  );
                  if (targetIdx !== -1) setCurrentIndex(targetIdx);
                }}
                className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-2 border ${
                  isActive
                    ? "bg-[#1E88E5] text-white border-[#1E88E5] shadow-xs"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                <span>{sub}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded ${
                    isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {answeredInSub}/{count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Autosave Sync Status */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 shrink-0">
          {autosaveStatus === "saving" ? (
            <>
              <Loader2 className="w-3 h-3 text-amber-500 animate-spin" />
              <span className="text-amber-700 hidden sm:inline">Syncing...</span>
            </>
          ) : autosaveStatus === "saved" ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 stroke-[3]" />
              <span className="text-emerald-700 hidden sm:inline">Saved</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-3 h-3 text-rose-500" />
              <span className="text-rose-700 hidden sm:inline">Sync pending</span>
            </>
          )}
        </div>
      </div>

      {/* 4. Main Examination Layout (Left Question Panel + Right Question Palette) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left: Question Area */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-white p-4 sm:p-6 lg:border-r border-slate-300">
          {currentQuestion ? (
            <div className="w-full flex-1 flex flex-col justify-between space-y-4">
              {/* Question Top Header Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-1">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                    Question {currentIndex + 1}:
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      +{currentQuestion.positiveMarks}
                    </span>
                    <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                      -{currentQuestion.negativeMarks}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowInstructionsModal(true)}
                      className="w-6 h-6 rounded-full bg-[#1E88E5] text-white flex items-center justify-center text-xs font-bold hover:bg-[#1976D2] transition-colors"
                      title="View Marking & Instructions"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <hr className="border-slate-300" />
              </div>

              {/* Question Body Content */}
              <div className="space-y-4 text-slate-900 text-sm sm:text-base leading-relaxed overflow-y-auto max-h-[50vh] pr-2">
                {/* Question Text */}
                {currentQuestion.questionText && (
                  <div className="whitespace-pre-line font-medium text-slate-800 leading-relaxed font-sans">
                    {currentQuestion.questionText}
                  </div>
                )}

                {/* Question Diagram */}
                {currentQuestion.questionImageUrl && (
                  <div className="my-3 p-2 bg-slate-50 rounded border border-slate-200 max-w-2xl relative group">
                    <img
                      src={currentQuestion.questionImageUrl}
                      alt={`Question ${currentIndex + 1} Diagram`}
                      className="max-h-80 w-auto object-contain rounded mx-auto cursor-zoom-in"
                      onClick={() => setZoomedImage(currentQuestion.questionImageUrl)}
                    />
                    <button
                      type="button"
                      onClick={() => setZoomedImage(currentQuestion.questionImageUrl)}
                      className="absolute top-2 right-2 p-1.5 rounded bg-black/60 text-white hover:bg-black/80 transition-colors"
                      title="Enlarge Diagram"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Options List */}
                <div className="pt-2">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    Options :
                  </p>

                  {currentQuestion.questionType === "MCQ_SINGLE" ? (
                    <div className="space-y-2">
                      {currentQuestion.options.map((opt, optIdx) => {
                        const isSelected = selectedOptionId === opt.id;
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3 p-3 rounded border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500"
                                : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`question-${currentQuestion.questionId}`}
                              checked={isSelected}
                              onChange={() => setSelectedOptionId(opt.id)}
                              className="w-4 h-4 mt-0.5 text-[#1E88E5] focus:ring-[#1E88E5] border-slate-300"
                            />
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-slate-800 shrink-0">
                                  {optIdx + 1}.
                                </span>
                                {opt.text && (
                                  <span className="text-sm font-medium text-slate-800">
                                    {opt.text}
                                  </span>
                                )}
                              </div>
                              {opt.imageUrl && (
                                <div className="mt-1 pl-5">
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Option ${optIdx + 1}`}
                                    className="max-h-40 w-auto object-contain rounded border border-slate-200 cursor-zoom-in"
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
                    <div className="space-y-2">
                      <p className="text-[11px] font-semibold text-slate-500 mb-1">
                        Select one or more options:
                      </p>
                      {currentQuestion.options.map((opt, optIdx) => {
                        const isSelected = selectedMultiIds.includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className={`flex items-start gap-3 p-3 rounded border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500"
                                : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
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
                              className="w-4 h-4 mt-0.5 rounded text-[#1E88E5] focus:ring-[#1E88E5] border-slate-300"
                            />
                            <div className="flex-1 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-xs text-slate-800 shrink-0">
                                  {optIdx + 1}.
                                </span>
                                {opt.text && (
                                  <span className="text-sm font-medium text-slate-800">
                                    {opt.text}
                                  </span>
                                )}
                              </div>
                              {opt.imageUrl && (
                                <div className="mt-1 pl-5">
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Option ${optIdx + 1}`}
                                    className="max-h-40 w-auto object-contain rounded border border-slate-200 cursor-zoom-in"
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
                    /* Numerical Input */
                    <div className="space-y-3 max-w-md">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        Enter Numerical Answer:
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="any"
                          placeholder="e.g. 24 or 3.14"
                          value={numericalInput}
                          onChange={(e) => setNumericalInput(e.target.value)}
                          className="w-full px-4 py-2.5 rounded border border-slate-300 font-mono text-base font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1E88E5] focus:border-transparent bg-slate-50"
                        />
                        {numericalInput && (
                          <button
                            type="button"
                            onClick={() => setNumericalInput("")}
                            className="px-3 py-2.5 rounded border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* NTA-Style Bottom Navigation and Action Buttons */}
              <div className="pt-4 border-t border-slate-300 space-y-2.5">
                {/* Row 1: Save & Next, Clear, Save & Mark for Review, Mark for Review & Next */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAndNext}
                    className="px-4 py-2 rounded bg-[#4CAF50] hover:bg-[#43A047] text-white font-bold text-xs sm:text-sm tracking-wide shadow-xs transition-colors"
                  >
                    SAVE &amp; NEXT
                  </button>

                  <button
                    type="button"
                    onClick={handleClearResponse}
                    className="px-4 py-2 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm tracking-wide transition-colors"
                  >
                    CLEAR
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveAndMarkForReview}
                    className="px-4 py-2 rounded bg-[#F57C00] hover:bg-[#EF6C00] text-white font-bold text-xs sm:text-sm tracking-wide shadow-xs transition-colors"
                  >
                    SAVE &amp; MARK FOR REVIEW
                  </button>

                  <button
                    type="button"
                    onClick={handleMarkForReviewAndNext}
                    className="px-4 py-2 rounded bg-[#1E88E5] hover:bg-[#1976D2] text-white font-bold text-xs sm:text-sm tracking-wide shadow-xs transition-colors"
                  >
                    MARK FOR REVIEW &amp; NEXT
                  </button>
                </div>

                {/* Row 2: << BACK, NEXT >>, and SUBMIT on the far right */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                      className="px-4 py-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm tracking-wide transition-colors disabled:opacity-40"
                    >
                      &lt;&lt; BACK
                    </button>
                    <button
                      type="button"
                      disabled={currentIndex === questions.length - 1}
                      onClick={() =>
                        setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                      }
                      className="px-4 py-1.5 rounded bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm tracking-wide transition-colors disabled:opacity-40"
                    >
                      NEXT &gt;&gt;
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSubmitModal(true)}
                    className="px-6 py-2 rounded bg-[#4CAF50] hover:bg-[#43A047] text-white font-bold text-xs sm:text-sm tracking-wide shadow-xs transition-colors"
                  >
                    SUBMIT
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

        {/* Collapsible Chevron Toggle Button (on the vertical border between question and palette) */}
        <button
          type="button"
          onClick={() => setIsPaletteCollapsed(!isPaletteCollapsed)}
          className="hidden lg:flex items-center justify-center w-5 h-12 bg-black text-white hover:bg-slate-800 transition-colors z-20 absolute right-80 xl:right-96 top-1/2 -translate-y-1/2 rounded-l cursor-pointer shadow-md"
          style={{ right: isPaletteCollapsed ? "0" : undefined }}
          title={isPaletteCollapsed ? "Expand Question Palette" : "Collapse Question Palette"}
        >
          {isPaletteCollapsed ? (
            <ChevronLeft className="w-4 h-4 text-white" />
          ) : (
            <ChevronRight className="w-4 h-4 text-white" />
          )}
        </button>

        {/* Right: Question Palette Panel (Exact NTA Reference Arrangement) */}
        <div
          className={`${
            isPaletteCollapsed ? "lg:hidden" : "w-full lg:w-80 xl:w-96"
          } bg-[#F8FAFC] border-t lg:border-t-0 border-slate-300 flex flex-col shrink-0 ${
            showMobilePalette ? "block" : "hidden lg:flex"
          }`}
        >
          {/* NTA Boxed Legend at Top */}
          <div className="p-3 bg-white border-b border-slate-300">
            <div className="p-2.5 border border-dashed border-slate-400 rounded bg-[#FAFAFA]">
              <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-[11px] text-slate-700">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded border border-slate-400 bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center shrink-0">
                    {summaryCounts.notVisited}
                  </span>
                  <span className="font-medium text-slate-700">Not Visited</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded bg-[#E65100] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {summaryCounts.notAnswered}
                  </span>
                  <span className="font-medium text-slate-700">Not Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded bg-[#2E7D32] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {summaryCounts.answered}
                  </span>
                  <span className="font-medium text-slate-700">Answered</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-full bg-[#6A1B9A] text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {summaryCounts.markedForReview}
                  </span>
                  <span className="font-medium text-slate-700">Marked for Review</span>
                </div>
                <div className="col-span-2 flex items-start gap-2 pt-1 border-t border-slate-200">
                  <span className="w-7 h-7 rounded-full bg-[#6A1B9A] text-white font-bold text-xs flex items-center justify-center shrink-0 relative mt-0.5">
                    {summaryCounts.answeredAndMarked}
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute bottom-0 right-0 border border-white" />
                  </span>
                  <span className="leading-tight text-[10px] text-slate-600 font-medium">
                    Answered &amp; Marked for Review (will be considered for evaluation)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 7-Column Numbered Question Grid (Scrollable) */}
          <div className="flex-1 p-3 overflow-y-auto max-h-[calc(100vh-320px)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                {activeSubject} ({activeSubjectQuestions.length})
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {activeSubjectQuestions.map((q) => {
                const globalIdx = questions.findIndex((g) => g.questionId === q.questionId);
                const isCurrent = globalIdx === currentIndex;
                const resp = responses[q.questionId];
                const status = resp ? resp.responseStatus : "not_visited";

                let btnClass = "bg-slate-100 border border-slate-300 text-slate-800 hover:bg-slate-200 rounded";
                let hasDot = false;

                if (status === "answered") {
                  btnClass = "bg-[#2E7D32] border-[#2E7D32] text-white rounded";
                } else if (status === "not_answered") {
                  btnClass = "bg-[#E65100] border-[#E65100] text-white rounded";
                } else if (status === "marked_for_review") {
                  btnClass = "bg-[#6A1B9A] border-[#6A1B9A] text-white rounded-full";
                } else if (status === "answered_and_marked_for_review") {
                  btnClass = "bg-[#6A1B9A] border-[#6A1B9A] text-white rounded-full relative";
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
                    className={`h-8 sm:h-9 font-bold text-xs flex items-center justify-center transition-all ${btnClass} ${
                      isCurrent ? "ring-2 ring-blue-600 ring-offset-1 font-black scale-105" : ""
                    }`}
                  >
                    {formatTwoDigit(globalIdx + 1)}
                    {hasDot && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 absolute bottom-0 right-0 border border-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Submission Confirmation Modal with Question Status Summary */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-4 sm:p-5 text-white flex items-center justify-between shrink-0">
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

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto flex-1 min-h-0">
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
              <div className="border border-slate-200 rounded-2xl overflow-x-auto text-xs">
                <table className="w-full text-left min-w-[400px]">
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

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 sm:gap-3 shrink-0">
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

      {/* 5.5. BROWSER BACK BUTTON CONFIRMATION MODAL */}
      {showBackWarning && !isTerminated && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-md w-full bg-white rounded-3xl p-6 sm:p-8 border-2 border-amber-500 shadow-2xl space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px] uppercase tracking-wider">
                Exam Navigation Warning
              </span>
              <h3 className="text-xl font-extrabold text-slate-800 mt-2">
                End Examination?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                You are attempting to navigate away from the examination. If you leave now, your current answers will be submitted and your examination attempt will conclude.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowBackWarning(false)}
                className="w-full py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
              >
                Stay in Examination
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={async () => {
                  setShowBackWarning(false);
                  await handleFinalSubmit();
                }}
                className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "End Examination"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB SWITCH WARNING MODAL (Strikes 1 & 2) */}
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
                You have switched away from the active examination window.
                This incident has been securely recorded on the server.
              </p>
              <p className="text-xs font-bold text-rose-700 mt-2">
                Warning: Reaching 3 violations will immediately terminate and submit your examination.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViolationWarning(null)}
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition-colors active:scale-95"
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
                violations were recorded during your attempt.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                All responses recorded up to the moment of termination have been saved and
                submitted.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalSubmit}
                className="w-full py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#E5CBA9]" />
                    <span>Loading Evaluation Scorecard...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>View Evaluation Scorecard</span>
                  </>
                )}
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
                  <li>Total Duration: {liveDurationMinutes} minutes.</li>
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
