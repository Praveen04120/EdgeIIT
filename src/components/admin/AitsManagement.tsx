"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Folder,
  FolderPlus,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Pencil,
  Layers,
  X,
  FileQuestion,
} from "lucide-react";

interface AitsFolder {
  id: string;
  name: string;
  description: string | null;
  trackKey: string;
  examCategory: "JEE" | "NEET" | "BOTH";
  isActive: boolean;
  displayOrder: number;
  schedulePublishedAt: string | null;
  assignedBatchIds: string[];
  isDefault: boolean;
}

interface AitsPaper {
  testId: string;
  aitsFolderId: string;
  sequenceNumber: number;
  scheduledDate: string | null;
  windowStartIst: string;
  windowEndIst: string;
  isSchedulePublished: boolean;
  publishedAt: string | null;
  title: string;
  description: string | null;
  examType: "JEE" | "NEET";
  durationMinutes: number;
  totalMarks: number;
  defaultPositiveMarks: number;
  defaultNegativeMarks: number;
  questionCount: number;
  attemptCount: number;
  projectedDate: string;
}

interface BatchOption {
  id: string;
  name: string;
}

interface SchedulePlanItem {
  sequenceNumber: number;
  testId: string;
  title: string;
  questionCount: number;
  attemptCount: number;
  scheduledDate: string;
  formattedDate: string;
  windowLabel: string;
  alreadyPublished: boolean;
}

interface AitsManagementProps {
  onEditTestQuestions: (testId: string) => void;
  role?: "super_admin" | "test_manager";
}

export default function AitsManagement({
  onEditTestQuestions,
  role = "super_admin",
}: AitsManagementProps) {
  const [aitsTab, setAitsTab] = useState<"tests" | "folders">("tests");
  const [folders, setFolders] = useState<AitsFolder[]>([]);
  const [papers, setPapers] = useState<AitsPaper[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create paper modal state
  const [showPaperModal, setShowPaperModal] = useState(false);
  const [paperForm, setPaperForm] = useState({
    aitsFolderId: "",
    title: "",
    description: "",
    examType: "JEE" as "JEE" | "NEET",
    durationMinutes: 180,
    totalMarks: 300,
    defaultPositiveMarks: 4,
    defaultNegativeMarks: 1,
    sequenceNumber: "",
  });
  const [isSavingPaper, setIsSavingPaper] = useState(false);

  // Edit AITS Test Name & Duration Modal State (reuses existing PUT /api/admin/tests)
  const [editDurationModal, setEditDurationModal] = useState<{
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

  // Create / edit folder modal state
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [editingFolder, setEditingFolder] = useState<AitsFolder | null>(null);
  const [folderForm, setFolderForm] = useState({
    name: "",
    description: "",
    examCategory: "BOTH" as "JEE" | "NEET" | "BOTH",
    assignedBatchIds: [] as string[],
  });
  const [isSavingFolder, setIsSavingFolder] = useState(false);

  // Publish preview modal state
  const [publishModal, setPublishModal] = useState<{
    isOpen: boolean;
    folder: AitsFolder | null;
    plan: SchedulePlanItem[];
    warnings: string[];
    alreadyPublished: boolean;
    isLoading: boolean;
    isPublishing: boolean;
    error: string | null;
  }>({
    isOpen: false,
    folder: null,
    plan: [],
    warnings: [],
    alreadyPublished: false,
    isLoading: false,
    isPublishing: false,
    error: null,
  });

  const fetchAitsData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/aits");
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Unable to load AITS records.");
      } else {
        const fetchedFolders: AitsFolder[] = data.folders || [];
        setFolders(fetchedFolders);
        setPapers(data.papers || []);
        setBatches(data.batches || []);
        setSelectedFolderId((prev) =>
          prev && fetchedFolders.some((f) => f.id === prev)
            ? prev
            : fetchedFolders[0]?.id || ""
        );
      }
    } catch {
      setError("Network error while loading AITS management.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAitsData();
  }, [fetchAitsData]);

  const activeFolder = folders.find((f) => f.id === selectedFolderId) || null;
  const folderPapers = papers
    .filter((p) => (selectedFolderId ? p.aitsFolderId === selectedFolderId : true))
    .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  const openCreatePaperModal = () => {
    const targetFolder = activeFolder || folders[0];
    const defaultExamType = targetFolder?.examCategory === "NEET" ? "NEET" : "JEE";
    const existingForFolder = papers.filter((p) => p.aitsFolderId === targetFolder?.id);
    const usedSeq = new Set(existingForFolder.map((p) => p.sequenceNumber));
    let nextSeq = 1;
    while (usedSeq.has(nextSeq) && nextSeq <= 20) nextSeq++;

    setPaperForm({
      aitsFolderId: targetFolder?.id || "",
      title: targetFolder
        ? `${targetFolder.name.replace(" AITS", "")} — AITS Mock #${nextSeq}`
        : `AITS Mock #${nextSeq}`,
      description: "",
      examType: defaultExamType,
      durationMinutes: defaultExamType === "NEET" ? 200 : 180,
      totalMarks: defaultExamType === "NEET" ? 720 : 300,
      defaultPositiveMarks: 4,
      defaultNegativeMarks: 1,
      sequenceNumber: nextSeq <= 20 ? String(nextSeq) : "",
    });
    setShowPaperModal(true);
  };

  const handleSaveAitsDurationAndTitle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDurationModal.testId) return;
    const trimmed = editDurationModal.newTitle.trim();
    if (!trimmed) {
      setEditDurationModal((prev) => ({ ...prev, error: "Test title cannot be empty." }));
      return;
    }
    const parsedDuration = parseInt(String(editDurationModal.newDurationMinutes), 10);
    if (isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 720) {
      setEditDurationModal((prev) => ({
        ...prev,
        error: "Duration must be between 1 and 720 minutes.",
      }));
      return;
    }

    setEditDurationModal((prev) => ({ ...prev, isSaving: true, error: null }));
    try {
      const res = await fetch("/api/admin/tests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editDurationModal.testId,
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
        setSuccessMsg(`AITS paper updated successfully!${activeSyncMsg}`);
        setEditDurationModal({
          isOpen: false,
          testId: "",
          currentTitle: "",
          newTitle: "",
          currentDurationMinutes: 180,
          newDurationMinutes: 180,
          isSaving: false,
          error: null,
        });
        await fetchAitsData();
      } else {
        setEditDurationModal((prev) => ({
          ...prev,
          isSaving: false,
          error: data.error || "Failed updating AITS duration.",
        }));
      }
    } catch {
      setEditDurationModal((prev) => ({
        ...prev,
        isSaving: false,
        error: "Network error updating AITS paper.",
      }));
    }
  };

  const handleCreatePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPaper(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_paper",
          ...paperForm,
          sequenceNumber: paperForm.sequenceNumber ? Number(paperForm.sequenceNumber) : undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed creating AITS test.");
      } else {
        setShowPaperModal(false);
        setSuccessMsg("AITS test paper created. Click Edit Questions to add questions.");
        await fetchAitsData();
      }
    } catch {
      setError("Network error while creating AITS paper.");
    } finally {
      setIsSavingPaper(false);
    }
  };

  const handleReorder = async (testId: string, direction: "up" | "down") => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reorder_paper", testId, direction }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed reordering AITS paper.");
      } else {
        setSuccessMsg("AITS sequence order updated.");
        await fetchAitsData();
      }
    } catch {
      setError("Network error while reordering.");
    }
  };

  const handleDeletePaper = async (paper: AitsPaper) => {
    if (!confirm(`Delete "${paper.title}" (AITS #${paper.sequenceNumber})? This cannot be undone.`)) {
      return;
    }
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/aits?test_id=${encodeURIComponent(paper.testId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Could not delete AITS test.");
      } else {
        setSuccessMsg(`Deleted "${paper.title}".`);
        await fetchAitsData();
      }
    } catch {
      setError("Network error while deleting AITS test.");
    }
  };

  const handlePublishSinglePaper = async (paper: AitsPaper) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish_paper",
          testId: paper.testId,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed publishing AITS paper.");
      } else {
        setSuccessMsg(
          `Published AITS #${paper.sequenceNumber} ("${paper.title}") for ${data.scheduledDate || paper.projectedDate}.`
        );
        await fetchAitsData();
      }
    } catch {
      setError("Network error while publishing AITS paper.");
    }
  };

  const handleUnpublishSinglePaper = async (paper: AitsPaper) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "unpublish_paper",
          testId: paper.testId,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed unpublishing AITS paper.");
      } else {
        setSuccessMsg(`Moved AITS #${paper.sequenceNumber} ("${paper.title}") back to draft.`);
        await fetchAitsData();
      }
    } catch {
      setError("Network error while updating AITS paper.");
    }
  };

  const openPublishPreview = async (folder: AitsFolder) => {
    setPublishModal({
      isOpen: true,
      folder,
      plan: [],
      warnings: [],
      alreadyPublished: false,
      isLoading: true,
      isPublishing: false,
      error: null,
    });
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview_schedule", folderId: folder.id }),
      });
      const data = await res.json();
      if (!data.success) {
        setPublishModal((prev) => ({
          ...prev,
          isLoading: false,
          error: data.error || "Schedule validation failed.",
        }));
      } else {
        setPublishModal((prev) => ({
          ...prev,
          isLoading: false,
          plan: data.plan || [],
          warnings: data.warnings || [],
          alreadyPublished: Boolean(data.alreadyPublished),
        }));
      }
    } catch {
      setPublishModal((prev) => ({
        ...prev,
        isLoading: false,
        error: "Network error preparing AITS schedule preview.",
      }));
    }
  };

  const handleConfirmPublishSchedule = async () => {
    if (!publishModal.folder) return;
    setPublishModal((prev) => ({ ...prev, isPublishing: true, error: null }));
    try {
      const res = await fetch("/api/admin/aits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish_schedule",
          folderId: publishModal.folder.id,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setPublishModal((prev) => ({
          ...prev,
          isPublishing: false,
          error: data.error || "Failed publishing AITS schedule.",
        }));
      } else {
        setPublishModal((prev) => ({ ...prev, isOpen: false, isPublishing: false }));
        setSuccessMsg(
          data.alreadyPublished
            ? `AITS schedule for "${publishModal.folder.name}" is already up to date.`
            : `Published 20-week Sunday AITS schedule for "${publishModal.folder.name}" starting Sunday, 13 Dec 2026.`
        );
        await fetchAitsData();
      }
    } catch {
      setPublishModal((prev) => ({
        ...prev,
        isPublishing: false,
        error: "Network error publishing schedule.",
      }));
    }
  };

  const openFolderModal = (folder?: AitsFolder) => {
    if (folder) {
      setEditingFolder(folder);
      setFolderForm({
        name: folder.name,
        description: folder.description || "",
        examCategory: folder.examCategory,
        assignedBatchIds: folder.assignedBatchIds || [],
      });
    } else {
      setEditingFolder(null);
      setFolderForm({
        name: "",
        description: "",
        examCategory: "BOTH",
        assignedBatchIds: [],
      });
    }
    setShowFolderModal(true);
  };

  const handleSaveFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingFolder(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const folderPayload =
        role === "super_admin"
          ? folderForm
          : {
              name: folderForm.name,
              description: folderForm.description,
              examCategory: folderForm.examCategory,
            };
      const res = await fetch("/api/admin/aits", {
        method: editingFolder ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingFolder
            ? { folderId: editingFolder.id, ...folderPayload }
            : { action: "create_folder", ...folderPayload }
        ),
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed saving AITS folder.");
      } else {
        setShowFolderModal(false);
        setSuccessMsg(
          editingFolder ? "AITS folder updated." : `Created AITS folder "${folderForm.name}".`
        );
        await fetchAitsData();
      }
    } catch {
      setError("Network error while saving folder.");
    } finally {
      setIsSavingFolder(false);
    }
  };

  const handleDeleteFolder = async (folder: AitsFolder) => {
    if (!confirm(`Delete custom AITS folder "${folder.name}"?`)) return;
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/admin/aits?folder_id=${encodeURIComponent(folder.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Unable to delete folder.");
      } else {
        setSuccessMsg(`Deleted AITS folder "${folder.name}".`);
        await fetchAitsData();
      }
    } catch {
      setError("Network error while deleting folder.");
    }
  };

  return (
    <div className="space-y-5">
      {/* AITS Sub-navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#173F7A]/5 border border-[#173F7A]/20">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#173F7A]" />
            <h2 className="text-base sm:text-lg font-extrabold text-[#173F7A]">
              All India Test Series (AITS) Manager
            </h2>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            Upload and publish weekly AITS papers incrementally (up to 20 per folder) starting{" "}
            <strong className="text-slate-900">Sunday, 13 Dec 2026</strong> (9:00 AM – 3:00 PM IST window; configurable duration per test).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchAitsData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => openFolderModal()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-800"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New AITS Folder
          </button>
          <button
            type="button"
            onClick={openCreatePaperModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add AITS Paper
          </button>
        </div>
      </div>

      {/* Dedicated 2 Tabs inside AITS: Tests (default) and Folders */}
      <div className="flex items-center gap-2 border-b border-border/40">
        <button
          type="button"
          onClick={() => setAitsTab("tests")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            aitsTab === "tests"
              ? "border-[#173F7A] text-[#173F7A]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileQuestion className="w-4 h-4" />
          Tests ({folderPapers.length})
        </button>
        <button
          type="button"
          onClick={() => setAitsTab("folders")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            aitsTab === "folders"
              ? "border-[#173F7A] text-[#173F7A]"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Folder className="w-4 h-4" />
          Folders ({folders.length})
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {aitsTab === "tests" ? (
        <div className="space-y-4">
          {/* Folder Selector & Publish Readiness Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                AITS Series Folder:
              </label>
              <select
                value={selectedFolderId}
                onChange={(e) => setSelectedFolderId(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl bg-muted/40 border border-border/70 text-foreground focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
              >
                {folders.map((f) => {
                  const count = papers.filter((p) => p.aitsFolderId === f.id).length;
                  return (
                    <option key={f.id} value={f.id}>
                      {f.name} ({count}/20 papers)
                    </option>
                  );
                })}
              </select>

              {activeFolder && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                    folderPapers.length === 20
                      ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                      : "bg-amber-50 text-amber-800 border-amber-300"
                  }`}
                >
                  {folderPapers.length} / 20 Papers
                </span>
              )}
              {activeFolder?.schedulePublishedAt && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-[#173F7A] border border-blue-200 inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Schedule Published
                </span>
              )}
            </div>

            {activeFolder && (
              <button
                type="button"
                onClick={() => openPublishPreview(activeFolder)}
                disabled={folderPapers.length === 0}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  folderPapers.length > 0
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    : "bg-slate-200 text-slate-500 cursor-not-allowed"
                }`}
                title={
                  folderPapers.length > 0
                    ? "Preview & Publish Uploaded AITS Papers"
                    : "Upload at least 1 paper first"
                }
              >
                <Send className="w-3.5 h-3.5" />
                {activeFolder.schedulePublishedAt
                  ? `Publish Uploaded Papers (${folderPapers.length})`
                  : "Publish Schedule"}
              </button>
            )}
          </div>

          {/* Papers List */}
          {isLoading ? (
            <div className="p-10 text-center text-sm text-muted-foreground">Loading AITS tests...</div>
          ) : folderPapers.length === 0 ? (
            <div className="p-10 text-center rounded-2xl border border-dashed border-border bg-card space-y-2">
              <Layers className="w-8 h-8 text-muted-foreground mx-auto opacity-60" />
              <p className="text-sm font-bold text-foreground">
                No AITS papers uploaded in {activeFolder?.name || "this folder"} yet
              </p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Click &quot;Add AITS Paper&quot; to upload and publish AITS papers #1 through #20 incrementally.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <th className="px-4 py-3">Seq</th>
                      <th className="px-4 py-3">AITS Paper</th>
                      <th className="px-4 py-3">Questions &amp; Marks</th>
                      <th className="px-4 py-3">Scheduled Sunday (IST)</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50 text-xs">
                    {folderPapers.map((paper, idx) => (
                      <tr key={paper.testId} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-mono font-extrabold text-[#173F7A] whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <span>#{paper.sequenceNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleReorder(paper.testId, "up")}
                              disabled={idx === 0}
                              title="Move Earlier"
                              className="p-1 rounded hover:bg-muted disabled:opacity-30"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReorder(paper.testId, "down")}
                              disabled={idx === folderPapers.length - 1}
                              title="Move Later"
                              className="p-1 rounded hover:bg-muted disabled:opacity-30"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-foreground">{paper.title}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {paper.examType} &bull; {paper.durationMinutes} min &bull; +{paper.defaultPositiveMarks}/-{paper.defaultNegativeMarks}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-foreground">
                            {paper.questionCount} Questions
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {paper.totalMarks} Marks &bull; {paper.attemptCount} Attempt(s)
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-foreground">
                            {paper.scheduledDate || paper.projectedDate}
                            {!paper.isSchedulePublished && (
                              <span className="ml-1 text-[10px] text-amber-600">(Projected)</span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            9:00 AM – 3:00 PM IST
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {paper.isSchedulePublished ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Published
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Draft (Pending Publish)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                          {paper.isSchedulePublished ? (
                            <button
                              type="button"
                              onClick={() => handleUnpublishSinglePaper(paper)}
                              disabled={paper.attemptCount > 0}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 font-bold text-[11px] disabled:opacity-40"
                              title={
                                paper.attemptCount > 0
                                  ? "Cannot unpublish paper with student attempts"
                                  : "Unpublish paper"
                              }
                            >
                              Unpublish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePublishSinglePaper(paper)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                              title={`Publish for ${paper.projectedDate}`}
                            >
                              <Send className="w-3 h-3" />
                              Publish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setEditDurationModal({
                                isOpen: true,
                                testId: paper.testId,
                                currentTitle: paper.title,
                                newTitle: paper.title,
                                currentDurationMinutes: paper.durationMinutes || (paper.examType === "NEET" ? 200 : 180),
                                newDurationMinutes: paper.durationMinutes || (paper.examType === "NEET" ? 200 : 180),
                                isSaving: false,
                                error: null,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold text-[11px]"
                            title="Edit Test Name & Duration"
                          >
                            <Clock className="w-3 h-3" />
                            Edit Duration
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTestQuestions(paper.testId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#173F7A] text-white hover:bg-[#1E4D8F] font-bold text-[11px]"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit Questions
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePaper(paper)}
                            disabled={paper.attemptCount > 0}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold text-[11px] disabled:opacity-40"
                            title={
                              paper.attemptCount > 0
                                ? "Cannot delete paper with student attempts"
                                : "Delete paper"
                            }
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Folders Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {folders.map((folder) => {
            const count = papers.filter((p) => p.aitsFolderId === folder.id).length;
            return (
              <div
                key={folder.id}
                className="p-5 rounded-2xl bg-card border border-border/60 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-[#173F7A]/10 text-[#173F7A]">
                        <Folder className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-foreground">{folder.name}</h3>
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {folder.examCategory} Track &bull; {folder.isDefault ? "Default AITS Series" : "Custom Folder"}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                        count === 20
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {count} / 20 Papers
                    </span>
                  </div>
                  {folder.description && (
                    <p className="text-xs text-muted-foreground">{folder.description}</p>
                  )}
                  {role === "super_admin" && folder.assignedBatchIds.length > 0 && (
                    <div className="text-[11px] text-slate-600">
                      Extra Assigned Batches:{" "}
                      {folder.assignedBatchIds
                        .map((id) => batches.find((b) => b.id === id)?.name || id)
                        .join(", ")}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/50">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolderId(folder.id);
                      setAitsTab("tests");
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F]"
                  >
                    Open Tests ({count})
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openPublishPreview(folder)}
                      disabled={count === 0}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-40"
                    >
                      Publish ({count})
                    </button>
                    <button
                      type="button"
                      onClick={() => openFolderModal(folder)}
                      className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-foreground"
                      title="Edit folder"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {!folder.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDeleteFolder(folder)}
                        className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        title="Delete custom folder"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create AITS Paper Modal */}
      {showPaperModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">Create AITS Test Paper</h3>
              <button
                type="button"
                onClick={() => setShowPaperModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePaper} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">AITS Folder</label>
                <select
                  value={paperForm.aitsFolderId}
                  onChange={(e) => {
                    const f = folders.find((item) => item.id === e.target.value);
                    const ex = f?.examCategory === "NEET" ? "NEET" : "JEE";
                    setPaperForm({
                      ...paperForm,
                      aitsFolderId: e.target.value,
                      examType: ex,
                      durationMinutes: ex === "NEET" ? 200 : 180,
                      totalMarks: ex === "NEET" ? 720 : 300,
                    });
                  }}
                  required
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Paper Title</label>
                  <input
                    type="text"
                    required
                    value={paperForm.title}
                    onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sequence # (1-20)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={paperForm.sequenceNumber}
                    onChange={(e) => setPaperForm({ ...paperForm, sequenceNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exam Type</label>
                  <select
                    value={paperForm.examType}
                    onChange={(e) => {
                      const nextEx = e.target.value as "JEE" | "NEET";
                      setPaperForm({
                        ...paperForm,
                        examType: nextEx,
                        durationMinutes: nextEx === "NEET" ? 200 : 180,
                        totalMarks: nextEx === "NEET" ? 720 : 300,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                  >
                    <option value="JEE">JEE</option>
                    <option value="NEET">NEET</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Marks</label>
                  <input
                    type="number"
                    min={1}
                    value={paperForm.totalMarks}
                    onChange={(e) =>
                      setPaperForm({ ...paperForm, totalMarks: Number(e.target.value) || 300 })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={720}
                    value={paperForm.durationMinutes}
                    onChange={(e) =>
                      setPaperForm({
                        ...paperForm,
                        durationMinutes: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    placeholder="180 (JEE) / 200 (NEET)"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Syllabus / Paper Description
                </label>
                <textarea
                  rows={2}
                  value={paperForm.description}
                  onChange={(e) => setPaperForm({ ...paperForm, description: e.target.value })}
                  placeholder="Optional syllabus notes for this weekly AITS test..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPaperModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPaper}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F] disabled:opacity-50"
                >
                  {isSavingPaper ? "Creating..." : "Create AITS Paper"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit AITS Test Name & Duration Modal (reuses existing PUT /api/admin/tests pipeline) */}
      {editDurationModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <Clock className="w-4 h-4" />
                <h3 className="text-base font-extrabold text-slate-900">Edit AITS Test Name &amp; Duration</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditDurationModal({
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
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAitsDurationAndTitle} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Test Title *</label>
                <input
                  type="text"
                  required
                  value={editDurationModal.newTitle}
                  onChange={(e) =>
                    setEditDurationModal((prev) => ({ ...prev, newTitle: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Duration (Minutes) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={720}
                  value={editDurationModal.newDurationMinutes}
                  onChange={(e) =>
                    setEditDurationModal((prev) => ({
                      ...prev,
                      newDurationMinutes: parseInt(e.target.value, 10) || 1,
                    }))
                  }
                  placeholder="e.g. 180 or 200"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Current duration: {editDurationModal.currentDurationMinutes} minutes. Updating synchronises with ongoing attempts and sets future attempts cleanly for this paper only.
                </span>
              </div>

              {editDurationModal.error && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {editDurationModal.error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={editDurationModal.isSaving}
                  onClick={() =>
                    setEditDurationModal({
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
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editDurationModal.isSaving}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F] disabled:opacity-50"
                >
                  {editDurationModal.isSaving ? "Saving..." : "Save Duration & Title"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create / Edit AITS Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingFolder ? "Edit AITS Folder" : "Create Custom AITS Folder"}
              </h3>
              <button
                type="button"
                onClick={() => setShowFolderModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveFolder} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Folder Name</label>
                <input
                  type="text"
                  required
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  placeholder="e.g., JEE Dropper Intensive AITS"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Exam Category</label>
                <select
                  value={folderForm.examCategory}
                  onChange={(e) =>
                    setFolderForm({
                      ...folderForm,
                      examCategory: e.target.value as "JEE" | "NEET" | "BOTH",
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                >
                  <option value="JEE">JEE</option>
                  <option value="NEET">NEET</option>
                  <option value="BOTH">JEE &amp; NEET</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
                />
              </div>

              {role === "super_admin" && batches.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Extra Batch Access (for Custom Folders)
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl border border-slate-200 bg-slate-50">
                    {batches.map((b) => {
                      const checked = folderForm.assignedBatchIds.includes(b.id);
                      return (
                        <label
                          key={b.id}
                          className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...folderForm.assignedBatchIds, b.id]
                                : folderForm.assignedBatchIds.filter((id) => id !== b.id);
                              setFolderForm({ ...folderForm, assignedBatchIds: next });
                            }}
                          />
                          <span>{b.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingFolder}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F] disabled:opacity-50"
                >
                  {isSavingFolder ? "Saving..." : editingFolder ? "Update Folder" : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit AITS Test Name & Duration Modal (reuses existing PUT /api/admin/tests pipeline) */}
      {editDurationModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <Clock className="w-4 h-4" />
                <h3 className="text-base font-extrabold text-slate-900">Edit AITS Test Name &amp; Duration</h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditDurationModal({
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
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAitsDurationAndTitle} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Test Title *</label>
                <input
                  type="text"
                  required
                  value={editDurationModal.newTitle}
                  onChange={(e) =>
                    setEditDurationModal((prev) => ({ ...prev, newTitle: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Duration (Minutes) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={720}
                  value={editDurationModal.newDurationMinutes}
                  onChange={(e) =>
                    setEditDurationModal((prev) => ({
                      ...prev,
                      newDurationMinutes: parseInt(e.target.value, 10) || 1,
                    }))
                  }
                  placeholder="e.g. 180 or 200"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Current duration: {editDurationModal.currentDurationMinutes} minutes. Updating synchronises with ongoing attempts and sets future attempts cleanly for this paper only.
                </span>
              </div>

              {editDurationModal.error && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {editDurationModal.error}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={editDurationModal.isSaving}
                  onClick={() =>
                    setEditDurationModal({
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
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editDurationModal.isSaving}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F] disabled:opacity-50"
                >
                  {editDurationModal.isSaving ? "Saving..." : "Save Duration & Title"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Publish AITS Schedule Confirmation Modal */}
      {publishModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 shrink-0">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Publish AITS Papers — {publishModal.folder?.name}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Weekly Sunday CBT releases starting Sun, 13 Dec 2026 (publish individually or all uploaded papers at once)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPublishModal((prev) => ({ ...prev, isOpen: false }))}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {publishModal.isLoading ? (
                <div className="py-10 text-center text-xs text-slate-600">
                  Preparing AITS release schedule...
                </div>
              ) : publishModal.error ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold">
                  {publishModal.error}
                </div>
              ) : (
                <>
                  {publishModal.warnings.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-700" />
                        <span>Paper Readiness Warnings ({publishModal.warnings.length})</span>
                      </div>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                        {publishModal.warnings.slice(0, 5).map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                        {publishModal.warnings.length > 5 && (
                          <li>And {publishModal.warnings.length - 5} more...</li>
                        )}
                      </ul>
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[480px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-600 uppercase">
                        <tr>
                          <th className="px-3 py-2">#</th>
                          <th className="px-3 py-2">Paper</th>
                          <th className="px-3 py-2">Sunday Date (IST)</th>
                          <th className="px-3 py-2">Window</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {publishModal.plan.map((item) => (
                          <tr key={item.testId}>
                            <td className="px-3 py-2 font-mono font-bold text-[#173F7A]">
                              #{item.sequenceNumber}
                            </td>
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {item.title} ({item.questionCount} Qs)
                            </td>
                            <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">
                              {item.formattedDate}
                            </td>
                            <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                              {item.windowLabel}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-100 shrink-0">
              <button
                type="button"
                onClick={() => setPublishModal((prev) => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              {!publishModal.error && !publishModal.isLoading && (
                <button
                  type="button"
                  disabled={publishModal.isPublishing}
                  onClick={handleConfirmPublishSchedule}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {publishModal.isPublishing
                    ? "Publishing..."
                    : publishModal.alreadyPublished
                      ? "All Uploaded Papers Already Published"
                      : `Confirm & Publish (${publishModal.plan.length} Paper${publishModal.plan.length === 1 ? "" : "s"})`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
