"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileSpreadsheet,
  FolderPlus,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Archive,
  RefreshCw,
  Edit2,
  ExternalLink,
  BookOpen,
  Folder,
  Tag,
  Calculator,
  Trash2,
  AlertTriangle,
  AlertOctagon,
  X,
  ArrowRight,
} from "lucide-react";

interface ResourceFolder {
  id: string;
  name: string;
  description?: string;
  exam_category: string;
  subject?: string;
  is_active: boolean;
  resource_count: number;
}

interface FormulaSheetResource {
  id: string;
  folder_id?: string;
  title: string;
  resource_type: "FORMULA_SHEET";
  google_drive_url: string;
  exam_category: string;
  subject: string;
  chapter: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  resource_folders?: {
    id: string;
    name: string;
  };
}

export default function FormulaSheetsManagement() {
  const [activeTab, setActiveTab] = useState<"resources" | "folders">("resources");
  const [folders, setFolders] = useState<ResourceFolder[]>([]);
  const [resources, setResources] = useState<FormulaSheetResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [selectedExam, setSelectedExam] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Modals
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [editingResource, setEditingResource] = useState<FormulaSheetResource | null>(null);
  const [editingFolder, setEditingFolder] = useState<ResourceFolder | null>(null);

  // Form states
  const [folderForm, setFolderForm] = useState({
    name: "",
    examCategory: "JEE",
    subject: "",
    description: "",
  });

  const [resourceForm, setResourceForm] = useState({
    title: "",
    googleDriveUrl: "",
    folderId: "",
    examCategory: "JEE",
    subject: "Physics",
    chapter: "",
    description: "",
  });

  // Two-Step Delete Modals State
  const [deleteResourceModal, setDeleteResourceModal] = useState<{
    open: boolean;
    resource: FormulaSheetResource | null;
    step: 1 | 2;
    deleting: boolean;
    error: string | null;
  }>({
    open: false,
    resource: null,
    step: 1,
    deleting: false,
    error: null,
  });

  const [deleteFolderModal, setDeleteFolderModal] = useState<{
    open: boolean;
    folder: ResourceFolder | null;
    step: 1 | 2;
    deleting: boolean;
    error: string | null;
  }>({
    open: false,
    folder: null,
    step: 1,
    deleting: false,
    error: null,
  });

    const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [fRes, rRes] = await Promise.all([
        fetch("/api/admin/resources/folders"),
        fetch("/api/admin/resources?resource_type=FORMULA_SHEET"),
      ]);

      const fData = await fRes.json();
      const rData = await rRes.json();

      if (fData.success) {
        setFolders(fData.folders || []);
      } else {
        setError(fData.error || "Failed to load formula sheet folders");
      }

      if (rData.success) {
        setResources(rData.resources || []);
      } else {
        setError(rData.error || "Failed to load formula sheets");
      }
    } catch {
      setError("Network error while connecting to server");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (editingFolder) {
        const res = await fetch("/api/admin/resources/folders", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingFolder.id,
            name: folderForm.name,
            exam_category: folderForm.examCategory,
            subject: folderForm.subject,
            description: folderForm.description,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Formula sheet folder "${folderForm.name}" updated!`);
          setShowFolderModal(false);
          setEditingFolder(null);
          fetchData();
        } else {
          setError(data.error);
        }
      } else {
        const res = await fetch("/api/admin/resources/folders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(folderForm),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Formula sheet folder "${folderForm.name}" created!`);
          setShowFolderModal(false);
          setFolderForm({ name: "", examCategory: "JEE", subject: "", description: "" });
          fetchData();
        } else {
          setError(data.error);
        }
      }
    } catch {
      setError("Failed to save folder");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    if (
      !resourceForm.googleDriveUrl.includes("drive.google.com") &&
      !resourceForm.googleDriveUrl.includes("docs.google.com")
    ) {
      setError("Please provide a valid Google Drive URL (drive.google.com/...)");
      setIsSubmitting(false);
      return;
    }

    try {
      if (editingResource) {
        const res = await fetch("/api/admin/resources", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingResource.id,
            title: resourceForm.title,
            resource_type: "FORMULA_SHEET",
            google_drive_url: resourceForm.googleDriveUrl,
            folder_id: resourceForm.folderId || null,
            exam_category: resourceForm.examCategory,
            subject: resourceForm.subject,
            chapter: resourceForm.chapter,
            description: resourceForm.description,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Formula sheet updated successfully!`);
          setShowResourceModal(false);
          setEditingResource(null);
          fetchData();
        } else {
          setError(data.error);
        }
      } else {
        const res = await fetch("/api/admin/resources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...resourceForm,
            resourceType: "FORMULA_SHEET",
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Formula sheet "${resourceForm.title}" saved successfully!`);
          setShowResourceModal(false);
          setResourceForm({
            title: "",
            googleDriveUrl: "",
            folderId: folders[0]?.id || "",
            examCategory: "JEE",
            subject: "Physics",
            chapter: "",
            description: "",
          });
          fetchData();
        } else {
          setError(data.error);
        }
      }
    } catch {
      setError("Failed to save formula sheet");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleResourceStatus = async (resource: FormulaSheetResource) => {
    try {
      const res = await fetch("/api/admin/resources", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: resource.id,
          is_active: !resource.is_active,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Formula sheet is now ${!resource.is_active ? "Active" : "Archived"}`);
        fetchData();
      }
    } catch {
      setError("Failed to update status");
    }
  };

  const toggleFolderStatus = async (folder: ResourceFolder) => {
    try {
      const res = await fetch("/api/admin/resources/folders", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: folder.id,
          is_active: !folder.is_active,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Folder is now ${!folder.is_active ? "Active" : "Archived"}`);
        fetchData();
      }
    } catch {
      setError("Failed to update folder status");
    }
  };

  // Deletion Handlers
  const handleOpenDeleteResourceModal = (resource: FormulaSheetResource) => {
    setDeleteResourceModal({
      open: true,
      resource,
      step: 1,
      deleting: false,
      error: null,
    });
  };

  const handleConfirmDeleteResource = async () => {
    if (!deleteResourceModal.resource) return;
    setDeleteResourceModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      const res = await fetch(`/api/admin/resources?id=${deleteResourceModal.resource.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMessage(`Formula sheet "${deleteResourceModal.resource.title}" deleted successfully.`);
        setDeleteResourceModal({
          open: false,
          resource: null,
          step: 1,
          deleting: false,
          error: null,
        });
        fetchData();
      } else {
        setDeleteResourceModal((prev) => ({
          ...prev,
          deleting: false,
          error: data.error || "Failed to delete formula sheet.",
        }));
      }
    } catch {
      setDeleteResourceModal((prev) => ({
        ...prev,
        deleting: false,
        error: "Network error while connecting to server.",
      }));
    }
  };

  const handleOpenDeleteFolderModal = (folder: ResourceFolder) => {
    setDeleteFolderModal({
      open: true,
      folder,
      step: 1,
      deleting: false,
      error: null,
    });
  };

  const handleConfirmDeleteFolder = async () => {
    if (!deleteFolderModal.folder) return;
    setDeleteFolderModal((prev) => ({ ...prev, deleting: true, error: null }));
    try {
      const res = await fetch(`/api/admin/resources/folders?id=${deleteFolderModal.folder.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMessage(`Folder "${deleteFolderModal.folder.name}" deleted successfully.`);
        setDeleteFolderModal({
          open: false,
          folder: null,
          step: 1,
          deleting: false,
          error: null,
        });
        fetchData();
      } else {
        setDeleteFolderModal((prev) => ({
          ...prev,
          deleting: false,
          error: data.error || "Failed to delete folder.",
        }));
      }
    } catch {
      setDeleteFolderModal((prev) => ({
        ...prev,
        deleting: false,
        error: "Network error while connecting to server.",
      }));
    }
  };

    // Filtered
  const filteredResources = resources.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder =
      selectedFolder === "all" || r.folder_id === selectedFolder;
    const matchesExam =
      selectedExam === "all" || r.exam_category === selectedExam;
    const matchesSubject =
      selectedSubject === "all" || r.subject === selectedSubject;
    return matchesSearch && matchesFolder && matchesExam && matchesSubject;
  });

  const filteredFolders = folders.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.subject && f.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesExam =
      selectedExam === "all" || f.exam_category === selectedExam;
    return matchesSearch && matchesExam;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 text-xs font-semibold mb-2">
            <Calculator className="w-3.5 h-3.5" />
            High-Yield Equations & Quick Revision Sheets
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Formula Sheets
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize chapter-wise formula summaries and quick-reference cheat sheets linked directly to Google Drive.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingFolder(null);
              setFolderForm({ name: "", examCategory: "JEE", subject: "", description: "" });
              setShowFolderModal(true);
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-card hover:bg-muted/50 text-foreground transition-all shadow-sm"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New Folder
          </button>
          <button
            onClick={() => {
              setEditingResource(null);
              setResourceForm({
                title: "",
                googleDriveUrl: "",
                folderId: folders[0]?.id || "",
                examCategory: "JEE",
                subject: "Physics",
                chapter: "",
                description: "",
              });
              setShowResourceModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Add Formula Sheet
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40">
        <button
          onClick={() => setActiveTab("resources")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "resources"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Formula Sheets ({resources.length})
        </button>
        <button
          onClick={() => setActiveTab("folders")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "folders"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <Folder className="w-4 h-4" />
          Formula Sheet Folders ({folders.length})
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

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-sm">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Programs</option>
            <option value="JEE">JEE</option>
            <option value="NEET">NEET</option>
            <option value="FOUNDATION">Foundation</option>
          </select>

          {activeTab === "resources" && (
            <>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Subjects</option>
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Biology">Biology</option>
              </select>

              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none max-w-[150px] truncate"
              >
                <option value="all">All Folders</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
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

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium">Loading formula sheets from Supabase...</p>
        </div>
      ) : activeTab === "resources" ? (
        filteredResources.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
            <FileSpreadsheet className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No formula sheets found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add chapter-wise formula cheat sheets linked directly to your Google Drive destination.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredResources.map((res) => (
              <div
                key={res.id}
                className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-500 border border-blue-500/20">
                      <Tag className="w-2.5 h-2.5" />
                      Formula Sheet
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        res.is_active
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {res.is_active ? "Active" : "Archived"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground line-clamp-1">
                    {res.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{res.subject}</span>
                    <span>•</span>
                    <span className="truncate max-w-[150px]">{res.chapter}</span>
                  </div>

                  {res.resource_folders && (
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Folder className="w-3 h-3 text-muted-foreground/70" />
                      <span>{res.resource_folders.name}</span>
                    </div>
                  )}

                  {res.description && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                      {res.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between gap-2">
                  <a
                    href={res.google_drive_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <span>Test Drive Link</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingResource(res);
                        setResourceForm({
                          title: res.title,
                          googleDriveUrl: res.google_drive_url,
                          folderId: res.folder_id || "",
                          examCategory: res.exam_category,
                          subject: res.subject,
                          chapter: res.chapter,
                          description: res.description || "",
                        });
                        setShowResourceModal(true);
                      }}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs"
                      title="Edit Formula Sheet"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => toggleResourceStatus(res)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs"
                      title={res.is_active ? "Archive Formula Sheet" : "Activate Formula Sheet"}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleOpenDeleteResourceModal(res)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors text-xs"
                      title="Permanently Delete Formula Sheet"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-500 hover:text-red-700" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredFolders.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
          <Folder className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-semibold text-foreground">No formula sheet folders found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Create folders like &ldquo;JEE Class 11 — Chemistry Formula Sheets&rdquo; or &ldquo;NEET Physics Formula Sheets&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFolders.map((folder) => (
            <div
              key={folder.id}
              className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500">
                    {folder.exam_category}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      folder.is_active
                        ? "bg-emerald-500/10 text-emerald-500"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {folder.is_active ? "Active" : "Archived"}
                  </span>
                </div>

                <h3 className="text-base font-bold text-foreground">{folder.name}</h3>
                {folder.subject && (
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <BookOpen className="w-3 h-3 text-muted-foreground" />
                    Subject: {folder.subject}
                  </p>
                )}
                {folder.description && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                    {folder.description}
                  </p>
                )}

                <div className="mt-4 pt-3 border-t border-border/40 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Formula sheets inside:</span>
                  <span className="font-semibold text-foreground">
                    {folder.resource_count} Sheets
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-border/40">
                <button
                  onClick={() => {
                    setEditingFolder(folder);
                    setFolderForm({
                      name: folder.name,
                      examCategory: folder.exam_category,
                      subject: folder.subject || "",
                      description: folder.description || "",
                    });
                    setShowFolderModal(true);
                  }}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => toggleFolderStatus(folder)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs inline-flex items-center gap-1"
                >
                  <Archive className="w-3.5 h-3.5" />
                  {folder.is_active ? "Archive" : "Activate"}
                </button>
                <button
                  onClick={() => handleOpenDeleteFolderModal(folder)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors text-xs inline-flex items-center gap-1"
                  title="Permanently Delete Folder"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500 hover:text-red-700" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Formula Sheet Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#173F7A]">
              {editingResource ? "Edit Formula Sheet" : "Add Formula Sheet"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste the Google Drive share link and categorize by course, subject, and chapter.
            </p>

            <form onSubmit={handleCreateResource} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Course / Exam Category *
                  </label>
                  <select
                    value={resourceForm.examCategory}
                    onChange={(e) => setResourceForm({ ...resourceForm, examCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="JEE">JEE</option>
                    <option value="NEET">NEET</option>
                    <option value="FOUNDATION">Foundation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Folder (Optional)
                  </label>
                  <select
                    value={resourceForm.folderId}
                    onChange={(e) => setResourceForm({ ...resourceForm, folderId: e.target.value })}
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

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Formula Sheet Title *
                </label>
                <input
                  type="text"
                  required
                  value={resourceForm.title}
                  onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                  placeholder="e.g. Thermodynamics & Heat Transfer — Complete Formula Cheat Sheet"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Subject *
                  </label>
                  <select
                    value={resourceForm.subject}
                    onChange={(e) => setResourceForm({ ...resourceForm, subject: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Chapter Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={resourceForm.chapter}
                    onChange={(e) => setResourceForm({ ...resourceForm, chapter: e.target.value })}
                    placeholder="e.g. Thermodynamics"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Google Drive URL *
                </label>
                <input
                  type="url"
                  required
                  value={resourceForm.googleDriveUrl}
                  onChange={(e) =>
                    setResourceForm({ ...resourceForm, googleDriveUrl: e.target.value })
                  }
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Students will access this verified Google Drive material directly through their portal.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={resourceForm.description}
                  onChange={(e) => setResourceForm({ ...resourceForm, description: e.target.value })}
                  placeholder="Formulas included, derivations, or important constant values..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowResourceModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingResource ? "Save Changes" : "Save Formula Sheet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7">
            <h2 className="text-lg font-bold text-[#173F7A]">
              {editingFolder ? "Edit Formula Sheet Folder" : "Create Formula Sheet Folder"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Group related formula sheets for batch-wide assignment.
            </p>

            <form onSubmit={handleCreateFolder} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  required
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  placeholder="e.g. JEE Class 11 — Chemistry Formula Sheets"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Exam Category *
                  </label>
                  <select
                    value={folderForm.examCategory}
                    onChange={(e) => setFolderForm({ ...folderForm, examCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="JEE">JEE</option>
                    <option value="NEET">NEET</option>
                    <option value="FOUNDATION">Foundation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Subject (Optional)
                  </label>
                  <input
                    type="text"
                    value={folderForm.subject}
                    onChange={(e) => setFolderForm({ ...folderForm, subject: e.target.value })}
                    placeholder="e.g. Chemistry"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  placeholder="Target batch, revision schedule or notes..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingFolder ? "Save Changes" : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TWO-STEP DELETE RESOURCE MODAL */}
      {deleteResourceModal.open && deleteResourceModal.resource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-red-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-100 text-red-600">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-red-950">
                    {deleteResourceModal.step === 1
                      ? "Delete Formula Sheet — Step 1 of 2"
                      : "Final Confirmation — Step 2 of 2"}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {deleteResourceModal.resource.title}
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  setDeleteResourceModal({
                    open: false,
                    resource: null,
                    step: 1,
                    deleting: false,
                    error: null,
                  })
                }
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deleteResourceModal.error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                {deleteResourceModal.error}
              </div>
            )}

            {deleteResourceModal.step === 1 ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Review Impact:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px] leading-relaxed">
                    <li>This formula sheet study resource will be permanently removed from EdgeIIT.</li>
                    <li>Any direct student or batch resource assignments pointing to it will be safely cleared.</li>
                    <li>Other study materials and folders will remain unaffected.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Subject / Chapter:</span>
                    <span className="font-semibold text-slate-800">
                      {deleteResourceModal.resource.subject} • {deleteResourceModal.resource.chapter}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Exam Category:</span>
                    <span className="font-semibold text-slate-800 font-mono">
                      {deleteResourceModal.resource.exam_category}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteResourceModal({
                        open: false,
                        resource: null,
                        step: 1,
                        deleting: false,
                        error: null,
                      })
                    }
                    className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteResourceModal((prev) => ({ ...prev, step: 2, error: null }))
                    }
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <span>Proceed to Final Confirmation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-950 space-y-2">
                  <p className="font-bold text-red-900">
                    Are you sure you want to permanently delete &ldquo;{deleteResourceModal.resource.title}&rdquo;?
                  </p>
                  <p className="text-[11px] text-red-800 leading-relaxed">
                    This action will permanently delete the resource metadata and unlink all active assignments. It cannot be recovered once executed.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteResourceModal((prev) => ({ ...prev, step: 1, error: null }))
                    }
                    className="px-3 py-2 text-slate-500 hover:text-slate-800 text-xs"
                  >
                    ← Back to Step 1
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteResourceModal({
                          open: false,
                          resource: null,
                          step: 1,
                          deleting: false,
                          error: null,
                        })
                      }
                      className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleteResourceModal.deleting}
                      onClick={handleConfirmDeleteResource}
                      className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      {deleteResourceModal.deleting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Deleting...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Confirm Permanent Deletion</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TWO-STEP DELETE FOLDER MODAL */}
      {deleteFolderModal.open && deleteFolderModal.folder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-red-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-red-100 text-red-600">
                  <AlertOctagon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-red-950">
                    {deleteFolderModal.step === 1
                      ? "Delete Formula Sheet Folder — Step 1 of 2"
                      : "Final Confirmation — Step 2 of 2"}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {deleteFolderModal.folder.name}
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  setDeleteFolderModal({
                    open: false,
                    folder: null,
                    step: 1,
                    deleting: false,
                    error: null,
                  })
                }
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deleteFolderModal.error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
                {deleteFolderModal.error}
              </div>
            )}

            {deleteFolderModal.step === 1 ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Review Impact:</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-700 text-[11px] leading-relaxed">
                    <li>
                      <strong>Folder Removal:</strong> The folder container &ldquo;{deleteFolderModal.folder.name}&rdquo; will be deleted.
                    </li>
                    <li>
                      <strong>Contained Materials:</strong> The {deleteFolderModal.folder.resource_count} formula sheet(s) inside this folder will NOT be destroyed; they will simply become unbundled (folder = Unassigned) so no materials are lost.
                    </li>
                    <li>
                      <strong>Assignments:</strong> Any active cohort/student assignments explicitly linked to this folder container will be cleared.
                    </li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contained Formula Sheets:</span>
                    <span className="font-bold text-slate-800">
                      {deleteFolderModal.folder.resource_count} resources
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Category:</span>
                    <span className="font-semibold text-slate-800 font-mono">
                      {deleteFolderModal.folder.exam_category}
                    </span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteFolderModal({
                        open: false,
                        folder: null,
                        step: 1,
                        deleting: false,
                        error: null,
                      })
                    }
                    className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteFolderModal((prev) => ({ ...prev, step: 2, error: null }))
                    }
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors"
                  >
                    <span>Proceed to Final Confirmation</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-950 space-y-2">
                  <p className="font-bold text-red-900">
                    Are you certain you want to permanently delete folder &ldquo;{deleteFolderModal.folder.name}&rdquo;?
                  </p>
                  <p className="text-[11px] text-red-800 leading-relaxed">
                    This will delete the folder container and unassign it from all student cohorts. The contained formula sheets will remain safe and available in unbundled view.
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteFolderModal((prev) => ({ ...prev, step: 1, error: null }))
                    }
                    className="px-3 py-2 text-slate-500 hover:text-slate-800 text-xs"
                  >
                    ← Back to Step 1
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteFolderModal({
                          open: false,
                          folder: null,
                          step: 1,
                          deleting: false,
                          error: null,
                        })
                      }
                      className="px-4 py-2 border rounded-xl text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleteFolderModal.deleting}
                      onClick={handleConfirmDeleteFolder}
                      className="px-5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
                    >
                      {deleteFolderModal.deleting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Deleting...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Confirm Permanent Deletion</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
