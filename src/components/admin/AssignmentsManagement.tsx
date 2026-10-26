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
} from "lucide-react";

interface Assignment {
  id: string;
  assignment_type: "FOLDER" | "RESOURCE";
  target_type: "BATCH" | "STUDENT";
  folder_id?: string;
  resource_id?: string;
  batch_id?: string;
  student_id?: string;
  status: "active" | "revoked";
  assigned_at: string;
  notes?: string;
  resource_folders?: {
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

interface ResourceOption {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  resource_type: string;
}

export default function AssignmentsManagement() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [folders, setFolders] = useState<FolderOption[]>([]);
  const [resources, setResources] = useState<ResourceOption[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [targetTypeFilter, setTargetTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Assignment Modal
  const [showModal, setShowModal] = useState(false);
  const [assignmentType, setAssignmentType] = useState<"FOLDER" | "RESOURCE">("FOLDER");
  const [targetType, setTargetType] = useState<"BATCH" | "STUDENT">("BATCH");
  const [selectedFolderId, setSelectedFolderId] = useState("");
  const [selectedResourceId, setSelectedResourceId] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [asRes, bRes, sRes, fRes, rRes] = await Promise.all([
        fetch("/api/admin/resources/assignments"),
        fetch("/api/admin/batches"),
        fetch("/api/admin/students?limit=200"),
        fetch("/api/admin/resources/folders"),
        fetch("/api/admin/resources"),
      ]);

      const asData = await asRes.json();
      const bData = await bRes.json();
      const sData = await sRes.json();
      const fData = await fRes.json();
      const rData = await rRes.json();

      if (asData.success) setAssignments(asData.assignments || []);
      if (bData.success) {
        const bList = bData.batches || [];
        setBatches(bList);
        setSelectedBatchId((prev) => prev || (bList[0]?.id || ""));
      }
      if (sData.success) setStudents(sData.students || []);
      if (fData.success) {
        const fList = fData.folders || [];
        setFolders(fList);
        setSelectedFolderId((prev) => prev || (fList[0]?.id || ""));
      }
      if (rData.success) {
        const rList = rData.resources || [];
        setResources(rList);
        setSelectedResourceId((prev) => prev || (rList[0]?.id || ""));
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
    setIsSubmitting(true);
    setError(null);

    const payload = {
      assignmentType,
      targetType,
      folderId: assignmentType === "FOLDER" ? selectedFolderId : null,
      resourceId: assignmentType === "RESOURCE" ? selectedResourceId : null,
      batchId: targetType === "BATCH" ? selectedBatchId : null,
      studentIds: targetType === "STUDENT" ? selectedStudentIds : [],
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
        setNotes("");
        fetchData();
      } else {
        setError(data.error);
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

  const filteredAssignments = assignments.filter((a) => {
    const targetMatch =
      targetTypeFilter === "all" || a.target_type === targetTypeFilter;
    const statusMatch = statusFilter === "all" || a.status === statusFilter;
    const itemName =
      a.assignment_type === "FOLDER"
        ? a.resource_folders?.name || ""
        : a.study_resources?.title || "";
    const targetName =
      a.target_type === "BATCH"
        ? a.batches?.name || ""
        : `${a.students?.full_name || ""} ${a.students?.student_id || ""}`;
    const searchMatch =
      itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      targetName.toLowerCase().includes(searchQuery.toLowerCase());
    return targetMatch && statusMatch && searchMatch;
  });

  const eligibleStudents = students.filter((s) => {
    const q = studentSearch.toLowerCase();
    return (
      s.full_name.toLowerCase().includes(q) ||
      s.student_id.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-500 text-xs font-semibold mb-2">
            <Share2 className="w-3.5 h-3.5" />
            Curriculum Access & Entitlements
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Resource Assignments
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Grant study materials and full folder trees to entire cohorts or specific enrolled students.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          Assign Resource / Folder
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

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assignments..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          <select
            value={targetTypeFilter}
            onChange={(e) => setTargetTypeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Targets</option>
            <option value="BATCH">Batch Cohorts</option>
            <option value="STUDENT">Individual Students</option>
          </select>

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
            Click &ldquo;Assign Resource / Folder&rdquo; above to grant access to a batch or individual student.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/30 border-b border-border/50 text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Study Material</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Scope</th>
                  <th className="py-3 px-4">Assigned On</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredAssignments.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/20 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {a.assignment_type === "FOLDER" ? (
                          <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                            <Folder className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-500">
                            <FileText className="w-4 h-4" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-foreground">
                            {a.assignment_type === "FOLDER"
                              ? a.resource_folders?.name || "Folder"
                              : a.study_resources?.title || "Resource"}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {a.assignment_type === "FOLDER"
                              ? `Folder (${a.resource_folders?.exam_category || "All"})`
                              : `${a.study_resources?.subject} • ${a.study_resources?.chapter}`}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      {a.target_type === "BATCH" ? (
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <GraduationCap className="w-3.5 h-3.5 text-primary" />
                          <span>{a.batches?.name || "Unassigned Batch"}</span>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-foreground">
                            <Users className="w-3.5 h-3.5 text-indigo-500" />
                            <span>{a.students?.full_name || "Student"}</span>
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {a.students?.student_id}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-muted/60 text-foreground border border-border/50 uppercase">
                        {a.target_type}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-muted-foreground/70" />
                        {new Date(a.assigned_at).toLocaleDateString()}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          a.status === "active"
                            ? "bg-emerald-500/10 text-emerald-500"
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

                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggleStatus(a)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          a.status === "active"
                            ? "hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                            : "hover:bg-emerald-500/10 text-muted-foreground hover:text-emerald-500"
                        }`}
                      >
                        {a.status === "active" ? "Revoke Access" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#173F7A]">
              New Study Resource Assignment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign materials with automatic synchronization to cohort members.
            </p>

            <form onSubmit={handleCreateAssignment} className="mt-5 space-y-4">
              {/* Step 1: Select Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  1. What would you like to assign? *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAssignmentType("FOLDER")}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all ${
                      assignmentType === "FOLDER"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Folder className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Entire Folder</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        Auto-syncs all current & future items
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAssignmentType("RESOURCE")}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all ${
                      assignmentType === "RESOURCE"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <FileText className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Single Resource</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        One mind map or formula sheet
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Step 2: Choose folder or resource */}
              {assignmentType === "FOLDER" ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Resource Folder *
                  </label>
                  <select
                    value={selectedFolderId}
                    onChange={(e) => setSelectedFolderId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    {folders.length === 0 ? (
                      <option value="" disabled>No resource folders available</option>
                    ) : (
                      folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({f.exam_category})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Study Resource *
                  </label>
                  <select
                    value={selectedResourceId}
                    onChange={(e) => setSelectedResourceId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    {resources.length === 0 ? (
                      <option value="" disabled>No study resources available</option>
                    ) : (
                      resources.map((r) => (
                        <option key={r.id} value={r.id}>
                          [{r.subject}] {r.title} ({r.chapter})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Step 3: Target Type */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  2. Who should receive this material? *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetType("BATCH")}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all ${
                      targetType === "BATCH"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <GraduationCap className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Entire Batch</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        All students in cohort
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTargetType("STUDENT")}
                    className={`flex items-center gap-2 p-3 rounded-xl border text-left transition-all ${
                      targetType === "STUDENT"
                        ? "border-[#173F7A] bg-blue-50 text-[#173F7A] font-bold shadow-xs"
                        : "border-slate-200 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <Users className="w-4 h-4 text-[#173F7A]" />
                    <div>
                      <p className="text-xs font-bold text-[#173F7A]">Individual Students</p>
                      <p className="text-[10px] text-slate-500 font-normal">
                        Selective grant
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Step 4: Pick Batch or Students */}
              {targetType === "BATCH" ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Target Batch *
                  </label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    {batches.length === 0 ? (
                      <option value="" disabled>No active batches available</option>
                    ) : (
                      batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.academic_year || "2026-2027"})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Select Enrolled Student(s) *
                  </label>
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search by student name or ID..."
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 mb-2 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                  <div className="max-h-36 overflow-y-auto space-y-1 rounded-xl border border-slate-200 p-2 bg-slate-50">
                    {eligibleStudents.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-2">
                        No students match search.
                      </p>
                    ) : (
                      eligibleStudents.map((s) => {
                        const isSelected = selectedStudentIds.includes(s.id);
                        return (
                          <div
                            key={s.id}
                            onClick={() => {
                              setSelectedStudentIds((prev) =>
                                isSelected
                                  ? prev.filter((id) => id !== s.id)
                                  : [...prev, s.id]
                              );
                            }}
                            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer text-xs transition-colors ${
                              isSelected
                                ? "bg-blue-100/70 border border-blue-300 text-[#173F7A] font-semibold"
                                : "hover:bg-white text-slate-700 border border-transparent"
                            }`}
                          >
                            <div>
                              <p className="font-semibold text-slate-900">{s.full_name}</p>
                              <p className="font-mono text-[10px] text-slate-500">
                                {s.student_id} • {s.payment_status}
                              </p>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-[#173F7A]" />}
                          </div>
                        );
                      })
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    {selectedStudentIds.length} student(s) selected
                  </span>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Assignment Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Assigned for Week 4 Revision"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              {/* Submit */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    (targetType === "STUDENT" && selectedStudentIds.length === 0) ||
                    (assignmentType === "FOLDER" && !selectedFolderId) ||
                    (assignmentType === "RESOURCE" && !selectedResourceId) ||
                    (targetType === "BATCH" && !selectedBatchId)
                  }
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Assigning..." : "Confirm Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
