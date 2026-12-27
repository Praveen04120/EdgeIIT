"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import QuestionPaperEditor from "./QuestionPaperEditor";
import AitsManagement from "./AitsManagement";
import TestManagerPasswordModal from "./TestManagerPasswordModal";
import {
  FileQuestion,
  FolderPlus,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Archive,
  RefreshCw,
  Folder,
  Layers,
  Clock,
  Award,
  Upload,
  Image as ImageIcon,
  Check,
  Send,
  Eye,
  Trash2,
  AlertTriangle,
  AlertOctagon,
  GraduationCap,
  Users,
  Share2,
  Pencil,
  X,
  ArrowLeftRight,
  Shuffle,
  Shield,
} from "lucide-react";

interface TestFolder {
  id: string;
  name: string;
  description?: string;
  exam_category: string;
  test_count: number;
}

interface TestItem {
  id: string;
  folder_id?: string;
  title: string;
  description?: string;
  instructions?: string;
  exam_type: "JEE" | "NEET";
  duration_minutes: number;
  total_marks: number;
  default_positive_marks: number;
  default_negative_marks: number;
  status: "draft" | "published" | "archived";
  is_published: boolean;
  question_count: number;
  assignment_count?: number;
  attempt_count?: number;
  created_at: string;
  folder_ids?: string[];
  folders?: Array<{ id: string; name: string; exam_category?: string }>;
  test_folders?: { id: string; name: string };
}

interface QuestionOption {
  id?: string;
  letter: string;
  text: string;
  imageUrl?: string;
  isCorrect: boolean;
}

interface QuestionItem {
  id: string;
  subject: string;
  chapter: string;
  question_type: "MCQ_SINGLE" | "MCQ_MULTIPLE" | "NUMERICAL";
  question_text?: string;
  question_image_url?: string;
  correct_numerical_value?: number;
  numerical_tolerance?: number;
  detailed_solution_text?: string;
  detailed_solution_image_url?: string;
  difficulty_level: string;
  is_active: boolean;
  question_options?: {
    id: string;
    option_letter: string;
    option_text?: string;
    option_image_url?: string;
    is_correct: boolean;
  }[];
}

interface TestAssignmentItem {
  id: string;
  assignment_type: "FOLDER" | "TEST";
  target_type: "BATCH" | "STUDENT";
  status: "active" | "revoked";
  assigned_at: string;
  tests?: { title: string; exam_type: string };
  test_folders?: { name: string };
  batches?: { name: string };
  students?: { full_name: string; student_id: string };
}

interface BatchOption {
  id: string;
  name: string;
}

interface StudentOption {
  id: string;
  student_id: string;
  full_name: string;
}

interface TestsManagementProps {
  role?: "super_admin" | "test_manager";
}

export default function TestsManagement({ role = "super_admin" }: TestsManagementProps) {
  const searchParams = useSearchParams();
  const initialSectionMode = searchParams?.get("tab") === "aits" ? "aits" : "regular";
  const initialTab = searchParams?.get("tab") === "bank" ? "bank" : "tests";
  const [sectionMode, setSectionMode] = useState<"regular" | "aits">(initialSectionMode);
  const [activeTab, setActiveTab] = useState<"tests" | "bank" | "folders" | "assignments">(initialTab);
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [showTmPasswordModal, setShowTmPasswordModal] = useState(false);
  const [activeFolderFilter, setActiveFolderFilter] = useState<TestFolder | null>(null);
  const [tests, setTests] = useState<TestItem[]>([]);
  const [folders, setFolders] = useState<TestFolder[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [assignments, setAssignments] = useState<TestAssignmentItem[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExam, setSelectedExam] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Modals
  const [showTestModal, setShowTestModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTestForQuestions, setSelectedTestForQuestions] = useState<TestItem | null>(null);
  const [viewQuestionsModal, setViewQuestionsModal] = useState(false);
  const [testQuestionsList, setTestQuestionsList] = useState<any[]>([]);

  // Two-Step Deletion State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    targetType: "test" | "folder";
    id: string;
    title: string;
    folderName?: string;
    assignmentCount?: number;
    attemptCount?: number;
    questionCount?: number;
    testCount?: number;
    isDeleting: boolean;
    error: string | null;
  }>({
    isOpen: false,
    step: 1,
    targetType: "test",
    id: "",
    title: "",
    testCount: 0,
    isDeleting: false,
    error: null,
  });

  // Edit Test / Section Name & Duration Modal State (Part 5)
  const [editTitleModal, setEditTitleModal] = useState<{
    isOpen: boolean;
    testId: string;
    currentTitle: string;
    newTitle: string;
    currentDurationMinutes: number;
    newDurationMinutes: number;
    isSaving: boolean;
    error: string | null;
  }>({
    isOpen: false,
    testId: "",
    currentTitle: "",
    newTitle: "",
    currentDurationMinutes: 180,
    newDurationMinutes: 180,
    isSaving: false,
    error: null,
  });

  // Server-side Question Bank Pagination & Filter State (Part 4)
  const [bankPage, setBankPage] = useState(1);
  const bankPageSize = 50;
  const [bankTotalCount, setBankTotalCount] = useState(0);
  const [bankTotalAllCount, setBankTotalAllCount] = useState(0);
  const [bankTotalPages, setBankTotalPages] = useState(1);
  const [bankSort, setBankSort] = useState<"newest" | "oldest" | "subject">("newest");
  const [bankTypeFilter, setBankTypeFilter] = useState<string>("all");
  const [bankLoading, setBankLoading] = useState(false);

  // Share / Manage Folders Modal State
  const [manageFoldersModal, setManageFoldersModal] = useState<{
    isOpen: boolean;
    testId: string;
    testTitle: string;
    selectedFolderIds: string[];
    availableFolders: Array<{ id: string; name: string; exam_category?: string }>;
    isLoading: boolean;
    isSaving: boolean;
    error: string | null;
  }>({
    isOpen: false,
    testId: "",
    testTitle: "",
    selectedFolderIds: [],
    availableFolders: [],
    isLoading: false,
    isSaving: false,
    error: null,
  });

  // Reshuffle Section / Questions Modal State
  const [reshuffleModal, setReshuffleModal] = useState<{
    isOpen: boolean;
    test: TestItem | null;
    mode: "sections" | "questions";
    subject1: string;
    subject2: string;
    availableSubjects: Array<{ name: string; questionCount: number }>;
    availableQuestionOrders: number[];
    questionPairs: Array<{ id: string; from: number | ""; to: number | "" }>;
    isLoadingDetails: boolean;
    isProcessing: boolean;
    hasActiveAttempts: boolean;
    activeAttemptsCount: number;
    error: string | null;
    successResult: {
      message: string;
      details?: any;
    } | null;
  }>({
    isOpen: false,
    test: null,
    mode: "sections",
    subject1: "",
    subject2: "",
    availableSubjects: [],
    availableQuestionOrders: [],
    questionPairs: [{ id: "pair-1", from: "", to: "" }],
    isLoadingDetails: false,
    isProcessing: false,
    hasActiveAttempts: false,
    activeAttemptsCount: 0,
    error: null,
    successResult: null,
  });

  // Test form
  const [testForm, setTestForm] = useState({
    title: "",
    folderId: "",
    examType: "JEE",
    durationMinutes: 180,
    totalMarks: 300,
    positiveMarks: 4.0,
    negativeMarks: 1.0,
    description: "",
    instructions: "Standard NTA marking scheme applies. Negative marking for incorrect MCQs.",
  });

  // Folder form
  const [folderForm, setFolderForm] = useState({
    name: "",
    examCategory: "JEE",
    description: "",
  });

  // Question form
  const [questionForm, setQuestionForm] = useState({
    subject: "Physics",
    chapter: "",
    questionType: "MCQ_SINGLE" as "MCQ_SINGLE" | "NUMERICAL",
    questionText: "",
    questionImageUrl: "",
    difficultyLevel: "medium",
    correctNumericalValue: "",
    numericalTolerance: "0",
    solutionText: "",
    solutionImageUrl: "",
    targetTestId: "",
    options: [
      { letter: "A", text: "", imageUrl: "", isCorrect: true },
      { letter: "B", text: "", imageUrl: "", isCorrect: false },
      { letter: "C", text: "", imageUrl: "", isCorrect: false },
      { letter: "D", text: "", imageUrl: "", isCorrect: false },
    ],
  });

  // Assignment form
  const [assignForm, setAssignForm] = useState({
    assignmentType: "TEST" as "FOLDER" | "TEST",
    targetType: "BATCH" as "BATCH" | "STUDENT",
    testId: "",
    folderId: "",
    batchId: "",
    studentIds: [] as string[],
    notes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const fetchQuestionBankPage = useCallback(
    async (opts?: { page?: number; search?: string; subject?: string; sort?: string; questionType?: string }) => {
      setBankLoading(true);
      try {
        const targetPage = opts?.page ?? bankPage;
        const targetSearch = opts?.search ?? searchQuery;
        const targetSubject = opts?.subject ?? selectedSubject;
        const targetSort = opts?.sort ?? bankSort;
        const targetType = opts?.questionType ?? bankTypeFilter;

        const params = new URLSearchParams();
        params.set("page", String(targetPage));
        params.set("pageSize", String(bankPageSize));
        params.set("sort", targetSort);
        if (targetSubject && targetSubject !== "all") params.set("subject", targetSubject);
        if (targetType && targetType !== "all") params.set("question_type", targetType);
        if (targetSearch.trim()) params.set("search", targetSearch.trim());

        const qRes = await fetch(`/api/admin/questions?${params.toString()}`);
        const qData = await qRes.json();
        if (qData.success) {
          setQuestions(qData.questions || []);
          setBankTotalCount(qData.pagination?.totalCount ?? qData.totalCount ?? (qData.questions?.length || 0));
          setBankTotalAllCount(qData.totalBankCount ?? qData.pagination?.totalBankCount ?? (qData.questions?.length || 0));
          setBankTotalPages(qData.pagination?.totalPages ?? 1);
        }
      } catch {
        setError("Failed to fetch Question Bank page from server");
      } finally {
        setBankLoading(false);
      }
    },
    [bankPage, bankPageSize, searchQuery, selectedSubject, bankSort, bankTypeFilter]
  );

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const qParams = new URLSearchParams({
        page: "1",
        pageSize: String(bankPageSize),
        sort: "newest",
      });

      if (role === "test_manager") {
        const [tRes, fRes, qRes] = await Promise.all([
          fetch("/api/admin/tests"),
          fetch("/api/admin/tests/folders"),
          fetch(`/api/admin/questions?${qParams.toString()}`),
        ]);

        const tData = await tRes.json();
        const fData = await fRes.json();
        const qData = await qRes.json();

        if (tData.success) setTests(tData.tests);
        if (fData.success) setFolders(fData.folders);
        if (qData.success) {
          setQuestions(qData.questions || []);
          setBankTotalCount(qData.pagination?.totalCount ?? qData.totalCount ?? (qData.questions?.length || 0));
          setBankTotalAllCount(qData.totalBankCount ?? qData.pagination?.totalBankCount ?? (qData.questions?.length || 0));
          setBankTotalPages(qData.pagination?.totalPages ?? 1);
        }
      } else {
        const [tRes, fRes, qRes, aRes, bRes, sRes] = await Promise.all([
          fetch("/api/admin/tests"),
          fetch("/api/admin/tests/folders"),
          fetch(`/api/admin/questions?${qParams.toString()}`),
          fetch("/api/admin/tests/assignments"),
          fetch("/api/admin/batches"),
          fetch("/api/admin/students?limit=200"),
        ]);

        const tData = await tRes.json();
        const fData = await fRes.json();
        const qData = await qRes.json();
        const aData = await aRes.json();
        const bData = await bRes.json();
        const sData = await sRes.json();

        if (tData.success) setTests(tData.tests);
        if (fData.success) setFolders(fData.folders);
        if (qData.success) {
          setQuestions(qData.questions || []);
          setBankTotalCount(qData.pagination?.totalCount ?? qData.totalCount ?? (qData.questions?.length || 0));
          setBankTotalAllCount(qData.totalBankCount ?? qData.pagination?.totalBankCount ?? (qData.questions?.length || 0));
          setBankTotalPages(qData.pagination?.totalPages ?? 1);
        }
        if (aData.success) setAssignments(aData.assignments);
        if (bData.success) setBatches(bData.batches);
        if (sData.success) setStudents(sData.students);
      }
    } catch {
      setError("Failed to fetch test data from server");
    } finally {
      setIsLoading(false);
    }
  }, [role, bankPageSize]);

  // Refetch Question Bank page cleanly when bank filters/page change while on bank tab
  useEffect(() => {
    if (activeTab === "bank") {
      fetchQuestionBankPage();
    }
  }, [activeTab, bankPage, selectedSubject, bankSort, bankTypeFilter, searchQuery, fetchQuestionBankPage]);

  useEffect(() => {
    const tabParam = searchParams?.get("tab");
    if (tabParam === "bank") {
      setActiveTab("bank");
    } else if (tabParam === "tests") {
      setActiveTab("tests");
    }
  }, [searchParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Image Upload Handler
  const handleUploadFile = async (
    file: File,
    target: "question" | "solution" | number
  ) => {
    setUploadingImage(true);
    setError(null);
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
          setQuestionForm((prev) => ({ ...prev, questionImageUrl: data.url }));
        } else if (target === "solution") {
          setQuestionForm((prev) => ({ ...prev, solutionImageUrl: data.url }));
        } else if (typeof target === "number") {
          // option index
          setQuestionForm((prev) => {
            const newOpts = [...prev.options];
            newOpts[target].imageUrl = data.url;
            return { ...prev, options: newOpts };
          });
        }
        setSuccessMessage("Image uploaded successfully!");
      } else {
        setError(data.error);
      }
    } catch {
      setError("Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  // Create Test
  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testForm),
      });
      const data = await res.json();
      if (data.success) {
        const createdTestId = data.test.id;
        setSuccessMessage(`Test "${testForm.title}" created successfully as draft.`);
        setShowTestModal(false);
        setTestForm({
          title: "",
          folderId: activeFolderFilter ? activeFolderFilter.id : "",
          examType: activeFolderFilter ? (activeFolderFilter.exam_category as any) : "JEE",
          durationMinutes: 180,
          totalMarks: 300,
          positiveMarks: 4.0,
          negativeMarks: 1.0,
          description: "",
          instructions: "Standard NTA marking scheme applies.",
        });
        fetchData();
        // Immediately open Question Paper Editor for the new test!
        if (createdTestId) {
          setEditingTestId(createdTestId);
        }
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to save test");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Publish / Unpublish Test (strictly validated server-side)
  const handleTogglePublish = async (test: TestItem) => {
    const newStatus = test.status === "published" ? "draft" : "published";
    try {
      const res = await fetch("/api/admin/tests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: test.id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(
          newStatus === "published"
            ? `Test "${test.title}" is now PUBLISHED and available for assignments!`
            : `Test returned to DRAFT.`
        );
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to change test status");
    }
  };

  // Create Question
  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (!questionForm.questionText && !questionForm.questionImageUrl) {
      setError("Question must have either text or an uploaded image.");
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: questionForm.subject,
          chapter: questionForm.chapter,
          questionType: questionForm.questionType,
          questionText: questionForm.questionText,
          questionImageUrl: questionForm.questionImageUrl,
          difficultyLevel: questionForm.difficultyLevel,
          correctNumericalValue: questionForm.correctNumericalValue,
          numericalTolerance: questionForm.numericalTolerance,
          solutionText: questionForm.solutionText,
          solutionImageUrl: questionForm.solutionImageUrl,
          testId: questionForm.targetTestId || null,
          options: questionForm.options,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || "Question created!");
        setShowQuestionModal(false);
        setQuestionForm({
          subject: "Physics",
          chapter: "",
          questionType: "MCQ_SINGLE",
          questionText: "",
          questionImageUrl: "",
          difficultyLevel: "medium",
          correctNumericalValue: "",
          numericalTolerance: "0",
          solutionText: "",
          solutionImageUrl: "",
          targetTestId: "",
          options: [
            { letter: "A", text: "", imageUrl: "", isCorrect: true },
            { letter: "B", text: "", imageUrl: "", isCorrect: false },
            { letter: "C", text: "", imageUrl: "", isCorrect: false },
            { letter: "D", text: "", imageUrl: "", isCorrect: false },
          ],
        });
        fetchData();
        if (selectedTestForQuestions) {
          openTestQuestions(selectedTestForQuestions);
        }
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to create question");
    } finally {
      setIsSubmitting(false);
    }
  };

  // View questions in a specific test
  const openTestQuestions = async (test: TestItem) => {
    setSelectedTestForQuestions(test);
    setViewQuestionsModal(true);
    try {
      const res = await fetch(`/api/admin/questions?test_id=${test.id}`);
      const data = await res.json();
      if (data.success) {
        setTestQuestionsList(data.questions);
      }
    } catch {
      setError("Failed to load test questions");
    }
  };

  // Remove question from test
  const handleRemoveQuestionFromTest = async (testQuestionId: string) => {
    try {
      const res = await fetch(
        `/api/admin/questions?test_question_id=${testQuestionId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        setSuccessMessage("Question removed from test.");
        if (selectedTestForQuestions) {
          openTestQuestions(selectedTestForQuestions);
        }
        fetchData();
      }
    } catch {
      setError("Failed to remove question");
    }
  };

  // Create Folder
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tests/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(folderForm),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Test folder "${folderForm.name}" created!`);
        setShowFolderModal(false);
        setFolderForm({ name: "", examCategory: "JEE", description: "" });
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to create test folder");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create Assignment
  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/tests/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assignForm),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || "Test successfully assigned!");
        setShowAssignModal(false);
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to assign test");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered
  
  // Two-Step Delete Execution (Safe dependency-aware)
  const handleExecuteDelete = async () => {
    if (!deleteModal.id) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true, error: null }));

    try {
      const endpoint =
        deleteModal.targetType === "test"
          ? `/api/admin/tests?id=${deleteModal.id}`
          : `/api/admin/tests/folders?id=${deleteModal.id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(data.message || "Record successfully removed.");
        if (deleteModal.targetType === "folder" && activeFolderFilter?.id === deleteModal.id) {
          setActiveFolderFilter(null);
        }
        setDeleteModal({
          isOpen: false,
          step: 1,
          targetType: "test",
          id: "",
          title: "",
          testCount: 0,
          isDeleting: false,
          error: null,
        });
        fetchData();
      } else {
        setDeleteModal((prev) => ({
          ...prev,
          isDeleting: false,
          error: data.error || "Failed to delete record.",
        }));
      }
    } catch {
      setDeleteModal((prev) => ({
        ...prev,
        isDeleting: false,
        error: "Network error while connecting to server.",
      }));
    }
  };

  // Edit Test / Section Name & Duration Handler
  const handleSaveTestTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitleModal.testId) return;
    const trimmed = editTitleModal.newTitle.trim();
    if (!trimmed) {
      setEditTitleModal((prev) => ({ ...prev, error: "Test title cannot be empty." }));
      return;
    }
    const parsedDuration = parseInt(String(editTitleModal.newDurationMinutes), 10);
    if (isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 720) {
      setEditTitleModal((prev) => ({ ...prev, error: "Duration must be between 1 and 720 minutes." }));
      return;
    }

    setEditTitleModal((prev) => ({ ...prev, isSaving: true, error: null }));
    try {
      const res = await fetch("/api/admin/tests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editTitleModal.testId,
          title: trimmed,
          duration_minutes: parsedDuration,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const activeSyncMsg =
          data.updatedActiveAttemptsCount && data.updatedActiveAttemptsCount > 0
            ? ` (${data.updatedActiveAttemptsCount} active attempt timer(s) updated live)`
            : "";
        setSuccessMessage(`Test updated successfully!${activeSyncMsg}`);
        setTests((prev) =>
          prev.map((t) =>
            t.id === editTitleModal.testId
              ? { ...t, title: trimmed, duration_minutes: parsedDuration }
              : t
          )
        );
        setEditTitleModal({
          isOpen: false,
          testId: "",
          currentTitle: "",
          newTitle: "",
          currentDurationMinutes: 180,
          newDurationMinutes: 180,
          isSaving: false,
          error: null,
        });
      } else {
        setEditTitleModal((prev) => ({
          ...prev,
          isSaving: false,
          error: data.error || "Failed to update test configuration.",
        }));
      }
    } catch {
      setEditTitleModal((prev) => ({
        ...prev,
        isSaving: false,
        error: "Network error updating test configuration.",
      }));
    }
  };

  const openManageFoldersModal = async (test: TestItem) => {
    const existingFolderIds = test.folder_ids || (test.folder_id ? [test.folder_id] : []);
    setManageFoldersModal({
      isOpen: true,
      testId: test.id,
      testTitle: test.title,
      selectedFolderIds: existingFolderIds,
      availableFolders: folders.map((f) => ({ id: f.id, name: f.name, exam_category: f.exam_category })),
      isLoading: true,
      isSaving: false,
      error: null,
    });

    try {
      const res = await fetch(`/api/admin/tests/folders/manage?testId=${test.id}`);
      const data = await res.json();
      if (data.success) {
        setManageFoldersModal((prev) => ({
          ...prev,
          selectedFolderIds: data.currentFolderIds || existingFolderIds,
          availableFolders: data.availableFolders || prev.availableFolders,
          isLoading: false,
        }));
      } else {
        setManageFoldersModal((prev) => ({ ...prev, isLoading: false }));
      }
    } catch {
      setManageFoldersModal((prev) => ({ ...prev, isLoading: false }));
    }
  };

  const handleSaveManageFolders = async () => {
    if (!manageFoldersModal.testId) return;
    setManageFoldersModal((prev) => ({ ...prev, isSaving: true, error: null }));
    try {
      const res = await fetch("/api/admin/tests/folders/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId: manageFoldersModal.testId,
          folderIds: manageFoldersModal.selectedFolderIds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setManageFoldersModal((prev) => ({
          ...prev,
          isSaving: false,
          error: data.error || "Failed to update folder memberships.",
        }));
        return;
      }

      // Update local test item with updated folder memberships
      setTests((prevTests) =>
        prevTests.map((t) => {
          if (t.id === manageFoldersModal.testId) {
            const updatedFolders = manageFoldersModal.availableFolders.filter((f) =>
              manageFoldersModal.selectedFolderIds.includes(f.id)
            );
            return {
              ...t,
              folder_ids: manageFoldersModal.selectedFolderIds,
              folders: updatedFolders,
              test_folders: updatedFolders[0] ? { id: updatedFolders[0].id, name: updatedFolders[0].name } : undefined,
              folder_id: manageFoldersModal.selectedFolderIds[0] || undefined,
            };
          }
          return t;
        })
      );

      setManageFoldersModal((prev) => ({ ...prev, isOpen: false, isSaving: false }));
    } catch {
      setManageFoldersModal((prev) => ({
        ...prev,
        isSaving: false,
        error: "Network error saving folder memberships.",
      }));
    }
  };

  // Open Reshuffle Section / Questions Modal
  const openReshuffleModal = async (test: TestItem, initialMode: "sections" | "questions" = "sections") => {
    const defaultSubs =
      test.exam_type === "NEET"
        ? ["Physics", "Chemistry", "Botany", "Zoology"]
        : ["Physics", "Chemistry", "Mathematics"];

    setReshuffleModal({
      isOpen: true,
      test,
      mode: initialMode,
      subject1: defaultSubs[0] || "Physics",
      subject2: defaultSubs.length > 2 ? defaultSubs[2] : defaultSubs[1] || "Mathematics",
      availableSubjects: defaultSubs.map((s) => ({ name: s, questionCount: 0 })),
      availableQuestionOrders: [],
      questionPairs: [{ id: "pair-1", from: "", to: "" }],
      isLoadingDetails: true,
      isProcessing: false,
      hasActiveAttempts: false,
      activeAttemptsCount: 0,
      error: null,
      successResult: null,
    });

    try {
      const res = await fetch(`/api/admin/tests/reshuffle-section?testId=${test.id}`);
      const data = await res.json();
      if (data.success) {
        const fetchedSubs: Array<{ name: string; questionCount: number }> = data.subjects || [];
        const fetchedOrders: number[] = data.availableQuestionOrders || [];
        setReshuffleModal((prev) => {
          const s1 = fetchedSubs[0]?.name || prev.subject1;
          const s2 =
            fetchedSubs.length > 2
              ? fetchedSubs[2].name
              : fetchedSubs.find((s) => s.name !== s1)?.name || prev.subject2;

          const p1From = fetchedOrders.length > 0 ? fetchedOrders[0] : "";
          const p1To = fetchedOrders.length > 25 ? fetchedOrders[25] : (fetchedOrders.length > 1 ? fetchedOrders[1] : "");

          return {
            ...prev,
            availableSubjects: fetchedSubs.length > 0 ? fetchedSubs : prev.availableSubjects,
            availableQuestionOrders: fetchedOrders,
            questionPairs: [{ id: "pair-1", from: p1From, to: p1To }],
            subject1: s1,
            subject2: s2,
            hasActiveAttempts: Boolean(data.hasActiveAttempts),
            activeAttemptsCount: data.activeAttemptsCount || 0,
            isLoadingDetails: false,
          };
        });
      } else {
        setReshuffleModal((prev) => ({
          ...prev,
          isLoadingDetails: false,
          error: data.error || null,
        }));
      }
    } catch {
      setReshuffleModal((prev) => ({
        ...prev,
        isLoadingDetails: false,
      }));
    }
  };

  // Add another question pair
  const handleAddQuestionPair = () => {
    setReshuffleModal((prev) => {
      const usedNumbers = new Set<number>();
      prev.questionPairs.forEach((p) => {
        if (typeof p.from === "number") usedNumbers.add(p.from);
        if (typeof p.to === "number") usedNumbers.add(p.to);
      });

      const unused = prev.availableQuestionOrders.filter((num) => !usedNumbers.has(num));
      const nextFrom = unused[0] ?? "";
      const nextTo = unused[1] ?? "";

      return {
        ...prev,
        questionPairs: [
          ...prev.questionPairs,
          { id: `pair-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`, from: nextFrom, to: nextTo },
        ],
        error: null,
      };
    });
  };

  // Remove a question pair
  const handleRemoveQuestionPair = (pairId: string) => {
    setReshuffleModal((prev) => ({
      ...prev,
      questionPairs: prev.questionPairs.filter((p) => p.id !== pairId),
      error: null,
    }));
  };

  // Update a question pair field
  const handleUpdateQuestionPair = (pairId: string, field: "from" | "to", value: number | "") => {
    setReshuffleModal((prev) => ({
      ...prev,
      questionPairs: prev.questionPairs.map((p) => (p.id === pairId ? { ...p, [field]: value } : p)),
      error: null,
    }));
  };

  // Execute Reshuffle (Sections or Questions)
  const handleExecuteReshuffle = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!reshuffleModal.test) return;

    if (reshuffleModal.mode === "sections") {
      if (!reshuffleModal.subject1 || !reshuffleModal.subject2) {
        setReshuffleModal((prev) => ({
          ...prev,
          error: "Please select both subject sections to exchange.",
        }));
        return;
      }
      if (reshuffleModal.subject1 === reshuffleModal.subject2) {
        setReshuffleModal((prev) => ({
          ...prev,
          error: "Please select two different subject sections to exchange.",
        }));
        return;
      }

      setReshuffleModal((prev) => ({
        ...prev,
        isProcessing: true,
        error: null,
        successResult: null,
      }));

      try {
        const res = await fetch("/api/admin/tests/reshuffle-section", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testId: reshuffleModal.test.id,
            mode: "sections",
            subject1: reshuffleModal.subject1,
            subject2: reshuffleModal.subject2,
          }),
        });

        const data = await res.json();
        if (data.success) {
          setReshuffleModal((prev) => ({
            ...prev,
            isProcessing: false,
            error: null,
            successResult: {
              message: data.message,
              details: data.details,
            },
          }));
          setSuccessMessage(data.message);
          fetchData();
        } else {
          setReshuffleModal((prev) => ({
            ...prev,
            isProcessing: false,
            error: data.error || "Failed to reshuffle sections.",
          }));
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Network error executing reshuffle.";
        setReshuffleModal((prev) => ({
          ...prev,
          isProcessing: false,
          error: msg,
        }));
      }
    } else {
      // Questions mode validation
      if (reshuffleModal.questionPairs.length === 0) {
        setReshuffleModal((prev) => ({
          ...prev,
          error: "Please add at least one question pair to reshuffle.",
        }));
        return;
      }

      const usedNumbers = new Set<number>();
      for (let i = 0; i < reshuffleModal.questionPairs.length; i++) {
        const pair = reshuffleModal.questionPairs[i];
        if (pair.from === "" || pair.to === "") {
          setReshuffleModal((prev) => ({
            ...prev,
            error: `Pair #${i + 1} is incomplete. Please select both question numbers.`,
          }));
          return;
        }
        if (pair.from === pair.to) {
          setReshuffleModal((prev) => ({
            ...prev,
            error: `Pair #${i + 1}: Question ${pair.from} cannot be paired with itself.`,
          }));
          return;
        }
        if (usedNumbers.has(pair.from)) {
          setReshuffleModal((prev) => ({
            ...prev,
            error: `Question ${pair.from} is used in multiple pairs. Each question can only be in one pair.`,
          }));
          return;
        }
        if (usedNumbers.has(pair.to)) {
          setReshuffleModal((prev) => ({
            ...prev,
            error: `Question ${pair.to} is used in multiple pairs. Each question can only be in one pair.`,
          }));
          return;
        }
        usedNumbers.add(pair.from);
        usedNumbers.add(pair.to);
      }

      setReshuffleModal((prev) => ({
        ...prev,
        isProcessing: true,
        error: null,
        successResult: null,
      }));

      try {
        const res = await fetch("/api/admin/tests/reshuffle-section", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            testId: reshuffleModal.test.id,
            mode: "questions",
            pairs: reshuffleModal.questionPairs.map((p) => ({ from: p.from, to: p.to })),
          }),
        });

        const data = await res.json();
        if (data.success) {
          setReshuffleModal((prev) => ({
            ...prev,
            isProcessing: false,
            error: null,
            successResult: {
              message: data.message,
              details: data.details,
            },
          }));
          setSuccessMessage(data.message);
          fetchData();
        } else {
          setReshuffleModal((prev) => ({
            ...prev,
            isProcessing: false,
            error: data.error || "Failed to reshuffle questions.",
          }));
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Network error executing question reshuffle.";
        setReshuffleModal((prev) => ({
          ...prev,
          isProcessing: false,
          error: msg,
        }));
      }
    }
  };

  const filteredTests = tests.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchExam = selectedExam === "all" || t.exam_type === selectedExam;
    const matchFolder =
      !activeFolderFilter ||
      t.folder_id === activeFolderFilter.id ||
      (t.folder_ids && t.folder_ids.includes(activeFolderFilter.id));
    return matchSearch && matchExam && matchFolder;
  });

  if (editingTestId) {
    return (
      <QuestionPaperEditor
        testId={editingTestId}
        onBack={() => {
          setEditingTestId(null);
          fetchData();
        }}
        onPublishSuccess={() => {
          setEditingTestId(null);
          fetchData();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 text-xs font-semibold mb-2">
            <FileQuestion className="w-3.5 h-3.5" />
            Computer Based Test (CBT) Authoring
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Tests & Question Bank
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure JEE & NEET tests, author MCQs and numerical questions, upload diagrams, and manage assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border/80 bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setSectionMode("regular")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                sectionMode === "regular"
                  ? "bg-white text-[#173F7A] shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Mock Tests &amp; Bank
            </button>
            <button
              type="button"
              onClick={() => setSectionMode("aits")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                sectionMode === "aits"
                  ? "bg-[#173F7A] text-white shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              AITS Series
            </button>
          </div>
          {role === "super_admin" && (
            <button
              type="button"
              onClick={() => setShowTmPasswordModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition-all shadow-sm"
              title="Rotate Test Management Portal Password"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Portal Password</span>
            </button>
          )}
          {sectionMode === "regular" && (
            <>
              <button
                onClick={() => {
                  setQuestionForm((prev) => ({ ...prev, targetTestId: "" }));
                  setShowQuestionModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-card hover:bg-muted/50 text-foreground transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question
              </button>
              <button
                onClick={() => setShowFolderModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-card hover:bg-muted/50 text-foreground transition-all shadow-sm"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                New Folder
              </button>
              <button
                onClick={() => setShowTestModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
              >
                <Plus className="w-4 h-4" />
                Create Test
              </button>
            </>
          )}
        </div>
      </div>

      {sectionMode === "aits" ? (
        <AitsManagement
          role={role}
          onEditTestQuestions={(testId) => {
            setEditingTestId(testId);
          }}
        />
      ) : (
        <>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40 overflow-x-auto">
        <button
          onClick={() => setActiveTab("tests")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "tests"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Award className="w-4 h-4" />
          Configured Tests ({tests.length})
        </button>
        <button
          onClick={() => setActiveTab("bank")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "bank"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileQuestion className="w-4 h-4" />
          Question Bank ({(bankTotalAllCount || questions.length).toLocaleString("en-IN")})
        </button>
        <button
          onClick={() => setActiveTab("folders")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
            activeTab === "folders"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Folder className="w-4 h-4" />
          Test Folders ({folders.length})
        </button>
        {role !== "test_manager" && (
          <button
            onClick={() => setActiveTab("assignments")}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === "assignments"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Share2 className="w-4 h-4" />
            Test Assignments ({assignments.length})
          </button>
        )}
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (activeTab === "bank") setBankPage(1);
            }}
            placeholder={`Search in ${activeTab}...`}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {activeTab === "tests" && (
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
            >
              <option value="all">All Exam Formats</option>
              <option value="JEE">JEE (Main/Adv)</option>
              <option value="NEET">NEET</option>
            </select>
          )}

          {activeTab === "bank" && (
            <>
              <select
                value={selectedSubject}
                onChange={(e) => {
                  setSelectedSubject(e.target.value);
                  setBankPage(1);
                }}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Subjects</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Botany">Botany</option>
                <option value="Zoology">Zoology</option>
                <option value="Biology">Biology (All)</option>
              </select>

              <select
                value={bankTypeFilter}
                onChange={(e) => {
                  setBankTypeFilter(e.target.value);
                  setBankPage(1);
                }}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="MCQ_SINGLE">MCQ (Single)</option>
                <option value="MCQ_MULTIPLE">MCQ (Multiple)</option>
                <option value="NUMERICAL">Numerical</option>
              </select>

              <select
                value={bankSort}
                onChange={(e) => {
                  setBankSort(e.target.value as "newest" | "oldest" | "subject");
                  setBankPage(1);
                }}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="subject">By Subject</option>
              </select>
            </>
          )}

          <button
            onClick={fetchData}
            title="Refresh"
            className="p-1.5 rounded-xl border border-border/50 bg-card hover:bg-muted/50 text-muted-foreground transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Tab 1: Tests */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium">Loading test records from Supabase...</p>
        </div>
      ) : activeTab === "tests" ? (
        <>
          {activeFolderFilter && (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs font-semibold text-amber-700 dark:text-amber-400">
              <div className="flex items-center gap-2">
                <Folder className="w-4 h-4 text-amber-500" />
                <span>Viewing folder: <strong>{activeFolderFilter.name}</strong> ({activeFolderFilter.exam_category})</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTestForm((prev) => ({
                      ...prev,
                      folderId: activeFolderFilter.id,
                      examType: (activeFolderFilter.exam_category as any) || "JEE",
                    }));
                    setShowTestModal(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold"
                >
                  + Create Test in this Folder
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteModal({
                      isOpen: true,
                      step: 1,
                      targetType: "folder",
                      id: activeFolderFilter.id,
                      title: activeFolderFilter.name,
                      testCount: activeFolderFilter.test_count || 0,
                      isDeleting: false,
                      error: null,
                    })
                  }
                  className="px-2 py-1 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  title="Delete this Folder (Two-step confirmation)"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete Folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFolderFilter(null)}
                  className="px-2 py-1 rounded-lg hover:bg-amber-500/20 text-[11px]"
                >
                  Clear Filter
                </button>
              </div>
            </div>
          )}
          {filteredTests.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
            <Award className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No tests created yet</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Create your first JEE or NEET test, configure the positive/negative marking rules, and attach questions.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTests.map((test) => (
              <div
                key={test.id}
                className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        test.exam_type === "JEE"
                          ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                      }`}
                    >
                      {test.exam_type} Format
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        test.status === "published"
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-amber-500/10 text-amber-500"
                      }`}
                    >
                      {test.status === "published" ? "Published" : "Draft"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground line-clamp-1">
                    {test.title}
                  </h3>

                  {test.folders && test.folders.length > 0 ? (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {test.folders.map((f) => (
                        <span
                          key={f.id}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200/60 inline-flex items-center gap-1 font-medium"
                        >
                          <Folder className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                          <span>{f.name}</span>
                        </span>
                      ))}
                    </div>
                  ) : test.test_folders ? (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                      <Folder className="w-3 h-3 text-muted-foreground/70" />
                      <span>{test.test_folders.name}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-slate-400 mt-1 italic flex items-center gap-1">
                      <Folder className="w-3 h-3 text-slate-300" />
                      <span>Unassigned (No Folder)</span>
                    </p>
                  )}

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-border/40 text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">
                        Duration
                      </span>
                      <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        {test.duration_minutes}m
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">
                        Total Marks
                      </span>
                      <span className="font-semibold text-foreground mt-0.5 block">
                        {test.total_marks} pts
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">
                        Questions
                      </span>
                      <span className="font-semibold text-foreground mt-0.5 block">
                        {test.question_count} Qs
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 p-2 rounded-xl bg-muted/30 text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>
                      Marking:{" "}
                      <strong className="text-emerald-500">+{test.default_positive_marks}</strong> /{" "}
                      <strong className="text-destructive">-{test.default_negative_marks}</strong>
                    </span>
                    <span>No negative for unattempted</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/40 flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={() => setEditingTestId(test.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <FileQuestion className="w-3.5 h-3.5 text-[#E5CBA9]" />
                    <span>Question Paper Editor</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      onClick={() => openReshuffleModal(test)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 transition-colors text-xs font-bold border border-purple-200"
                      title={`Reshuffle Section (${test.title})`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>Reshuffle Section</span>
                    </button>
                    <button
                      onClick={() => openManageFoldersModal(test)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors text-xs font-bold border border-blue-200"
                      title="Share / Manage Folders"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>Share / Manage Folders</span>
                    </button>
                    <button
                      onClick={() =>
                        setEditTitleModal({
                          isOpen: true,
                          testId: test.id,
                          currentTitle: test.title,
                          newTitle: test.title,
                          currentDurationMinutes: test.duration_minutes || 180,
                          newDurationMinutes: test.duration_minutes || 180,
                          isSaving: false,
                          error: null,
                        })
                      }
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs"
                      title="Edit Test Name & Duration"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openTestQuestions(test)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs"
                      title="View Question Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setAssignForm({
                          assignmentType: "TEST",
                          targetType: "BATCH",
                          testId: test.id,
                          folderId: "",
                          batchId: batches[0]?.id || "",
                          studentIds: [],
                          notes: "",
                        });
                        setShowAssignModal(true);
                      }}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs"
                      title="Assign Test"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleTogglePublish(test)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        test.status === "published"
                          ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20"
                      }`}
                      title={
                        test.status === "published"
                          ? "Unpublish test"
                          : "Publish test (strict validation applied)"
                      }
                    >
                      {test.status === "published" ? "Unpublish" : "Publish Test"}
                    </button>

                    <button
                      onClick={() =>
                        setDeleteModal({
                          isOpen: true,
                          step: 1,
                          targetType: "test",
                          id: test.id,
                          title: test.title,
                          folderName: test.test_folders?.name || "Unassigned Folder",
                          assignmentCount: test.assignment_count || 0,
                          attemptCount: test.attempt_count || 0,
                          questionCount: test.question_count || 0,
                          isDeleting: false,
                          error: null,
                        })
                      }
                      className="p-1.5 rounded-lg text-destructive/70 hover:text-destructive hover:bg-destructive/10 transition-colors text-xs"
                      title="Delete Test (Two-stage confirmation)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          )}
        </>
      ) : activeTab === "bank" ? (
        /* Tab 2: Question Bank (Server-Side Paginated across 100% of DB questions) */
        <div className="space-y-4">
          {/* Accurate Total & Pagination Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-muted/30 border border-border/50 text-xs">
            <div className="font-semibold text-foreground">
              {bankTotalCount > 0 ? (
                <>
                  Showing{" "}
                  <span className="font-bold text-[#173F7A]">
                    {((bankPage - 1) * bankPageSize + 1).toLocaleString("en-IN")}–
                    {Math.min(bankPage * bankPageSize, bankTotalCount).toLocaleString("en-IN")}
                  </span>{" "}
                  of{" "}
                  <span className="font-bold text-[#173F7A]">
                    {bankTotalCount.toLocaleString("en-IN")}
                  </span>{" "}
                  matching question(s)
                  {bankTotalAllCount > bankTotalCount && (
                    <span className="text-muted-foreground font-normal ml-1">
                      ({bankTotalAllCount.toLocaleString("en-IN")} total in Question Bank)
                    </span>
                  )}
                </>
              ) : (
                <span>
                  0 matching questions ({bankTotalAllCount.toLocaleString("en-IN")} total in Question Bank)
                </span>
              )}
            </div>

            {bankTotalPages > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={bankPage <= 1 || bankLoading}
                  onClick={() => setBankPage(1)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-semibold disabled:opacity-40"
                >
                  First
                </button>
                <button
                  type="button"
                  disabled={bankPage <= 1 || bankLoading}
                  onClick={() => setBankPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-semibold disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-2.5 py-1 font-mono font-bold text-[11px] text-foreground">
                  Page {bankPage} / {bankTotalPages}
                </span>
                <button
                  type="button"
                  disabled={bankPage >= bankTotalPages || bankLoading}
                  onClick={() => setBankPage((p) => Math.min(bankTotalPages, p + 1))}
                  className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-semibold disabled:opacity-40"
                >
                  Next
                </button>
                <button
                  type="button"
                  disabled={bankPage >= bankTotalPages || bankLoading}
                  onClick={() => setBankPage(bankTotalPages)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-[11px] font-semibold disabled:opacity-40"
                >
                  Last
                </button>
              </div>
            )}
          </div>

          {bankLoading ? (
            <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-primary" />
              <span>Loading page {bankPage} of Question Bank...</span>
            </div>
          ) : questions.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
              <FileQuestion className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
              <h3 className="text-base font-semibold text-foreground">No questions found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Try clearing filters or click &ldquo;Add Question&rdquo; to author MCQs or Numerical questions.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {questions.map((q, idx) => {
                  const globalQuestionNumber = (bankPage - 1) * bankPageSize + idx + 1;
                  return (
                    <div
                      key={q.id}
                      className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-muted text-foreground">
                            Q#{globalQuestionNumber}
                          </span>
                          <span className="text-xs font-semibold text-foreground">
                            {q.subject} • {q.chapter}
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-primary/10 text-primary">
                          {q.question_type === "MCQ_MULTIPLE"
                            ? "MCQ (Multi)"
                            : q.question_type === "MCQ_SINGLE"
                            ? "MCQ"
                            : "Numerical"}
                        </span>
                      </div>

                      {q.question_text && (
                        <p className="text-xs text-foreground font-medium whitespace-pre-wrap">
                          {q.question_text}
                        </p>
                      )}

                      {q.question_image_url && (
                        <div className="rounded-xl overflow-hidden border border-border/50 max-h-48 bg-muted/20 p-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={q.question_image_url}
                            alt="Question Diagram"
                            className="max-h-44 object-contain mx-auto"
                          />
                        </div>
                      )}

                      {/* Options if MCQ (Single or Multiple) */}
                      {(q.question_type === "MCQ_SINGLE" || q.question_type === "MCQ_MULTIPLE") &&
                        q.question_options && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {q.question_options.map((opt) => (
                              <div
                                key={opt.id}
                                className={`p-2 rounded-xl border text-[11px] flex items-center justify-between ${
                                  opt.is_correct
                                    ? "border-emerald-500/50 bg-emerald-500/10 font-bold text-emerald-500"
                                    : "border-border/50 bg-muted/20 text-muted-foreground"
                                }`}
                              >
                                <span className="truncate">
                                  {opt.option_letter}. {opt.option_text || "[Diagram Option]"}
                                </span>
                                {opt.is_correct && <Check className="w-3.5 h-3.5 shrink-0" />}
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Numerical answer */}
                      {q.question_type === "NUMERICAL" && (
                        <div className="p-2 rounded-xl bg-muted/30 text-xs flex items-center justify-between">
                          <span className="text-muted-foreground">Correct Numerical Value:</span>
                          <span className="font-mono font-bold text-foreground">
                            {q.correct_numerical_value} (±{q.numerical_tolerance})
                          </span>
                        </div>
                      )}

                      {/* Solution */}
                      {q.detailed_solution_text && (
                        <div className="p-2.5 rounded-xl bg-blue-500/5 border border-blue-500/15 text-[11px] text-muted-foreground">
                          <strong className="text-foreground block mb-0.5">Solution:</strong>
                          {q.detailed_solution_text}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {bankTotalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-muted/30 border border-border/50 text-xs">
                  <span className="text-muted-foreground font-medium">
                    Page {bankPage} of {bankTotalPages} ({bankTotalCount.toLocaleString("en-IN")} questions)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={bankPage <= 1 || bankLoading}
                      onClick={() => setBankPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={bankPage >= bankTotalPages || bankLoading}
                      onClick={() => setBankPage((p) => Math.min(bankTotalPages, p + 1))}
                      className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-xs font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : activeTab === "folders" ? (
        /* Tab 3: Folders */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {folders.map((f) => (
            <div
              key={f.id}
              className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-500/10 text-amber-500">
                    {f.exam_category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteModal({
                          isOpen: true,
                          step: 1,
                          targetType: "folder",
                          id: f.id,
                          title: f.name,
                          testCount: f.test_count || 0,
                          isDeleting: false,
                          error: null,
                        })
                      }
                      className="p-1 rounded-lg text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Delete Folder (Two-step confirmation)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <Folder className="w-4 h-4 text-muted-foreground/60" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-foreground">{f.name}</h3>
                {f.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {f.description}
                  </p>
                )}
                <div className="mt-4 pt-3 border-t border-border/40 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Tests inside:</span>
                  <span className="font-semibold text-foreground">{f.test_count} Tests</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFolderFilter(f);
                      setActiveTab("tests");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border/80 hover:bg-muted/50 text-foreground font-semibold text-xs transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-primary" />
                    <span>Open Folder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal({
                        isOpen: true,
                        step: 1,
                        targetType: "folder",
                        id: f.id,
                        title: f.name,
                        testCount: f.test_count || 0,
                        isDeleting: false,
                        error: null,
                      })
                    }
                    className="p-1.5 rounded-xl border border-border/70 text-destructive/70 hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Delete Folder (Two-step confirmation)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setTestForm((prev) => ({
                      ...prev,
                      folderId: f.id,
                      examType: (f.exam_category as any) || "JEE",
                    }));
                    setShowTestModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs shadow-xs hover:bg-primary/90 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Test</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Tab 4: Assignments */
        assignments.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
            <Share2 className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No test assignments</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Assign tests to cohorts or specific students from the Tests view.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/30 border-b border-border/50 text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Test Series</th>
                  <th className="py-3 px-4">Assigned Target</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/20">
                    <td className="py-3 px-4 font-semibold text-foreground">
                      {a.assignment_type === "FOLDER"
                        ? a.test_folders?.name
                        : a.tests?.title}
                    </td>
                    <td className="py-3 px-4 text-foreground">
                      {a.target_type === "BATCH"
                        ? a.batches?.name
                        : a.students?.full_name}
                    </td>
                    <td className="py-3 px-4 uppercase text-[10px] font-semibold text-muted-foreground">
                      {a.target_type}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {new Date(a.assigned_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500">
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Modal: Create Test */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#173F7A]">Create New Test</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Set exam structure, duration, and default positive/negative marking rules.
            </p>

            <form onSubmit={handleCreateTest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Test Title *
                </label>
                <input
                  type="text"
                  required
                  value={testForm.title}
                  onChange={(e) => setTestForm({ ...testForm, title: e.target.value })}
                  placeholder="e.g. JEE Main Mock Test 01 — Full Syllabus"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Exam Format *
                  </label>
                  <select
                    value={testForm.examType}
                    onChange={(e) =>
                      setTestForm({ ...testForm, examType: e.target.value as "JEE" | "NEET" })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="JEE">JEE (Main / Advanced)</option>
                    <option value="NEET">NEET (Medical)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Test Folder
                  </label>
                  <select
                    value={testForm.folderId}
                    onChange={(e) => setTestForm({ ...testForm, folderId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="">(No folder / General)</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="number"
                    required
                    min={15}
                    max={360}
                    value={testForm.durationMinutes}
                    onChange={(e) =>
                      setTestForm({ ...testForm, durationMinutes: parseInt(e.target.value, 10) })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Total Marks *
                  </label>
                  <input
                    type="number"
                    required
                    value={testForm.totalMarks}
                    onChange={(e) =>
                      setTestForm({ ...testForm, totalMarks: parseInt(e.target.value, 10) })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>
              </div>

              {/* Marking configuration */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-xs font-bold text-[#173F7A] mb-2">Marking Scheme (Configurable)</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Positive Marks (Correct)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={testForm.positiveMarks}
                      onChange={(e) =>
                        setTestForm({ ...testForm, positiveMarks: parseFloat(e.target.value) })
                      }
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Negative Marks (Incorrect)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      value={testForm.negativeMarks}
                      onChange={(e) =>
                        setTestForm({ ...testForm, negativeMarks: parseFloat(e.target.value) })
                      }
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    />
                  </div>
                </div>
                <span className="text-[10px] text-slate-500 mt-1.5 block">
                  Unanswered questions receive 0 marks automatically without penalty.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Instructions
                </label>
                <textarea
                  rows={2}
                  value={testForm.instructions}
                  onChange={(e) => setTestForm({ ...testForm, instructions: e.target.value })}
                  placeholder="Exam rules, calculator policy, negative marking instructions..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTestModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Creating..." : "Create Test (Draft)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Question (MCQ / Numerical with Image upload) */}
      {showQuestionModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto text-slate-800">
            <h2 className="text-lg font-bold text-slate-900">Author Question</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Support text or diagram-based equations for JEE/NEET questions with full solution explanations.
            </p>

            <form onSubmit={handleCreateQuestion} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                  <select
                    value={questionForm.subject}
                    onChange={(e) => setQuestionForm({ ...questionForm, subject: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chapter *</label>
                  <input
                    type="text"
                    required
                    value={questionForm.chapter}
                    onChange={(e) => setQuestionForm({ ...questionForm, chapter: e.target.value })}
                    placeholder="e.g. Thermodynamics"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Question Type *
                  </label>
                  <select
                    value={questionForm.questionType}
                    onChange={(e) =>
                      setQuestionForm({
                        ...questionForm,
                        questionType: e.target.value as "MCQ_SINGLE" | "NUMERICAL",
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  >
                    <option value="MCQ_SINGLE">Single-Correct MCQ</option>
                    <option value="NUMERICAL">Numerical / Integer</option>
                  </select>
                </div>
              </div>

              {/* Attach directly to test? */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attach Directly to Test (Optional)
                </label>
                <select
                  value={questionForm.targetTestId}
                  onChange={(e) => setQuestionForm({ ...questionForm, targetTestId: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                >
                  <option value="">(Save to Question Bank Only)</option>
                  {tests.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} ({t.exam_type})
                    </option>
                  ))}
                </select>
              </div>

              {/* Question Text */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Question Text (Supports equations or markdown)
                </label>
                <textarea
                  rows={3}
                  value={questionForm.questionText}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, questionText: e.target.value })
                  }
                  placeholder="Enter problem statement here... (or leave empty if question is diagram-only)"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              {/* Question Image Upload */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-primary" />
                  Question Diagram / Equation Image (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    disabled={uploadingImage}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleUploadFile(e.target.files[0], "question");
                      }
                    }}
                    className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                  />
                  {uploadingImage && (
                    <span className="text-xs text-primary animate-pulse">Uploading...</span>
                  )}
                </div>
                {questionForm.questionImageUrl && (
                  <div className="mt-2 p-2 rounded-lg bg-white border border-slate-200 inline-flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={questionForm.questionImageUrl}
                      alt="Question Preview"
                      className="h-14 w-auto object-contain rounded"
                    />
                    <span className="text-[10px] text-emerald-600 font-semibold">Image Attached</span>
                  </div>
                )}
              </div>

              {/* MCQ Options vs Numerical Answer */}
              {questionForm.questionType === "MCQ_SINGLE" ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Multiple Choice Options (Select radio for Correct Answer) *
                  </label>
                  {questionForm.options.map((opt, idx) => (
                    <div
                      key={opt.letter}
                      className={`flex items-center gap-2 p-2 rounded-xl border transition-all ${
                        opt.isCorrect
                          ? "border-emerald-500 bg-emerald-50"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="correct_option"
                        checked={opt.isCorrect}
                        onChange={() => {
                          setQuestionForm((prev) => ({
                            ...prev,
                            options: prev.options.map((o, i) => ({
                              ...o,
                              isCorrect: i === idx,
                            })),
                          }));
                        }}
                        className="w-4 h-4 text-emerald-600 accent-emerald-600"
                      />
                      <span className="font-bold text-xs w-4 text-slate-700">{opt.letter}</span>
                      <input
                        type="text"
                        value={opt.text}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuestionForm((prev) => {
                            const newOpts = [...prev.options];
                            newOpts[idx].text = val;
                            return { ...prev, options: newOpts };
                          });
                        }}
                        placeholder={`Option ${opt.letter} content`}
                        className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Correct Numerical Value *
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={questionForm.correctNumericalValue}
                      onChange={(e) =>
                        setQuestionForm({
                          ...questionForm,
                          correctNumericalValue: e.target.value,
                        })
                      }
                      placeholder="e.g. 24.5 or -3"
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Acceptable Tolerance (±)
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={questionForm.numericalTolerance}
                      onChange={(e) =>
                        setQuestionForm({
                          ...questionForm,
                          numericalTolerance: e.target.value,
                        })
                      }
                      placeholder="0"
                      className="w-full px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              {/* Solution text */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Detailed Solution & Step-by-Step Explanation
                </label>
                <textarea
                  rows={2}
                  value={questionForm.solutionText}
                  onChange={(e) =>
                    setQuestionForm({ ...questionForm, solutionText: e.target.value })
                  }
                  placeholder="Explain formula, derivation, or common student pitfalls..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              {/* Solution Image Upload */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-primary" />
                  Solution Diagram / Handwritten Steps Image
                </label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleUploadFile(e.target.files[0], "solution");
                    }
                  }}
                  className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                />
                {questionForm.solutionImageUrl && (
                  <div className="mt-2 p-2 rounded-lg bg-white border border-slate-200 inline-flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={questionForm.solutionImageUrl}
                      alt="Solution Preview"
                      className="h-14 w-auto object-contain rounded"
                    />
                    <span className="text-[10px] text-emerald-600 font-semibold">Solution Image Attached</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowQuestionModal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || uploadingImage}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Question"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View & Manage Questions inside a specific Test */}
      {viewQuestionsModal && selectedTestForQuestions && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Questions in &ldquo;{selectedTestForQuestions.title}&rdquo;
                </h2>
                <p className="text-xs text-slate-500">
                  Total Questions: {testQuestionsList.length} • Format: {selectedTestForQuestions.exam_type}
                </p>
              </div>
              <button
                onClick={() => {
                  setQuestionForm((prev) => ({
                    ...prev,
                    targetTestId: selectedTestForQuestions.id,
                  }));
                  setShowQuestionModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Question to Test
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {testQuestionsList.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-slate-300 text-slate-500 text-xs bg-slate-50">
                  No questions attached to this test yet. Click &ldquo;Add Question to Test&rdquo; above.
                </div>
              ) : (
                testQuestionsList.map((tq, idx) => {
                  const q = tq.questions;
                  return (
                    <div
                      key={tq.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 font-mono">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-primary">
                            {q?.subject} • {q?.chapter}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 uppercase">
                            {q?.question_type === "MCQ_SINGLE" ? "MCQ" : "Numerical"}
                          </span>
                        </div>
                        <p className="text-slate-800">{q?.question_text || "[Image-based problem]"}</p>
                        {q?.question_image_url && (
                          <div className="p-1 max-w-xs">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={q.question_image_url}
                              alt="diagram"
                              className="max-h-24 rounded border border-slate-200 bg-white"
                            />
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleRemoveQuestionFromTest(tq.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove from test"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-slate-200 mt-4">
              <button
                onClick={() => setViewQuestionsModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Folder */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-slate-800">
            <h2 className="text-lg font-bold text-slate-900">Create Test Folder</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Organize multiple tests for batch distribution.
            </p>

            <form onSubmit={handleCreateFolder} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  required
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  placeholder="e.g. JEE Class 11 — Part Test Series"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Exam Category *
                </label>
                <select
                  value={folderForm.examCategory}
                  onChange={(e) => setFolderForm({ ...folderForm, examCategory: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                >
                  <option value="JEE">JEE</option>
                  <option value="NEET">NEET</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TWO-STEP DELETION CONFIRMATION MODAL */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4 text-slate-800">
            {deleteModal.step === 1 ? (
              <>
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="text-center space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200">
                    Step 1 of 2: Dependency &amp; Impact Inspection
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-2">
                    Delete {deleteModal.targetType === "test" ? "Test" : "Test Folder"}?
                  </h3>
                  
                  {deleteModal.targetType === "test" ? (
                    <div className="my-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Test Name</span>
                        <span className="font-bold text-slate-800 text-sm">{deleteModal.title}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60 text-[11px]">
                        <div>
                          <span className="text-slate-400 block font-medium">Test ID</span>
                          <span className="font-mono text-slate-700 truncate block" title={deleteModal.id}>
                            {deleteModal.id.slice(0, 8)}...
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Folder</span>
                          <span className="font-semibold text-slate-700 block truncate">
                            {deleteModal.folderName || "Unassigned"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Cohort Access</span>
                          <span className="font-semibold text-slate-700 block">
                            {deleteModal.assignmentCount && deleteModal.assignmentCount > 0
                              ? `Assigned (${deleteModal.assignmentCount} batch${deleteModal.assignmentCount > 1 ? "es" : ""})`
                              : "Not Assigned"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-medium">Student Attempts</span>
                          <span
                            className={`font-bold block ${
                              deleteModal.attemptCount && deleteModal.attemptCount > 0
                                ? "text-amber-700"
                                : "text-emerald-700"
                            }`}
                          >
                            {deleteModal.attemptCount && deleteModal.attemptCount > 0
                              ? `${deleteModal.attemptCount} attempt(s)`
                              : "0 attempts"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="my-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-2">
                      <div>
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Folder Name</span>
                        <span className="font-bold text-slate-800 text-sm">{deleteModal.title}</span>
                      </div>
                      <div className="pt-1 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">Tests currently inside:</span>
                        <span className="font-bold text-slate-800">{deleteModal.testCount ?? 0} Test(s)</span>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-slate-600 leading-relaxed text-left">
                    {deleteModal.targetType === "test" ? (
                      deleteModal.attemptCount && deleteModal.attemptCount > 0 ? (
                        <span className="text-amber-800 font-medium">
                          <strong>Evaluation Safeguard:</strong> This test has completed/active student attempts. To protect authentic evaluation history and student scorecards, deleting will unassign the test from all batches and safely archive it instead of hard-deleting student scores.
                        </span>
                      ) : (
                        <span>
                          This test has <strong>0 student attempts</strong>. Proceeding will permanently delete the test record and question associations from the database.
                        </span>
                      )
                    ) : (
                      <span className="text-slate-700 font-medium">
                        <strong>Important Safeguard:</strong> Deleting a folder will <strong>NEVER</strong> delete its tests or questions. All tests previously stored inside this folder will be safely retained in your test library as <strong>Unassigned</strong> and will remain fully accessible, editable, and assignable.
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal({ isOpen: false, step: 1, targetType: "test", id: "", title: "", isDeleting: false, error: null })
                    }
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteModal((prev) => ({ ...prev, step: 2 }))}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                  >
                    Continue &rarr;
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
                  <AlertOctagon className="w-6 h-6 animate-pulse" />
                </div>
                <div className="text-center space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200">
                    Step 2 of 2: Final Confirmation
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-2">
                    {deleteModal.targetType === "folder"
                      ? `Are you absolutely sure you want to delete the folder "${deleteModal.title}"?`
                      : "Are you absolutely sure?"}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {deleteModal.targetType === "test"
                      ? deleteModal.attemptCount && deleteModal.attemptCount > 0
                        ? `Final confirmation: Test "${deleteModal.title}" will be immediately unassigned from all student cohorts and archived safely to preserve score history.`
                        : `Final confirmation: Test "${deleteModal.title}" and its questions will be permanently removed from the system.`
                      : `Final confirmation: Folder "${deleteModal.title}" will be permanently removed from the database. All ${deleteModal.testCount ?? 0} tests inside are 100% preserved and will remain intact as unassigned tests.`}
                  </p>
                  {deleteModal.error && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {deleteModal.error}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={deleteModal.isDeleting}
                    onClick={() => setDeleteModal((prev) => ({ ...prev, step: 1 }))}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    Go Back
                  </button>
                  <button
                    type="button"
                    disabled={deleteModal.isDeleting}
                    onClick={handleExecuteDelete}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 disabled:opacity-50"
                  >
                    {deleteModal.isDeleting
                      ? deleteModal.targetType === "folder"
                        ? "Deleting Folder..."
                        : "Processing..."
                      : deleteModal.targetType === "folder"
                      ? "Permanently Delete Folder"
                      : deleteModal.attemptCount && deleteModal.attemptCount > 0
                      ? "Confirm Archival & Unassign"
                      : "Permanently Delete Test"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* EDIT TEST NAME & SECTION DURATION MODAL (Part 5) */}
      {editTitleModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-slate-800 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <Pencil className="w-4 h-4 text-[#173F7A]" />
                <h2 className="text-base font-bold text-slate-900">Edit Test Name &amp; Duration</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditTitleModal({
                    isOpen: false,
                    testId: "",
                    currentTitle: "",
                    newTitle: "",
                    currentDurationMinutes: 180,
                    newDurationMinutes: 180,
                    isSaving: false,
                    error: null,
                  })
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTestTitle} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Test Title *
                </label>
                <input
                  type="text"
                  required
                  value={editTitleModal.newTitle}
                  onChange={(e) =>
                    setEditTitleModal((prev) => ({ ...prev, newTitle: e.target.value }))
                  }
                  placeholder="e.g. JEE Main 2026 — Full Mock Test #1"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#173F7A] focus:bg-white font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Section Duration (Minutes) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={720}
                  value={editTitleModal.newDurationMinutes}
                  onChange={(e) =>
                    setEditTitleModal((prev) => ({
                      ...prev,
                      newDurationMinutes: parseInt(e.target.value, 10) || 1,
                    }))
                  }
                  placeholder="e.g. 180 or 200"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#173F7A] focus:bg-white font-medium"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Current duration: {editTitleModal.currentDurationMinutes} minutes. Updating synchronises across all assigned folders and active student timers (Remaining = Updated Duration - Elapsed Time).
                </span>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                <p className="font-semibold text-blue-950">Safe Modification Guarantee:</p>
                <p className="mt-0.5 text-blue-800">
                  Test ID, question mappings, question order, marking scheme, and student saved answers remain strictly preserved. Ongoing attempts recalculate remaining time from their original start time.
                </p>
              </div>

              {editTitleModal.error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {editTitleModal.error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={editTitleModal.isSaving}
                  onClick={() =>
                    setEditTitleModal({
                      isOpen: false,
                      testId: "",
                      currentTitle: "",
                      newTitle: "",
                      currentDurationMinutes: 180,
                      newDurationMinutes: 180,
                      isSaving: false,
                      error: null,
                    })
                  }
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editTitleModal.isSaving}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white transition-colors shadow-sm disabled:opacity-50"
                >
                  {editTitleModal.isSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* SHARE / MANAGE FOLDERS MODAL */}
      {manageFoldersModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-slate-800 animate-fadeIn max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <FolderPlus className="w-4 h-4 text-[#173F7A]" />
                <h2 className="text-base font-bold text-slate-900">Share / Manage Folders</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setManageFoldersModal((prev) => ({ ...prev, isOpen: false }))
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-4 flex-1">
              {/* Test Name */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Test Name
                </span>
                <span className="text-sm font-bold text-[#173F7A] mt-0.5 block">
                  {manageFoldersModal.testTitle}
                </span>
              </div>

              {/* Currently Assigned Folders */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Currently Assigned Folders
                </label>
                {manageFoldersModal.selectedFolderIds.length === 0 ? (
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
                    This test is currently not assigned to any folder.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    {manageFoldersModal.selectedFolderIds.map((fId) => {
                      const fObj = manageFoldersModal.availableFolders.find((f) => f.id === fId);
                      return (
                        <span
                          key={fId}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 text-xs font-semibold border border-blue-200"
                        >
                          <Folder className="w-3 h-3 text-blue-700" />
                          <span>{fObj?.name || "Folder"}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setManageFoldersModal((prev) => ({
                                ...prev,
                                selectedFolderIds: prev.selectedFolderIds.filter((id) => id !== fId),
                              }));
                            }}
                            className="text-blue-600 hover:text-rose-600 ml-0.5 transition-colors"
                            title="Remove from this folder"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add to Folders (Checkboxes) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Add to Folders / Select Folder Membership
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {manageFoldersModal.selectedFolderIds.length} folder(s) selected
                  </span>
                </div>

                {manageFoldersModal.isLoading ? (
                  <div className="p-6 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                    <span>Loading available folders...</span>
                  </div>
                ) : manageFoldersModal.availableFolders.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                    No folders created yet. Please create a folder first in Test &amp; Question Bank.
                  </div>
                ) : (
                  <div className="max-h-52 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                    {manageFoldersModal.availableFolders.map((folder) => {
                      const isChecked = manageFoldersModal.selectedFolderIds.includes(folder.id);
                      return (
                        <label
                          key={folder.id}
                          className={`flex items-center justify-between p-3 cursor-pointer text-xs transition-colors hover:bg-slate-50 ${
                            isChecked ? "bg-blue-50/60 font-semibold" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setManageFoldersModal((prev) => ({
                                    ...prev,
                                    selectedFolderIds: [...prev.selectedFolderIds, folder.id],
                                  }));
                                } else {
                                  setManageFoldersModal((prev) => ({
                                    ...prev,
                                    selectedFolderIds: prev.selectedFolderIds.filter((id) => id !== folder.id),
                                  }));
                                }
                              }}
                              className="rounded border-slate-300 text-[#173F7A] focus:ring-[#173F7A]"
                            />
                            <div className="flex items-center gap-1.5">
                              <Folder className="w-3.5 h-3.5 text-slate-400" />
                              <span className="text-slate-800">{folder.name}</span>
                            </div>
                          </div>
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            {folder.exam_category}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Data Safety Notice */}
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-[11px] text-emerald-900 leading-relaxed">
                <p className="font-semibold text-emerald-950">Resource Assignment Guarantee:</p>
                <p className="mt-0.5 text-emerald-800">
                  Assigning this test to folders allows it to be assigned to batches and students through centralized Resource Assignment. Existing questions, solutions, and attempt history are 100% preserved.
                </p>
              </div>

              {manageFoldersModal.error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                  {manageFoldersModal.error}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
              <button
                type="button"
                disabled={manageFoldersModal.isSaving}
                onClick={() =>
                  setManageFoldersModal((prev) => ({ ...prev, isOpen: false }))
                }
                className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={manageFoldersModal.isSaving || manageFoldersModal.isLoading}
                onClick={handleSaveManageFolders}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
              >
                {manageFoldersModal.isSaving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Folders...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Folder Memberships</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESHUFFLE SECTION / QUESTIONS MODAL */}
      {reshuffleModal.isOpen && reshuffleModal.test && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-slate-800 animate-fadeIn max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2 text-purple-700">
                <ArrowLeftRight className="w-4 h-4 text-purple-600" />
                <h2 className="text-base font-bold text-slate-900">
                  {reshuffleModal.mode === "questions" ? "Reshuffle Questions" : "Reshuffle Section"}
                </h2>
              </div>
              <button
                type="button"
                disabled={reshuffleModal.isProcessing}
                onClick={() =>
                  setReshuffleModal((prev) => ({
                    ...prev,
                    isOpen: false,
                    error: null,
                    successResult: null,
                  }))
                }
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-4 flex-1">
              {/* Test Name & Exam Type */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Target Test
                  </span>
                  <span className="text-sm font-bold text-[#173F7A] mt-0.5 block line-clamp-1">
                    {reshuffleModal.test.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200 shrink-0">
                    {reshuffleModal.test.exam_type}
                  </span>
                  {reshuffleModal.availableQuestionOrders.length > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {reshuffleModal.availableQuestionOrders.length} Qs
                    </span>
                  )}
                </div>
              </div>

              {/* Active Attempts Warning */}
              {reshuffleModal.hasActiveAttempts && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-rose-900">
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                    <span>Active Student Attempts in Progress</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed">
                    There are currently {reshuffleModal.activeAttemptsCount} student(s) actively taking this test.
                    Reshuffling is disabled until all active sessions have been submitted to avoid disrupting students.
                  </p>
                </div>
              )}

              {/* Mode Selector Tabs (only shown before success) */}
              {!reshuffleModal.successResult && (
                <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() =>
                      setReshuffleModal((prev) => ({
                        ...prev,
                        mode: "sections",
                        error: null,
                      }))
                    }
                    disabled={reshuffleModal.isProcessing}
                    className={`flex-1 py-1.5 px-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      reshuffleModal.mode === "sections"
                        ? "bg-white text-purple-900 shadow-xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-purple-600" />
                    <span>Reshuffle Complete Sections</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReshuffleModal((prev) => ({
                        ...prev,
                        mode: "questions",
                        error: null,
                      }))
                    }
                    disabled={reshuffleModal.isProcessing}
                    className={`flex-1 py-1.5 px-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                      reshuffleModal.mode === "questions"
                        ? "bg-white text-purple-900 shadow-xs border border-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 text-purple-600" />
                    <span>Reshuffle Questions</span>
                  </button>
                </div>
              )}

              {/* Success Result View */}
              {reshuffleModal.successResult ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <div className="flex items-center gap-2 font-bold text-emerald-950 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>Reshuffle Completed Successfully!</span>
                    </div>
                    <p className="mt-1.5 text-xs text-emerald-800 leading-relaxed">
                      {reshuffleModal.successResult.message}
                    </p>
                  </div>

                  {reshuffleModal.mode === "sections" && reshuffleModal.successResult.details && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <p className="font-bold text-slate-700">Updated Section Assignments:</p>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded-lg bg-white border border-slate-200">
                          <span className="text-slate-500 block">{reshuffleModal.subject1}</span>
                          <span className="font-bold text-purple-700 text-sm">
                            {reshuffleModal.successResult.details.exchangedCounts?.[reshuffleModal.subject1] ?? 0} Questions
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-slate-200">
                          <span className="text-slate-500 block">{reshuffleModal.subject2}</span>
                          <span className="font-bold text-purple-700 text-sm">
                            {reshuffleModal.successResult.details.exchangedCounts?.[reshuffleModal.subject2] ?? 0} Questions
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 italic mt-1">
                        Unrelated subject sections remain strictly unchanged. All question options, diagrams, solutions, and IDs were preserved.
                      </p>
                    </div>
                  )}

                  {reshuffleModal.mode === "questions" && reshuffleModal.successResult.details?.exchangedPairs && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <p className="font-bold text-slate-700">Exchanged Question Numbers:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {reshuffleModal.successResult.details.exchangedPairs.map(
                          (pair: { from: number; to: number }, idx: number) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-purple-800"
                            >
                              Question {pair.from} ↔ Question {pair.to}
                            </span>
                          )
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 italic mt-1">
                        Question positions have been exchanged. All original question content, images, options, answers, and solutions remain 100% intact.
                      </p>
                    </div>
                  )}
                </div>
              ) : reshuffleModal.mode === "sections" ? (
                /* OPTION A: RESHUFFLE COMPLETE SECTIONS FORM */
                <form onSubmit={handleExecuteReshuffle} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    {/* First Subject Section */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        First Subject Section
                      </label>
                      <select
                        value={reshuffleModal.subject1}
                        onChange={(e) => {
                          const val = e.target.value;
                          setReshuffleModal((prev) => {
                            const newSubject2 =
                              prev.subject2 === val
                                ? prev.availableSubjects.find((s) => s.name !== val)?.name || ""
                                : prev.subject2;
                            return { ...prev, subject1: val, subject2: newSubject2, error: null };
                          });
                        }}
                        disabled={reshuffleModal.isProcessing || reshuffleModal.isLoadingDetails}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white font-medium"
                      >
                        {reshuffleModal.availableSubjects.map((s) => (
                          <option key={s.name} value={s.name}>
                            {s.name} {s.questionCount > 0 ? `(${s.questionCount} Qs)` : "(0 Qs)"}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Second Subject Section */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Second Subject Section
                      </label>
                      <select
                        value={reshuffleModal.subject2}
                        onChange={(e) =>
                          setReshuffleModal((prev) => ({ ...prev, subject2: e.target.value, error: null }))
                        }
                        disabled={reshuffleModal.isProcessing || reshuffleModal.isLoadingDetails}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-purple-600 focus:bg-white font-medium"
                      >
                        {reshuffleModal.availableSubjects
                          .filter((s) => s.name !== reshuffleModal.subject1)
                          .map((s) => (
                            <option key={s.name} value={s.name}>
                              {s.name} {s.questionCount > 0 ? `(${s.questionCount} Qs)` : "(0 Qs)"}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* Operation Preview Card */}
                  <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 text-[11px] text-purple-950 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-purple-900">
                      <ArrowLeftRight className="w-4 h-4 text-purple-600 shrink-0" />
                      <span>Confirm Section Reshuffle Preview</span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-white/80 border border-purple-200/80 flex items-center justify-between text-xs font-semibold">
                      <span className="text-purple-800">
                        {reshuffleModal.subject1}{" "}
                        <span className="text-[10px] text-slate-500">
                          ({reshuffleModal.availableSubjects.find((s) => s.name === reshuffleModal.subject1)?.questionCount ?? 0} Qs)
                        </span>
                      </span>
                      <ArrowLeftRight className="w-3.5 h-3.5 text-purple-600 shrink-0 mx-2" />
                      <span className="text-purple-800">
                        {reshuffleModal.subject2}{" "}
                        <span className="text-[10px] text-slate-500">
                          ({reshuffleModal.availableSubjects.find((s) => s.name === reshuffleModal.subject2)?.questionCount ?? 0} Qs)
                        </span>
                      </span>
                    </div>

                    <ul className="space-y-1 text-purple-900/90 leading-relaxed text-[11px] list-disc list-inside">
                      <li>Complete question contents and associated diagrams, options, and solutions will be exchanged.</li>
                      <li>Relative question ordering within each section is strictly preserved.</li>
                      <li>Other subject sections remain completely untouched.</li>
                      <li>Existing question IDs and historical student attempts remain intact.</li>
                    </ul>
                  </div>

                  {reshuffleModal.error && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {reshuffleModal.error}
                    </div>
                  )}
                </form>
              ) : (
                /* OPTION B: RESHUFFLE QUESTIONS FORM */
                <form onSubmit={handleExecuteReshuffle} className="space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Question Number Pairs
                      </label>
                      <button
                        type="button"
                        onClick={handleAddQuestionPair}
                        disabled={reshuffleModal.isProcessing}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Pair</span>
                      </button>
                    </div>

                    {reshuffleModal.questionPairs.map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5"
                      >
                        <span className="text-xs font-bold text-slate-600 shrink-0 sm:w-16">
                          Pair {idx + 1}:
                        </span>

                        <div className="flex items-center gap-2 flex-1">
                          <select
                            value={pair.from}
                            onChange={(e) =>
                              handleUpdateQuestionPair(
                                pair.id,
                                "from",
                                e.target.value === "" ? "" : parseInt(e.target.value, 10)
                              )
                            }
                            disabled={reshuffleModal.isProcessing}
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-purple-600"
                          >
                            <option value="">Select Question</option>
                            {reshuffleModal.availableQuestionOrders.map((num) => (
                              <option key={num} value={num}>
                                Question {num}
                              </option>
                            ))}
                          </select>

                          <ArrowLeftRight className="w-3.5 h-3.5 text-purple-600 shrink-0" />

                          <select
                            value={pair.to}
                            onChange={(e) =>
                              handleUpdateQuestionPair(
                                pair.id,
                                "to",
                                e.target.value === "" ? "" : parseInt(e.target.value, 10)
                              )
                            }
                            disabled={reshuffleModal.isProcessing}
                            className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-white border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-1 focus:ring-purple-600"
                          >
                            <option value="">Select Question</option>
                            {reshuffleModal.availableQuestionOrders.map((num) => (
                              <option key={num} value={num}>
                                Question {num}
                              </option>
                            ))}
                          </select>
                        </div>

                        {reshuffleModal.questionPairs.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestionPair(pair.id)}
                            disabled={reshuffleModal.isProcessing}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 self-end sm:self-auto"
                            title="Remove pair"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Question Reshuffle Preview Card */}
                  <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 text-[11px] text-purple-950 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-purple-900">
                      <ArrowLeftRight className="w-4 h-4 text-purple-600 shrink-0" />
                      <span>Confirm Question Reshuffling Preview</span>
                    </div>

                    <p className="text-purple-900 leading-relaxed">
                      You are about to exchange the positions of the following questions:
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {reshuffleModal.questionPairs
                        .filter((p) => p.from !== "" && p.to !== "")
                        .map((p, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-purple-200 text-xs font-bold text-purple-900"
                          >
                            Question {p.from} ↔ Question {p.to}
                          </span>
                        ))}
                    </div>

                    <p className="text-purple-900/80 text-[10px] italic mt-1 leading-relaxed">
                      This operation exchanges question positions only. Existing question content, images, options, answers, and solutions will remain strictly unchanged.
                    </p>
                  </div>

                  {reshuffleModal.error && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {reshuffleModal.error}
                    </div>
                  )}
                </form>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
              {reshuffleModal.successResult ? (
                <button
                  type="button"
                  onClick={() =>
                    setReshuffleModal((prev) => ({
                      ...prev,
                      isOpen: false,
                      error: null,
                      successResult: null,
                    }))
                  }
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-sm"
                >
                  Done
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={reshuffleModal.isProcessing}
                    onClick={() =>
                      setReshuffleModal((prev) => ({
                        ...prev,
                        isOpen: false,
                        error: null,
                      }))
                    }
                    className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={
                      reshuffleModal.isProcessing ||
                      reshuffleModal.hasActiveAttempts ||
                      (reshuffleModal.mode === "sections"
                        ? !reshuffleModal.subject1 ||
                          !reshuffleModal.subject2 ||
                          reshuffleModal.subject1 === reshuffleModal.subject2
                        : reshuffleModal.questionPairs.length === 0 ||
                          reshuffleModal.questionPairs.some(
                            (p) => p.from === "" || p.to === "" || p.from === p.to
                          ))
                    }
                    onClick={handleExecuteReshuffle}
                    className="px-4 py-2 text-xs font-bold rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-colors shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {reshuffleModal.isProcessing ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>
                          {reshuffleModal.mode === "questions"
                            ? "Exchanging Questions..."
                            : "Exchanging Sections..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>
                          {reshuffleModal.mode === "questions"
                            ? "Confirm Question Reshuffle"
                            : "Confirm Section Reshuffle"}
                        </span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
      {role === "super_admin" && (
        <TestManagerPasswordModal
          open={showTmPasswordModal}
          onClose={() => setShowTmPasswordModal(false)}
        />
      )}
    </div>
  );
}