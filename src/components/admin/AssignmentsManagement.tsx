"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Share2,
  Folder,
  FileText,
  Users,
  GraduationCap,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Ban,
  RefreshCw,
  Calendar,
  Layers,
  Check,
  Trash2,
  AlertTriangle,
  AlertOctagon,
  X,
  FileQuestion,
  BrainCircuit,
  FileSpreadsheet,
} from "lucide-react";

interface Assignment {
  id: string;
  category?: string; // 'TEST' | 'MIND_MAP' | 'FORMULA_SHEET' | 'RESOURCE'
  source_table?: "test_assignments" | "resource_assignments";
  assignment_type: "FOLDER" | "RESOURCE" | "TEST";
  target_type: "BATCH" | "STUDENT";
  folder_id?: string;
  resource_id?: string;
  test_id?: string;
  batch_id?: string;
  student_id?: string;
  status: "active" | "revoked";
  assigned_at: string;
  notes?: string;
  item_name?: string;
  target_name?: string;
  resource_folders?: {
    id: string;
    name: string;
    exam_category: string;
  };
  test_folders?: {
    id: string;
    name: string;
    exam_category: string;
  };
  study_resources?: {
    id: string;
    title: string;
    resource_type: string;
    subject: string;
    chapter: string;
  };
  tests?: {
    id: string;
    title: string;
    exam_type: string;
    duration_minutes: number;
    total_marks: number;
    is_published: boolean;
  };
  batches?: {
    id: string;
    name: string;
    academic_year: string;
  };
  students?: {
    id: string;
    student_id: string;
    full_name: string;
    email: string;
  };
}

interface BatchOption {
  id: string;
  name: string;
  academic_year?: string;
  courses?: { name: string; exam_category: string };
}

interface StudentOption {
  id: string;
  student_id: string;
  full_name: string;
  email: string;
  batch_id?: string;
  is_active: boolean;
  payment_status: string;
}

interface FolderOption {
  id: string;
  name: string;
  exam_category: string;
  subject?: string;
}

interface TestFolderOption {
  id: string;
  name: string;
  exam_category: string;
}

interface TestOption {
  id: string;
  folder_id?: string;
  title: string;
  exam_type: string;
  duration_minutes: number;
  total_marks: number;
  is_published: boolean;
}

export default function AssignmentsManagement() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [resourceFolders, setResourceFolders] = useState<FolderOption[]>([]);
  const [testFolders, setTestFolders] = useState<TestFolderOption[]>([]);
  const [tests, setTests] = useState<TestOption[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [targetTypeFilter, setTargetTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Assignment Modal State
  const [showModal, setShowModal] = useState(false);
  const [targetType, setTargetType] = useState<"BATCH" | "STUDENT">("BATCH");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");

  // Three Independent Resource Categories (All Optional, at least 1 required)
  const [selectedTestFolderId, setSelectedTestFolderId] = useState("");
  const [selectedTestId, setSelectedTestId] = useState("");
  const [selectedMindMapFolderId, setSelectedMindMapFolderId] = useState("");
  const [selectedFormulaSheetFolderId, setSelectedFormulaSheetFolderId] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Two-Step Deletion Modal State
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    step: 1 | 2;
    assignment: Assignment | null;
    isDeleting: boolean;
    error: string | null;
  }>({
    isOpen: false,
    step: 1,
    assignment: null,
    isDeleting: false,
    error: null,
  });

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [asRes, bRes, sRes, rfRes, tfRes, tRes] = await Promise.all([
        fetch("/api/admin/resources/assignments"),
        fetch("/api/admin/batches"),
        fetch("/api/admin/students?limit=200"),
        fetch("/api/admin/resources/folders"),
        fetch("/api/admin/tests/folders"),
        fetch("/api/admin/tests"),
      ]);

      const asData = await asRes.json();
      const bData = await bRes.json();
      const sData = await sRes.json();
      const rfData = await rfRes.json();
      const tfData = await tfRes.json();
      const tData = await tRes.json();

      if (asData.success) setAssignments(asData.assignments || []);
      if (bData.success) {
        const bList = bData.batches || [];
        setBatches(bList);
        setSelectedBatchId((prev) => prev || (bList[0]?.id || ""));
      }
      if (sData.success) setStudents(sData.students || []);
      if (rfData.success) setResourceFolders(rfData.folders || []);
      if (tfData.success) setTestFolders(tfData.folders || []);
      if (tData.success) {
        const tList = (tData.tests || []).filter((t: TestOption) => t.is_published);
        setTests(tList);
      }
    } catch {
      setError("Failed to load assignment data from database");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation: At least one category must have a valid selection
    const hasTest = Boolean(selectedTestFolderId || selectedTestId);
    const hasMindMap = Boolean(selectedMindMapFolderId);
    const hasFormulaSheet = Boolean(selectedFormulaSheetFolderId);

    if (!hasTest && !hasMindMap && !hasFormulaSheet) {
      setError("Please select at least one resource category to assign (Tests, Mind Maps, or Formula Sheets).");
      return;
    }

    if (targetType === "BATCH" && !selectedBatchId) {
      setError("Please select a target batch.");
      return;
    }

    if (targetType === "STUDENT" && selectedStudentIds.length === 0) {
      setError("Please select at least one student.");
      return;
    }

    setIsSubmitting(true);

    const payload = {
      targetType,
      batchId: targetType === "BATCH" ? selectedBatchId : null,
      studentIds: targetType === "STUDENT" ? selectedStudentIds : [],
      testFolderId: selectedTestFolderId || null,
      testId: selectedTestId || null,
      mindMapsFolderId: selectedMindMapFolderId || null,
      formulaSheetsFolderId: selectedFormulaSheetFolderId || null,
      notes,
    };

    try {
      const res = await fetch("/api/admin/resources/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(data.message || "Assignment saved successfully!");
        setShowModal(false);
        setSelectedStudentIds([]);
        setSelectedTestFolderId("");
        setSelectedTestId("");
        setSelectedMindMapFolderId("");
        setSelectedFormulaSheetFolderId("");
        setNotes("");
        fetchData();
      } else {
        setError(data.error || "Failed to create assignment");
      }
    } catch {
      setError("Network error while creating assignment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (assignment: Assignment) => {
    const action = assignment.status === "active" ? "revoke" : "reactivate";
    try {
      const res = await fetch("/api/admin/resources/assignments", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: assignment.id, action }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message);
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to update assignment status");
    }
  };

  // Two-Step Deletion Execution
  const handleExecuteDelete = async () => {
    if (!deleteModal.assignment) return;
    setDeleteModal((prev) => ({ ...prev, isDeleting: true, error: null }));

    try {
      const { id, source_table } = deleteModal.assignment;
      const res = await fetch(`/api/admin/resources/assignments?id=${id}&table=${source_table || ""}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMessage(data.message || "Assignment removed successfully.");
        setDeleteModal({ isOpen: false, step: 1, assignment: null, isDeleting: false, error: null });
        fetchData();
      } else {
        setDeleteModal((prev) => ({
          ...prev,
          isDeleting: false,
          error: data.error || "Failed to delete assignment.",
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

  const filteredAssignments = assignments.filter((a) => {
    const targetMatch = targetTypeFilter === "all" || a.target_type === targetTypeFilter;
    const statusMatch = statusFilter === "all" || a.status === statusFilter;
    const catMatch =
      categoryFilter === "all" ||
      (categoryFilter === "TEST" && a.category === "TEST") ||
      (categoryFilter === "MIND_MAP" && a.category === "MIND_MAP") ||
      (categoryFilter === "FORMULA_SHEET" && a.category === "FORMULA_SHEET");

    const itemName = a.item_name || a.resource_folders?.name || a.tests?.title || a.study_resources?.title || "";
    const targetName = a.target_name || a.batches?.name || a.students?.full_name || "";
    const searchMatch =
      itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      targetName.toLowerCase().includes(searchQuery.toLowerCase());

    return targetMatch && statusMatch && catMatch && searchMatch;
  });

  const eligibleStudents = students.filter((s) => {
    const q = studentSearch.toLowerCase();
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  // Filter tests by selected test folder if applicable
  const availableTestsForFolder = selectedTestFolderId
    ? tests.filter((t) => t.folder_id === selectedTestFolderId)
    : tests;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-500 text-xs font-semibold mb-2">
            <Share2 className="w-3.5 h-3.5" />
            Centralized Curriculum Access &amp; Entitlements
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Resource Assignments
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Single central assignment portal: Grant Tests, Mind Maps, and Formula Sheets to batches or individual students.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all shadow-md shadow-[#173F7A]/20"
        >
          <Plus className="w-4 h-4" />
          Assign Resources
        </button>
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
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-sm">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search material or student..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Categories</option>
            <option value="TEST">Tests &amp; Question Bank</option>
            <option value="MIND_MAP">Mind Maps</option>
            <option value="FORMULA_SHEET">Formula Sheets</option>
          </select>

          {/* Target Type Filter */}
          <select
            value={targetTypeFilter}
            onChange={(e) => setTargetTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Targets</option>
            <option value="BATCH">Batch Cohorts</option>
            <option value="STUDENT">Individual Students</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="revoked">Revoked</option>
          </select>

          <button
            onClick={fetchData}
            title="Refresh"
            className="p-1.5 rounded-xl border border-border/50 bg-card hover:bg-muted/50 text-muted-foreground transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium">Loading assignments from Supabase...</p>
        </div>
      ) : filteredAssignments.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
          <Share2 className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-semibold text-foreground">No assignments recorded</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Click &ldquo;Assign Resources&rdquo; above to grant access to a batch or individual student.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/30 border-b border-border/50 text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Material / Scope</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Target Type</th>
                  <th className="py-3 px-4">Assigned On</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredAssignments.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/20 transition-colors">
                    {/* Category */}
                    <td className="py-3 px-4">
                      {a.category === "TEST" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
                          <FileQuestion className="w-3 h-3 text-blue-600" />
                          Test / CBT
                        </span>
                      ) : a.category === "MIND_MAP" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px] bg-purple-50 text-purple-700 border border-purple-200">
                          <BrainCircuit className="w-3 h-3 text-purple-600" />
                          Mind Map
                        </span>
                      ) : a.category === "FORMULA_SHEET" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                          <FileSpreadsheet className="w-3 h-3 text-amber-700" />
                          Formula Sheet
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-semibold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                          <Layers className="w-3 h-3" />
                          Resource Folder
                        </span>
                      )}
                    </td>

                    {/* Material Title / Name */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {a.assignment_type === "FOLDER" ? (
                          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600">
                            <Folder className="w-3.5 h-3.5" />
                          </div>
                        ) : (
                          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600">
                            <FileText className="w-3.5 h-3.5" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-foreground">
                            {a.item_name || "Assigned Material"}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {a.assignment_type === "FOLDER"
                              ? "Entire Folder (Syncs all current & future items)"
                              : a.category === "TEST"
                              ? "Individual CBT Test"
                              : "Individual Document"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Target Name */}
                    <td className="py-3 px-4">
                      {a.target_type === "BATCH" ? (
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <GraduationCap className="w-3.5 h-3.5 text-primary" />
                          <span>{a.target_name || a.batches?.name || "Batch"}</span>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-foreground">
                            <Users className="w-3.5 h-3.5 text-indigo-500" />
                            <span>{a.students?.full_name || a.target_name || "Student"}</span>
                          </div>
                          {a.students?.student_id && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {a.students.student_id}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    {/* Scope */}
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-muted/60 text-foreground border border-border/50 uppercase">
                        {a.target_type}
                      </span>
                    </td>

                    {/* Assigned On */}
                    <td className="py-3 px-4 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-muted-foreground/70" />
                        {new Date(a.assigned_at).toLocaleDateString()}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          a.status === "active"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-destructive/10 text-destructive"
                        }`}
                      >
                        {a.status === "active" ? (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            Active
                          </>
                        ) : (
                          <>
                            <Ban className="w-2.5 h-2.5" />
                            Revoked
                          </>
                        )}
                      </span>
                    </td>

                    {/* Actions: Revoke/Reactivate + Delete with 2-step confirmation */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleStatus(a)}
                          className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                            a.status === "active"
                              ? "hover:bg-amber-500/10 text-muted-foreground hover:text-amber-600"
                              : "hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-600"
                          }`}
                        >
                          {a.status === "active" ? "Revoke" : "Reactivate"}
                        </button>

                        <button
                          onClick={() =>
                            setDeleteModal({
                              isOpen: true,
                              step: 1,
                              assignment: a,
                              isDeleting: false,
                              error: null,
                            })
                          }
                          className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors"
                          title="Delete Assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NEW THREE-CATEGORY ASSIGNMENT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-bold text-[#173F7A]">
                  Resource Assignment Portal
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select target audience and configure any combination of the three study categories.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAssignment} className="mt-4 space-y-5">
              {/* TARGET AUDIENCE SECTION */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Target Audience: *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetType("BATCH")}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                      targetType === "BATCH"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Select Batch</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        Entire cohort students
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetType("STUDENT")}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all ${
                      targetType === "STUDENT"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Users className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Individual Student</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        Specific candidate account(s)
                      </p>
                    </div>
                  </button>
                </div>

                {targetType === "BATCH" ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Batch Cohort *
                    </label>
                    <select
                      value={selectedBatchId}
                      onChange={(e) => setSelectedBatchId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    >
                      {batches.length === 0 ? (
                        <option value="" disabled>No active batches found</option>
                      ) : (
                        batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.academic_year || "Current Year"})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Search &amp; Select Student(s) *
                    </label>
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search by name, student ID, or email..."
                      className="w-full px-3 py-1.5 text-xs rounded-xl bg-white border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    />
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 divide-y divide-slate-100">
                      {eligibleStudents.length === 0 ? (
                        <p className="text-xs text-slate-400 p-2 text-center">No students found</p>
                      ) : (
                        eligibleStudents.map((s) => {
                          const isSelected = selectedStudentIds.includes(s.id);
                          return (
                            <label
                              key={s.id}
                              className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer text-xs ${
                                isSelected ? "bg-blue-50 text-[#173F7A] font-semibold" : "hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {
                                  if (isSelected) {
                                    setSelectedStudentIds((prev) => prev.filter((id) => id !== s.id));
                                  } else {
                                    setSelectedStudentIds((prev) => [...prev, s.id]);
                                  }
                                }}
                                className="w-3.5 h-3.5 rounded text-[#173F7A] border-slate-300 focus:ring-[#173F7A]"
                              />
                              <div className="flex-1 flex items-center justify-between">
                                <span>{s.full_name}</span>
                                <span className="font-mono text-[10px] text-slate-400">{s.student_id}</span>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Selected: <span className="font-bold text-[#173F7A]">{selectedStudentIds.length}</span> student(s)
                    </p>
                  </div>
                )}
              </div>

              {/* THREE INDEPENDENT RESOURCE CATEGORIES */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Resource Selection (All Categories Optional):
                  </span>
                  <span className="text-[10px] font-medium text-slate-500">
                    Select 1, 2, or all 3
                  </span>
                </div>

                {/* CATEGORY A: TEST & QUESTION BANK */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700">
                      <FileQuestion className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        A. Test &amp; Question Bank
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Assign an entire folder (dynamic updates) or a single individual test
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Folder Selector */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Select Test Folder:
                      </label>
                      <select
                        value={selectedTestFolderId}
                        onChange={(e) => {
                          setSelectedTestFolderId(e.target.value);
                          // Reset individual test if not in selected folder
                          setSelectedTestId("");
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                      >
                        <option value="">-- None / Do Not Assign --</option>
                        {testFolders.map((tf) => (
                          <option key={tf.id} value={tf.id}>
                            {tf.name} ({tf.exam_category})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Individual Test Selector */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Option: Select Individual Test:
                      </label>
                      <select
                        value={selectedTestId}
                        onChange={(e) => setSelectedTestId(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                      >
                        <option value="">-- None (Assign Entire Folder) --</option>
                        {availableTestsForFolder.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.title} ({t.exam_type})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* CATEGORY B: MIND MAPS */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-purple-100 text-purple-700">
                      <BrainCircuit className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        B. Mind Maps
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Select a mind map folder (automatically syncs all current and future mind maps)
                      </p>
                    </div>
                  </div>

                  <div>
                    <select
                      value={selectedMindMapFolderId}
                      onChange={(e) => setSelectedMindMapFolderId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    >
                      <option value="">-- None / Do Not Assign --</option>
                      {resourceFolders.map((rf) => (
                        <option key={rf.id} value={rf.id}>
                          {rf.name} ({rf.exam_category}{rf.subject ? ` • ${rf.subject}` : ""})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* CATEGORY C: FORMULA SHEETS */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-100 text-amber-800">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        C. Formula Sheets
                      </h4>
                      <p className="text-[10px] text-slate-500">
                        Select a formula sheet folder (automatically syncs all current and future formula sheets)
                      </p>
                    </div>
                  </div>

                  <div>
                    <select
                      value={selectedFormulaSheetFolderId}
                      onChange={(e) => setSelectedFormulaSheetFolderId(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    >
                      <option value="">-- None / Do Not Assign --</option>
                      {resourceFolders.map((rf) => (
                        <option key={rf.id} value={rf.id}>
                          {rf.name} ({rf.exam_category}{rf.subject ? ` • ${rf.subject}` : ""})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Optional Assignment Notes:
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Term 1 syllabus unlock"
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all shadow-md shadow-[#173F7A]/20 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving Assignments...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm Assignment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TWO-STEP DELETION CONFIRMATION MODAL */}
      {deleteModal.isOpen && deleteModal.assignment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            {deleteModal.step === 1 ? (
              <>
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="text-center space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200">
                    Step 1 of 2: Confirm Assignment Removal
                  </span>
                  <h3 className="text-base font-bold text-slate-800 mt-2">
                    Remove Assignment Access?
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    You are removing access for:
                  </p>
                  <div className="my-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-left space-y-1">
                    <p>
                      <span className="font-semibold text-slate-500">Material:</span>{" "}
                      <span className="font-bold text-slate-800">
                        {deleteModal.assignment.item_name}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-500">Target:</span>{" "}
                      <span className="font-bold text-slate-800">
                        {deleteModal.assignment.target_name}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-500">Category:</span>{" "}
                      <span className="font-medium text-slate-700">
                        {deleteModal.assignment.category}
                      </span>
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Removing this assignment will revoke access for the target students. The original test, folder, mind map, or formula sheet will <strong>NOT</strong> be deleted.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteModal({ isOpen: false, step: 1, assignment: null, isDeleting: false, error: null })
                    }
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteModal((prev) => ({ ...prev, step: 2 }))}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                  >
                    Proceed to Final Confirmation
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
                    Are you absolutely sure?
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    This operation will permanently delete this assignment record from the database. Please confirm that you understand the consequences.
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
                    onClick={() =>
                      setDeleteModal({ isOpen: false, step: 1, assignment: null, isDeleting: false, error: null })
                    }
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteModal.isDeleting}
                    onClick={handleExecuteDelete}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-md shadow-rose-600/20 disabled:opacity-50"
                  >
                    {deleteModal.isDeleting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Yes, Permanently Remove</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
