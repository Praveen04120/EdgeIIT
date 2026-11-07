"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Save,
  Send,
  Eye,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Clock,
  Award,
  ChevronLeft,
  ChevronRight,
  Upload,
  Image as ImageIcon,
  Check,
  X,
  Trash2,
  Scissors,
  RotateCw,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  Layers,
  FileQuestion,
  ZoomIn,
} from "lucide-react";
import ImageCropModal from "./ImageCropModal";

export type EditorQuestionType = "MCQ_SINGLE" | "MCQ_MULTIPLE" | "NUMERICAL";

export interface EditorOption {
  letter: string;
  text: string;
  imageUrl?: string | null;
  isCorrect: boolean;
}

export interface QuestionSlotData {
  questionOrder: number;
  questionId?: string;
  testQuestionId?: string;
  subject: string;
  chapter: string;
  sectionName?: string;
  questionType: EditorQuestionType;
  questionText: string;
  questionImageUrl?: string | null;
  positiveMarks: number;
  negativeMarks: number;
  options: EditorOption[];
  correctNumericalValue?: string | number | null;
  numericalTolerance?: number;
  solutionText: string;
  solutionImageUrl?: string | null;
  difficultyLevel: string;
  isSaved?: boolean;
}

interface QuestionPaperEditorProps {
  testId: string;
  onBack: () => void;
  onPublishSuccess?: () => void;
}

export default function QuestionPaperEditor({
  testId,
  onBack,
  onPublishSuccess,
}: QuestionPaperEditorProps) {
  // Test Details
  const [test, setTest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingSlot, setSavingSlot] = useState(false);
  const [globalStatus, setGlobalStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Slots State: Map from questionOrder (1..totalQuestions) to QuestionSlotData
  const [slots, setSlots] = useState<Record<number, QuestionSlotData>>({});
  const [currentSlotOrder, setCurrentSlotOrder] = useState<number>(1);
  const [activeSubject, setActiveSubject] = useState<string>("");

  // Crop / Adjust Modal
  const [cropModalData, setCropModalData] = useState<{
    imageSrc: string;
    target: "question" | "solution" | number; // number is option index
    title: string;
  } | null>(null);

  // Validation Report Modal for Publishing
  const [validationErrors, setValidationErrors] = useState<
    Array<{ order: number; subject: string; message: string }>
  >([]);
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  // Preview Mode
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewSlotOrder, setPreviewSlotOrder] = useState<number>(1);
  const [previewShowAnswers, setPreviewShowAnswers] = useState(true);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Keyboard Navigation Input Refs
  const questionInputRef = useRef<HTMLTextAreaElement | null>(null);
  const optionInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const numericalInputRef = useRef<HTMLInputElement | null>(null);
  const solutionInputRef = useRef<HTMLTextAreaElement | null>(null);
  const shouldFocusQuestionRef = useRef(false);

  // Auto-focus question field when navigating to next question
  useEffect(() => {
    if (shouldFocusQuestionRef.current) {
      shouldFocusQuestionRef.current = false;
      const timer = setTimeout(() => {
        questionInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [currentSlotOrder]);

  // Subject Configurations
  const subjectList = React.useMemo(() => {
    if (!test) return ["Physics", "Chemistry", "Mathematics"];
    if (test.exam_type === "NEET") {
      return ["Physics", "Chemistry", "Botany", "Zoology"];
    }
    return ["Physics", "Chemistry", "Mathematics"];
  }, [test]);

  // Total questions count (derived from test or default pattern)
  const totalQuestions = React.useMemo(() => {
    if (!test) return 75;
    // Standard JEE: 75 Qs (25 Physics, 25 Chemistry, 25 Math)
    // Standard NEET: 180 or 200 Qs (or configured marks / positive marks)
    if (test.exam_type === "NEET") {
      return 180; // Standard NEET question pattern
    }
    return 75; // Standard JEE Main question pattern
  }, [test]);

  // Questions per subject ranges
  const subjectRanges = React.useMemo(() => {
    const count = subjectList.length;
    const perSubject = Math.floor(totalQuestions / count);
    const ranges: Record<string, { start: number; end: number; count: number }> = {};

    subjectList.forEach((sub, idx) => {
      const start = idx * perSubject + 1;
      const end = idx === count - 1 ? totalQuestions : (idx + 1) * perSubject;
      ranges[sub] = { start, end, count: end - start + 1 };
    });
    return ranges;
  }, [subjectList, totalQuestions]);

  // Find subject for a question order
  const getSubjectForOrder = useCallback(
    (order: number): string => {
      for (const sub of subjectList) {
        const range = subjectRanges[sub];
        if (range && order >= range.start && order <= range.end) {
          return sub;
        }
      }
      return subjectList[0] || "Physics";
    },
    [subjectList, subjectRanges]
  );

  // Fetch test and all existing questions
  const loadTestData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/tests/paper-editor?test_id=${testId}`);
      const data = await res.json();
      if (!data.success) {
        setErrorMessage(data.error || "Failed to load test details.");
        return;
      }

      setTest(data.test);
      const fetchedQuestions = data.questions || [];

      // Build initial slots map
      const initialSlots: Record<number, QuestionSlotData> = {};

      fetchedQuestions.forEach((q: any) => {
        initialSlots[q.questionOrder] = {
          questionOrder: q.questionOrder,
          questionId: q.questionId,
          testQuestionId: q.testQuestionId,
          subject: q.subject,
          chapter: q.chapter || "",
          sectionName: q.sectionName,
          questionType: q.questionType || "MCQ_SINGLE",
          questionText: q.questionText || "",
          questionImageUrl: q.questionImageUrl || null,
          positiveMarks: q.positiveMarks ?? (data.test.default_positive_marks || 4.0),
          negativeMarks: q.negativeMarks ?? (data.test.default_negative_marks || 1.0),
          options:
            q.options && q.options.length > 0
              ? q.options
              : [
                  { letter: "A", text: "", imageUrl: null, isCorrect: true },
                  { letter: "B", text: "", imageUrl: null, isCorrect: false },
                  { letter: "C", text: "", imageUrl: null, isCorrect: false },
                  { letter: "D", text: "", imageUrl: null, isCorrect: false },
                ],
          correctNumericalValue: q.correctNumericalValue !== null ? String(q.correctNumericalValue) : "",
          numericalTolerance: q.numericalTolerance ?? 0,
          solutionText: q.solutionText || "",
          solutionImageUrl: q.solutionImageUrl || null,
          difficultyLevel: q.difficultyLevel || "medium",
          isSaved: true,
        };
      });

      setSlots(initialSlots);

      // Default active subject
      const firstSub = data.test.exam_type === "NEET" ? "Physics" : "Physics";
      setActiveSubject(firstSub);
    } catch {
      setErrorMessage("Network error while loading test question paper.");
    } finally {
      setLoading(false);
    }
  }, [testId]);

  useEffect(() => {
    loadTestData();
  }, [loadTestData]);

  // Current slot data helper (returns stored slot or fresh default template)
  const currentSlot: QuestionSlotData = React.useMemo(() => {
    if (slots[currentSlotOrder]) {
      return slots[currentSlotOrder];
    }
    const sub = getSubjectForOrder(currentSlotOrder);
    return {
      questionOrder: currentSlotOrder,
      subject: sub,
      chapter: "",
      sectionName: `${sub} Section A`,
      questionType: "MCQ_SINGLE",
      questionText: "",
      questionImageUrl: null,
      positiveMarks: test?.default_positive_marks || 4.0,
      negativeMarks: test?.default_negative_marks || 1.0,
      options: [
        { letter: "A", text: "", imageUrl: null, isCorrect: true },
        { letter: "B", text: "", imageUrl: null, isCorrect: false },
        { letter: "C", text: "", imageUrl: null, isCorrect: false },
        { letter: "D", text: "", imageUrl: null, isCorrect: false },
      ],
      correctNumericalValue: "",
      numericalTolerance: 0,
      solutionText: "",
      solutionImageUrl: null,
      difficultyLevel: "medium",
      isSaved: false,
    };
  }, [slots, currentSlotOrder, getSubjectForOrder, test]);

  // Update current slot field
  const updateCurrentSlot = (updates: Partial<QuestionSlotData>) => {
    setGlobalStatus("unsaved");
    setSlots((prev) => ({
      ...prev,
      [currentSlotOrder]: {
        ...currentSlot,
        ...updates,
        isSaved: false,
      },
    }));
  };

  // Switch question slot with auto-save
  const navigateToSlot = (newOrder: number) => {
    if (newOrder < 1 || newOrder > totalQuestions) return;

    // Auto-save current slot if dirty and has content
    if (
      globalStatus === "unsaved" &&
      (currentSlot.questionText.trim() !== "" || currentSlot.questionImageUrl)
    ) {
      saveSlotToServer(currentSlotOrder, currentSlot, false);
    }

    setCurrentSlotOrder(newOrder);
    const sub = getSubjectForOrder(newOrder);
    if (sub !== activeSubject) {
      setActiveSubject(sub);
    }
  };

  // Save Slot To Supabase
  const saveSlotToServer = async (
    order: number,
    slotData: QuestionSlotData,
    showToast = true
  ): Promise<boolean> => {
    setSavingSlot(true);
    setGlobalStatus("saving");
    setErrorMessage(null);

    // Validation before save
    if (!slotData.questionText.trim() && !slotData.questionImageUrl) {
      if (showToast) {
        setErrorMessage(`Question #${order} must have either question text or an uploaded diagram.`);
      }
      setSavingSlot(false);
      setGlobalStatus("unsaved");
      return false;
    }

    if (slotData.questionType === "NUMERICAL") {
      if (
        slotData.correctNumericalValue === undefined ||
        slotData.correctNumericalValue === null ||
        String(slotData.correctNumericalValue).trim() === ""
      ) {
        if (showToast) {
          setErrorMessage(`Question #${order} (Numerical): Please enter the correct numerical value.`);
        }
        setSavingSlot(false);
        setGlobalStatus("unsaved");
        return false;
      }
    }

    try {
      const res = await fetch("/api/admin/tests/paper-editor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId,
          questionOrder: order,
          subject: slotData.subject,
          chapter: slotData.chapter,
          sectionName: slotData.sectionName,
          questionType: slotData.questionType,
          questionText: slotData.questionText,
          questionImageUrl: slotData.questionImageUrl,
          positiveMarks: slotData.positiveMarks,
          negativeMarks: slotData.negativeMarks,
          options: slotData.options,
          correctNumericalValue: slotData.correctNumericalValue,
          numericalTolerance: slotData.numericalTolerance,
          solutionText: slotData.solutionText,
          solutionImageUrl: slotData.solutionImageUrl,
          difficultyLevel: slotData.difficultyLevel,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSlots((prev) => ({
          ...prev,
          [order]: {
            ...slotData,
            questionId: data.questionId,
            isSaved: true,
          },
        }));
        setGlobalStatus("saved");
        if (showToast) {
          setSuccessMessage(`Question #${order} saved to persistent database.`);
          setTimeout(() => setSuccessMessage(null), 3000);
        }
        return true;
      } else {
        setErrorMessage(data.error || `Failed to save Question #${order}`);
        setGlobalStatus("unsaved");
        return false;
      }
    } catch {
      setErrorMessage("Network error while saving question to Supabase.");
      setGlobalStatus("unsaved");
      return false;
    } finally {
      setSavingSlot(false);
    }
  };

  // Save & Next
  const handleSaveAndNext = async () => {
    if (savingSlot) return;
    const ok = await saveSlotToServer(currentSlotOrder, currentSlot, true);
    if (ok && currentSlotOrder < totalQuestions) {
      shouldFocusQuestionRef.current = true;
      navigateToSlot(currentSlotOrder + 1);
    }
  };

  // Step 1: Question field Enter navigation -> moves focus to Option A (or Numerical)
  const handleQuestionKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (currentSlot.questionType === "NUMERICAL") {
        numericalInputRef.current?.focus();
      } else {
        optionInputRefs.current[0]?.focus();
      }
    }
  };

  // Steps 2-5: Option fields Enter navigation -> moves focus to next Option or Detailed Solution
  const handleOptionKeyDown = (
    optIdx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const nextIdx = optIdx + 1;
      if (nextIdx < currentSlot.options.length) {
        optionInputRefs.current[nextIdx]?.focus();
      } else {
        solutionInputRef.current?.focus();
      }
    }
  };

  // Numerical Answer field Enter navigation -> moves focus to Detailed Solution
  const handleNumericalKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      solutionInputRef.current?.focus();
    }
  };

  // Step 6: Detailed Solution Enter navigation -> triggers Save & Next
  const handleSolutionKeyDown = async (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (savingSlot) return;
      await handleSaveAndNext();
    }
  };

  // Clear Slot Content
  const handleClearSlot = async () => {
    if (
      !confirm(
        `Are you sure you want to clear all content for Question #${currentSlotOrder}? This will remove it from the question paper.`
      )
    ) {
      return;
    }

    try {
      setSavingSlot(true);
      const res = await fetch(
        `/api/admin/tests/paper-editor?test_id=${testId}&question_order=${currentSlotOrder}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setSlots((prev) => {
          const updated = { ...prev };
          delete updated[currentSlotOrder];
          return updated;
        });
        setSuccessMessage(`Question #${currentSlotOrder} cleared.`);
        setTimeout(() => setSuccessMessage(null), 2500);
      }
    } catch {
      setErrorMessage("Failed to clear question slot.");
    } finally {
      setSavingSlot(false);
    }
  };

  // Direct Image Upload Handler (from file picker or crop modal)
  const uploadImageFile = async (
    file: File,
    target: "question" | "solution" | number
  ) => {
    setGlobalStatus("saving");
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload-image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        if (target === "question") {
          updateCurrentSlot({ questionImageUrl: data.url });
        } else if (target === "solution") {
          updateCurrentSlot({ solutionImageUrl: data.url });
        } else if (typeof target === "number") {
          const newOpts = [...currentSlot.options];
          if (newOpts[target]) {
            newOpts[target] = { ...newOpts[target], imageUrl: data.url };
            updateCurrentSlot({ options: newOpts });
          }
        }
        setSuccessMessage("Diagram uploaded and stored in Supabase successfully.");
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setErrorMessage(data.error || "Image upload failed");
      }
    } catch {
      setErrorMessage("Failed to upload image. Please check connection.");
    } finally {
      setCropModalData(null);
    }
  };

  // Handle local file selection -> open Crop Modal for verification
  const handleFileSelected = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "question" | "solution" | number,
    title: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const blobUrl = URL.createObjectURL(file);
    setCropModalData({
      imageSrc: blobUrl,
      target,
      title,
    });
    // Reset file input value
    e.target.value = "";
  };

  // Inspect slot completion state for Palette
  const getSlotStatus = (order: number) => {
    const slot = slots[order];
    if (!slot) return "empty";

    const hasContent = slot.questionText.trim() !== "" || Boolean(slot.questionImageUrl);
    if (!hasContent) return "empty";

    if (slot.questionType === "MCQ_SINGLE") {
      const hasCorrect = slot.options.some((o) => o.isCorrect);
      const hasOptions = slot.options.length >= 2;
      if (!hasCorrect || !hasOptions) return "incomplete";
    } else if (slot.questionType === "MCQ_MULTIPLE") {
      const hasCorrect = slot.options.some((o) => o.isCorrect);
      if (!hasCorrect) return "incomplete";
    } else if (slot.questionType === "NUMERICAL") {
      if (
        slot.correctNumericalValue === undefined ||
        slot.correctNumericalValue === null ||
        String(slot.correctNumericalValue).trim() === ""
      ) {
        return "incomplete";
      }
    }

    return "saved";
  };

  // Publish Test Validation
  const handleValidateAndPublish = async () => {
    setIsPublishing(true);
    setErrorMessage(null);

    const errors: Array<{ order: number; subject: string; message: string }> = [];

    // Scan all slots 1..totalQuestions
    for (let order = 1; order <= totalQuestions; order++) {
      const slot = slots[order];
      const sub = getSubjectForOrder(order);

      if (!slot) {
        errors.push({
          order,
          subject: sub,
          message: "Slot is completely empty. Please add question text or diagram.",
        });
        continue;
      }

      if (!slot.questionText.trim() && !slot.questionImageUrl) {
        errors.push({
          order,
          subject: sub,
          message: "Question has neither text nor an uploaded image.",
        });
        continue;
      }

      if (slot.questionType === "MCQ_SINGLE" || slot.questionType === "MCQ_MULTIPLE") {
        const hasOptions = slot.options && slot.options.length >= 2;
        if (!hasOptions) {
          errors.push({ order, subject: sub, message: "MCQ must have at least 2 options." });
        }
        const hasCorrect = slot.options?.some((o) => o.isCorrect);
        if (!hasCorrect) {
          errors.push({ order, subject: sub, message: "No correct answer option designated." });
        }
      } else if (slot.questionType === "NUMERICAL") {
        if (
          slot.correctNumericalValue === undefined ||
          slot.correctNumericalValue === null ||
          String(slot.correctNumericalValue).trim() === ""
        ) {
          errors.push({
            order,
            subject: sub,
            message: "Correct numerical answer value is missing.",
          });
        }
      }
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      setShowValidationModal(true);
      setIsPublishing(false);
      return;
    }

    // All questions valid -> Execute Publish in Supabase
    try {
      const res = await fetch("/api/admin/tests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: testId, status: "published" }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Test "${test.title}" is now PUBLISHED and live for student assignments!`);
        setTest((prev: any) => ({ ...prev, status: "published", is_published: true }));
        if (onPublishSuccess) onPublishSuccess();
      } else {
        setErrorMessage(data.error || "Failed to publish test.");
      }
    } catch {
      setErrorMessage("Failed to publish test due to network error.");
    } finally {
      setIsPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <RefreshCw className="w-8 h-8 text-[#173F7A] animate-spin" />
        <h2 className="text-lg font-bold font-display text-[#173F7A]">
          Loading Question Paper Builder...
        </h2>
        <p className="text-xs text-slate-500">
          Fetching exam structure and questions from Supabase.
        </p>
      </div>
    );
  }

  // Active Subject Range
  const activeRange = subjectRanges[activeSubject] || { start: 1, end: 25, count: 25 };
  const activeSubjectSlots: number[] = [];
  for (let i = activeRange.start; i <= activeRange.end; i++) {
    activeSubjectSlots.push(i);
  }

  // Completed count in active subject
  const activeSubjectCompletedCount = activeSubjectSlots.filter(
    (order) => getSlotStatus(order) === "saved"
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans select-none">
      {/* 1. TOP HEADER (NTA Exam Inspired) */}
      <header className="bg-[#173F7A] text-white px-4 py-2.5 shadow-md flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5 text-xs font-semibold"
            title="Back to Tests & Question Bank"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Exit Editor</span>
          </button>

          <div className="border-l border-white/20 pl-3">
            <div className="flex items-center gap-2">
              <span
                className={`px-2 py-0.2 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  test?.exam_type === "JEE"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-emerald-400 text-slate-950"
                }`}
              >
                {test?.exam_type} Format
              </span>
              <h1 className="font-bold text-sm sm:text-base leading-tight font-display text-white line-clamp-1">
                {test?.title}
              </h1>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-[#E5CBA9] mt-0.5">
              <span>{totalQuestions} Questions</span>
              <span>•</span>
              <span>{test?.total_marks} Marks</span>
              <span>•</span>
              <span>{test?.duration_minutes} Minutes</span>
              <span>•</span>
              <span className="font-semibold capitalize">Status: {test?.status}</span>
            </div>
          </div>
        </div>

        {/* Global Save Status & Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Status pill */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 border border-white/15">
            {globalStatus === "saving" ? (
              <>
                <RefreshCw className="w-3 h-3 text-amber-300 animate-spin" />
                <span className="text-amber-200">Saving...</span>
              </>
            ) : globalStatus === "saved" ? (
              <>
                <Check className="w-3 h-3 text-emerald-300 stroke-[3]" />
                <span className="text-emerald-200">All Saved</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-amber-200">Unsaved edits</span>
              </>
            )}
          </div>

          {/* Live Preview Button */}
          <button
            type="button"
            onClick={() => {
              setPreviewSlotOrder(currentSlotOrder);
              setShowPreviewModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition-colors shadow-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview Test</span>
          </button>

          {/* Save Current Slot */}
          <button
            type="button"
            onClick={() => saveSlotToServer(currentSlotOrder, currentSlot, true)}
            disabled={savingSlot}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#E5CBA9] hover:bg-[#D4B892] text-[#173F7A] font-bold text-xs transition-colors shadow-xs disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Question</span>
          </button>

          {/* Publish Test Button */}
          <button
            type="button"
            onClick={handleValidateAndPublish}
            disabled={isPublishing}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-bold text-xs shadow-md transition-all ${
              test?.status === "published"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{test?.status === "published" ? "Re-validate & Publish" : "Publish Test"}</span>
          </button>
        </div>
      </header>

      {/* 2. SUBJECT NAVIGATION BAR */}
      <div className="bg-[#FFFDF9] border-b border-slate-200 px-4 py-2 flex items-center justify-between gap-4 overflow-x-auto shrink-0 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-1 hidden sm:inline">
            Subjects:
          </span>
          {subjectList.map((sub) => {
            const range = subjectRanges[sub];
            const isActive = activeSubject === sub;
            let completedInSub = 0;
            if (range) {
              for (let i = range.start; i <= range.end; i++) {
                if (getSlotStatus(i) === "saved") completedInSub++;
              }
            }

            return (
              <button
                key={sub}
                onClick={() => {
                  setActiveSubject(sub);
                  if (range) {
                    navigateToSlot(range.start);
                  }
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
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
                  {range ? `Q${range.start}–Q${range.end}` : ""} • {completedInSub}/
                  {range ? range.count : 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Question Counter Pill */}
        <div className="flex items-center gap-3 text-xs shrink-0">
          <span className="text-slate-500 font-medium">
            Active:{" "}
            <strong className="text-[#173F7A]">
              Question #{currentSlotOrder} of {totalQuestions}
            </strong>
          </span>
        </div>
      </div>

      {/* Notifications Banner */}
      {errorMessage && (
        <div className="bg-rose-50 border-b border-rose-200 text-rose-700 px-4 py-2 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="bg-emerald-50 border-b border-emerald-200 text-emerald-700 px-4 py-2 text-xs font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 3. MAIN EDITOR WORKSPACE (Three Parts: Question Area + Palette) */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden relative">
        {/* Left/Center: Question Editor Canvas */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-white p-4 sm:p-6 lg:border-r border-slate-200">
          <div className="max-w-4xl w-full mx-auto space-y-6">
            {/* Question Header & Type Configuration */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-[#173F7A] text-white font-mono font-bold text-base flex items-center justify-center shadow-sm">
                  {currentSlotOrder}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    Question #{currentSlotOrder} • {currentSlot.subject}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Configured for {test?.exam_type} CBT exam format
                  </p>
                </div>
              </div>

              {/* Question Type Selector */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-600">Type:</span>
                  <select
                    value={currentSlot.questionType}
                    onChange={(e) =>
                      updateCurrentSlot({
                        questionType: e.target.value as EditorQuestionType,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#173F7A] focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="MCQ_SINGLE">Single Correct MCQ</option>
                    {test?.exam_type === "JEE" && (
                      <option value="MCQ_MULTIPLE">Multiple Correct MCQ</option>
                    )}
                    <option value="NUMERICAL">Numerical Answer</option>
                  </select>
                </div>

                {/* Chapter input */}
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-600">Chapter:</span>
                  <input
                    type="text"
                    value={currentSlot.chapter}
                    onChange={(e) => updateCurrentSlot({ chapter: e.target.value })}
                    placeholder="e.g. Laws of Motion"
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 w-36 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>

                {/* Marking Configuration */}
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                    <span className="text-emerald-700 font-bold">+</span>
                    <input
                      type="number"
                      step="0.5"
                      value={currentSlot.positiveMarks}
                      onChange={(e) =>
                        updateCurrentSlot({ positiveMarks: parseFloat(e.target.value) || 4 })
                      }
                      className="w-10 bg-transparent text-emerald-800 font-bold text-center focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                    <span className="text-rose-700 font-bold">-</span>
                    <input
                      type="number"
                      step="0.5"
                      value={currentSlot.negativeMarks}
                      onChange={(e) =>
                        updateCurrentSlot({ negativeMarks: parseFloat(e.target.value) || 1 })
                      }
                      className="w-10 bg-transparent text-rose-800 font-bold text-center focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* A. QUESTION TEXT & QUESTION IMAGE */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Question Statement / Problem Text
                </label>
                <span className="text-[11px] text-slate-500">
                  Supports mathematical expressions and symbols
                </span>
              </div>

              <textarea
                ref={questionInputRef}
                rows={3}
                value={currentSlot.questionText}
                onChange={(e) => updateCurrentSlot({ questionText: e.target.value })}
                onKeyDown={handleQuestionKeyDown}
                placeholder="Type question content here (e.g. In a photoelectric effect experiment, when light of wavelength λ is incident...)"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent leading-relaxed"
              />

              {/* Upload Question Diagram */}
              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                {currentSlot.questionImageUrl ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 pb-2 border-b border-slate-200">
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <Check className="w-4 h-4" />
                        Question Diagram Attached
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Replace</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) =>
                              handleFileSelected(e, "question", "Crop & Enhance Question Diagram")
                            }
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            setCropModalData({
                              imageSrc: currentSlot.questionImageUrl!,
                              target: "question",
                              title: "Adjust Question Diagram",
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                        >
                          <Scissors className="w-3.5 h-3.5" />
                          <span>Crop/Adjust</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => updateCurrentSlot({ questionImageUrl: null })}
                          className="p-1 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Remove Image"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="relative p-2 bg-white rounded-xl border border-slate-200 max-h-72 flex items-center justify-center overflow-hidden">
                      <img
                        src={currentSlot.questionImageUrl}
                        alt="Question Diagram"
                        className="max-h-64 object-contain rounded-lg cursor-zoom-in"
                        onClick={() => setZoomedImage(currentSlot.questionImageUrl || null)}
                      />
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center py-4 cursor-pointer">
                    <div className="w-10 h-10 rounded-2xl bg-[#173F7A]/10 text-[#173F7A] flex items-center justify-center mb-2">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-[#173F7A]">
                      Upload Question Diagram or Scanned Image
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Supports PNG, JPG, JPEG, WEBP up to 5MB. Built-in cropper ensures sharp contrast.
                    </p>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileSelected(e, "question", "Crop & Enhance Question Diagram")
                      }
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* B. OPTIONS AREA (for Single or Multiple Correct MCQs) */}
            {(currentSlot.questionType === "MCQ_SINGLE" ||
              currentSlot.questionType === "MCQ_MULTIPLE") && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Answer Options ({currentSlot.options.length} options)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {currentSlot.questionType === "MCQ_SINGLE"
                        ? "Select the single correct option."
                        : "Select one or more correct options."} Each option supports text OR diagram.
                    </p>
                  </div>

                  {currentSlot.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextLetter = String.fromCharCode(65 + currentSlot.options.length);
                        updateCurrentSlot({
                          options: [
                            ...currentSlot.options,
                            { letter: nextLetter, text: "", imageUrl: null, isCorrect: false },
                          ],
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {currentSlot.options.map((opt, optIdx) => (
                    <div
                      key={opt.letter}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        opt.isCorrect
                          ? "bg-emerald-500/5 border-emerald-500/50 ring-1 ring-emerald-500/20"
                          : "bg-slate-50/50 border-slate-200"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Option Letter & Correct Selector */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const newOpts = currentSlot.options.map((o, idx) => {
                                if (currentSlot.questionType === "MCQ_SINGLE") {
                                  return { ...o, isCorrect: idx === optIdx };
                                } else {
                                  return idx === optIdx ? { ...o, isCorrect: !o.isCorrect } : o;
                                }
                              });
                              updateCurrentSlot({ options: newOpts });
                            }}
                            className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center transition-all ${
                              opt.isCorrect
                                ? "bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400"
                                : "bg-white border border-slate-300 text-slate-700 hover:border-slate-400"
                            }`}
                            title={opt.isCorrect ? "Correct Option" : "Click to mark as correct"}
                          >
                            {opt.letter}
                          </button>

                          <span
                            className={`text-xs font-bold cursor-pointer ${
                              opt.isCorrect ? "text-emerald-700" : "text-slate-600"
                            }`}
                            onClick={() => {
                              const newOpts = currentSlot.options.map((o, idx) => {
                                if (currentSlot.questionType === "MCQ_SINGLE") {
                                  return { ...o, isCorrect: idx === optIdx };
                                } else {
                                  return idx === optIdx ? { ...o, isCorrect: !o.isCorrect } : o;
                                }
                              });
                              updateCurrentSlot({ options: newOpts });
                            }}
                          >
                            {opt.isCorrect ? "✓ Correct Answer" : "Mark as Correct"}
                          </span>
                        </div>

                        {/* Text / Image Input Controls */}
                        <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            ref={(el) => {
                              optionInputRefs.current[optIdx] = el;
                            }}
                            type="text"
                            value={opt.text}
                            onChange={(e) => {
                              const newOpts = [...currentSlot.options];
                              newOpts[optIdx] = { ...newOpts[optIdx], text: e.target.value };
                              updateCurrentSlot({ options: newOpts });
                            }}
                            onKeyDown={(e) => handleOptionKeyDown(optIdx, e)}
                            placeholder={`Option ${opt.letter} text or formula...`}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                          />

                          {/* Upload Diagram for this option */}
                          <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0">
                            <ImageIcon className="w-3.5 h-3.5 text-[#173F7A]" />
                            <span>{opt.imageUrl ? "Change Diagram" : "Upload Diagram"}</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={(e) =>
                                handleFileSelected(
                                  e,
                                  optIdx,
                                  `Crop Option ${opt.letter} Diagram`
                                )
                              }
                              className="hidden"
                            />
                          </label>

                          {/* Remove option button if > 2 */}
                          {currentSlot.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const newOpts = currentSlot.options.filter((_, i) => i !== optIdx);
                                updateCurrentSlot({ options: newOpts });
                              }}
                              className="p-2 text-slate-400 hover:text-rose-600 rounded-lg"
                              title="Delete this option"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Option Image Preview if attached */}
                      {opt.imageUrl && (
                        <div className="mt-3 pl-10 flex items-center gap-3">
                          <div className="p-1 rounded-xl border border-slate-200 bg-white max-h-24">
                            <img
                              src={opt.imageUrl}
                              alt={`Option ${opt.letter} Diagram`}
                              className="max-h-20 object-contain rounded-lg cursor-zoom-in"
                              onClick={() => setZoomedImage(opt.imageUrl || null)}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setCropModalData({
                                  imageSrc: opt.imageUrl!,
                                  target: optIdx,
                                  title: `Adjust Option ${opt.letter} Diagram`,
                                })
                              }
                              className="p-1 rounded-lg text-slate-600 hover:bg-slate-200 text-xs"
                              title="Crop/Adjust"
                            >
                              <Scissors className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const newOpts = [...currentSlot.options];
                                newOpts[optIdx] = { ...newOpts[optIdx], imageUrl: null };
                                updateCurrentSlot({ options: newOpts });
                              }}
                              className="p-1 rounded-lg text-rose-600 hover:bg-rose-100 text-xs"
                              title="Remove Option Image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* C. NUMERICAL ANSWER INPUT (for Numerical Type) */}
            {currentSlot.questionType === "NUMERICAL" && (
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Numerical Correct Answer Configuration
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Enter the exact integer or decimal value. Tolerance accounts for minor rounding differences.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correct Numerical Value *
                    </label>
                    <input
                      ref={numericalInputRef}
                      type="number"
                      step="any"
                      placeholder="e.g. 24 or 3.14"
                      value={currentSlot.correctNumericalValue ?? ""}
                      onChange={(e) =>
                        updateCurrentSlot({ correctNumericalValue: e.target.value })
                      }
                      onKeyDown={handleNumericalKeyDown}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-base font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Numerical Tolerance (±)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={currentSlot.numericalTolerance ?? 0}
                      onChange={(e) =>
                        updateCurrentSlot({
                          numericalTolerance: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-300 font-mono text-base text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* D. DETAILED SOLUTION & STEP-BY-STEP EXPLANATION */}
            <div className="space-y-4 pt-4 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Detailed Solution &amp; Step-by-Step Explanation
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Displayed to students after examination submission. Supports written steps and diagrams.
                  </p>
                </div>
              </div>

              <textarea
                ref={solutionInputRef}
                rows={3}
                value={currentSlot.solutionText}
                onChange={(e) => updateCurrentSlot({ solutionText: e.target.value })}
                onKeyDown={handleSolutionKeyDown}
                placeholder="Write detailed solution steps, derivation, key formula, and final reasoning..."
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#173F7A] leading-relaxed"
              />

              {/* Solution Image Upload */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50">
                {currentSlot.solutionImageUrl ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span className="text-emerald-700 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Solution Diagram Attached
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCropModalData({
                              imageSrc: currentSlot.solutionImageUrl!,
                              target: "solution",
                              title: "Adjust Solution Diagram",
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs"
                        >
                          Crop/Adjust
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCurrentSlot({ solutionImageUrl: null })}
                          className="text-rose-600 hover:bg-rose-50 p-1 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <img
                      src={currentSlot.solutionImageUrl}
                      alt="Solution Diagram"
                      className="max-h-48 object-contain rounded-lg border border-slate-200 bg-white mx-auto cursor-zoom-in"
                      onClick={() => setZoomedImage(currentSlot.solutionImageUrl || null)}
                    />
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 py-2 cursor-pointer text-xs font-bold text-[#173F7A]">
                    <Upload className="w-4 h-4" />
                    <span>Upload Solution Diagram / Handwritten Steps Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileSelected(e, "solution", "Crop Solution Diagram")
                      }
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* E. QUESTION BOTTOM CONTROLS */}
            <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentSlotOrder === 1}
                  onClick={() => navigateToSlot(currentSlotOrder - 1)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  disabled={currentSlotOrder === totalQuestions}
                  onClick={() => navigateToSlot(currentSlotOrder + 1)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearSlot}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 font-bold text-xs transition-colors"
                >
                  Clear Question
                </button>

                <button
                  type="button"
                  onClick={handleSaveAndNext}
                  disabled={savingSlot}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>{currentSlotOrder === totalQuestions ? "Save Question" : "Save & Next"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Dynamic Question Palette */}
        <div className="w-full lg:w-80 bg-[#FFFDF9] border-t lg:border-t-0 border-slate-200 flex flex-col shrink-0">
          {/* Palette Legend */}
          <div className="p-4 border-b border-slate-200 bg-slate-50/50">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Question Palette
              </h3>
              <span className="text-[11px] font-semibold text-slate-500">
                {activeSubject}: {activeSubjectCompletedCount}/{activeSubjectSlots.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-emerald-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  ✓
                </span>
                <span>Saved &amp; Complete</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-amber-100 border border-amber-300 text-amber-800 font-bold text-[10px] flex items-center justify-center shrink-0">
                  !
                </span>
                <span>Incomplete</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-white border border-slate-300 text-slate-600 font-bold text-[10px] flex items-center justify-center shrink-0">
                  -
                </span>
                <span>Empty Slot</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-md bg-[#173F7A] text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                  •
                </span>
                <span>Active Editing</span>
              </div>
            </div>
          </div>

          {/* Question Slots Grid for Active Subject */}
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                {activeSubject} (Q{activeRange.start}–Q{activeRange.end})
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeSubjectSlots.map((order) => {
                const status = getSlotStatus(order);
                const isCurrent = order === currentSlotOrder;
                const slot = slots[order];
                const hasImage = Boolean(slot?.questionImageUrl);

                let btnClass = "bg-white border-slate-300 text-slate-700 hover:bg-slate-50";

                if (status === "saved") {
                  btnClass = "bg-emerald-600 border-emerald-600 text-white shadow-xs";
                } else if (status === "incomplete") {
                  btnClass = "bg-amber-100 border-amber-300 text-amber-900";
                }

                return (
                  <button
                    key={order}
                    type="button"
                    onClick={() => navigateToSlot(order)}
                    className={`h-9 rounded-lg font-bold text-xs flex items-center justify-center border transition-all relative ${btnClass} ${
                      isCurrent
                        ? "ring-2 ring-offset-1 ring-[#173F7A] scale-105 shadow-sm font-black"
                        : ""
                    }`}
                  >
                    {order}
                    {hasImage && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 absolute top-1 right-1" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Publish Action */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-2">
            <button
              type="button"
              onClick={handleValidateAndPublish}
              disabled={isPublishing}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs tracking-wider uppercase shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Validate &amp; Publish</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. IMAGE CROP / ADJUST MODAL */}
      {cropModalData && (
        <ImageCropModal
          imageSrc={cropModalData.imageSrc}
          title={cropModalData.title}
          onConfirm={async (file) => {
            await uploadImageFile(file, cropModalData.target);
          }}
          onCancel={() => setCropModalData(null)}
        />
      )}

      {/* 5. PUBLISH VALIDATION REPORT MODAL */}
      {showValidationModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gradient-to-r from-rose-600 to-rose-700 p-5 text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200">
                  Validation Failed
                </span>
                <h2 className="text-lg font-bold font-display text-white">
                  Cannot Publish Test: {validationErrors.length} Incomplete Slots
                </h2>
              </div>
              <button
                onClick={() => setShowValidationModal(false)}
                className="p-1 rounded-full hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <p className="text-xs text-slate-600">
                To guarantee student examination integrity, all {totalQuestions} questions must be fully authored before publishing. Click any error below to open that question slot immediately:
              </p>

              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {validationErrors.map((err, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setShowValidationModal(false);
                      navigateToSlot(err.order);
                    }}
                    className="p-3 rounded-xl bg-rose-50 hover:bg-rose-100/70 border border-rose-200 text-xs flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                        Q#{err.order}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {err.subject}: {err.message}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-[#173F7A] hover:underline">
                      Edit Slot →
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setShowValidationModal(false)}
                className="px-5 py-2 rounded-xl bg-[#173F7A] text-white font-bold text-xs"
              >
                Return to Editor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. ADMIN TEST PREVIEW MODAL (Full CBT Student Experience) */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 bg-[#F8FAFC] flex flex-col animate-fadeIn select-none">
          {/* Preview Banner */}
          <div className="bg-[#173F7A] text-white px-4 py-2 flex items-center justify-between shadow-md shrink-0">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E5CBA9] text-[#173F7A] font-bold text-xs uppercase">
                Admin CBT Preview
              </span>
              <h2 className="font-bold text-sm text-white">{test?.title}</h2>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-[#E5CBA9] cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewShowAnswers}
                  onChange={(e) => setPreviewShowAnswers(e.target.checked)}
                  className="rounded accent-[#E5CBA9]"
                />
                <span>Reveal Correct Answers &amp; Solutions</span>
              </label>

              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs"
              >
                <X className="w-4 h-4" />
                <span>Exit Preview</span>
              </button>
            </div>
          </div>

          {/* Preview Question Area */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            <div className="flex-1 overflow-y-auto p-6 bg-white">
              {(() => {
                const pSlot = slots[previewSlotOrder];
                if (!pSlot || (!pSlot.questionText && !pSlot.questionImageUrl)) {
                  return (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 text-sm">
                      <FileQuestion className="w-10 h-10 mb-2 opacity-40" />
                      Question #{previewSlotOrder} is currently unauthored.
                    </div>
                  );
                }

                return (
                  <div className="max-w-3xl mx-auto space-y-6">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-md bg-[#173F7A]/10 text-[#173F7A] font-bold text-xs">
                          Question {previewSlotOrder} of {totalQuestions}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {pSlot.subject} {pSlot.chapter ? `• ${pSlot.chapter}` : ""}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                        +{pSlot.positiveMarks} / -{pSlot.negativeMarks} Marks
                      </div>
                    </div>

                    {/* Question Content */}
                    {pSlot.questionText && (
                      <p className="text-slate-800 text-base font-medium whitespace-pre-line leading-relaxed">
                        {pSlot.questionText}
                      </p>
                    )}

                    {pSlot.questionImageUrl && (
                      <div className="my-4 p-2 bg-slate-50 rounded-xl border border-slate-200 max-w-xl">
                        <img
                          src={pSlot.questionImageUrl}
                          alt="Question Diagram"
                          className="max-h-72 object-contain mx-auto rounded"
                        />
                      </div>
                    )}

                    {/* Options */}
                    {(pSlot.questionType === "MCQ_SINGLE" ||
                      pSlot.questionType === "MCQ_MULTIPLE") && (
                      <div className="space-y-3 pt-4 border-t border-slate-100">
                        {pSlot.options.map((opt) => (
                          <div
                            key={opt.letter}
                            className={`p-3.5 rounded-xl border flex items-start gap-3 ${
                              previewShowAnswers && opt.isCorrect
                                ? "bg-emerald-50 border-emerald-500 font-bold text-emerald-800"
                                : "bg-white border-slate-200 text-slate-800"
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center shrink-0 ${
                                previewShowAnswers && opt.isCorrect
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-100 text-slate-700"
                              }`}
                            >
                              {opt.letter}
                            </span>
                            <div className="flex-1 space-y-2">
                              {opt.text && <p className="text-sm">{opt.text}</p>}
                              {opt.imageUrl && (
                                <img
                                  src={opt.imageUrl}
                                  alt={`Option ${opt.letter}`}
                                  className="max-h-36 object-contain rounded border border-slate-200"
                                />
                              )}
                            </div>
                            {previewShowAnswers && opt.isCorrect && (
                              <span className="text-xs font-bold text-emerald-600">✓ Correct</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Numerical */}
                    {pSlot.questionType === "NUMERICAL" && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <p className="text-xs font-bold text-slate-700">Numerical Input Mode</p>
                        {previewShowAnswers && (
                          <p className="text-xs font-mono font-bold text-emerald-700">
                            Correct Value: {pSlot.correctNumericalValue} (±{pSlot.numericalTolerance})
                          </p>
                        )}
                      </div>
                    )}

                    {/* Solution in preview */}
                    {previewShowAnswers && (pSlot.solutionText || pSlot.solutionImageUrl) && (
                      <div className="mt-6 p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs space-y-2">
                        <strong className="text-blue-900 block font-bold text-sm">
                          Detailed Solution:
                        </strong>
                        {pSlot.solutionText && (
                          <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                            {pSlot.solutionText}
                          </p>
                        )}
                        {pSlot.solutionImageUrl && (
                          <img
                            src={pSlot.solutionImageUrl}
                            alt="Solution Diagram"
                            className="max-h-60 object-contain rounded border border-blue-200 bg-white"
                          />
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Preview Palette */}
            <div className="w-72 bg-slate-50 border-l border-slate-200 p-4 overflow-y-auto">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                Question Palette
              </h3>
              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: totalQuestions }, (_, i) => i + 1).map((order) => {
                  const hasSlot = Boolean(slots[order]);
                  const isCur = order === previewSlotOrder;
                  return (
                    <button
                      key={order}
                      onClick={() => setPreviewSlotOrder(order)}
                      className={`h-9 rounded-lg font-bold text-xs border ${
                        isCur
                          ? "ring-2 ring-[#173F7A] bg-[#173F7A] text-white"
                          : hasSlot
                          ? "bg-white text-slate-700 border-slate-300"
                          : "bg-slate-100 text-slate-400 border-dashed border-slate-300"
                      }`}
                    >
                      {order}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. FULLSCREEN DIAGRAM ZOOM MODAL */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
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
    </div>
  );
}
