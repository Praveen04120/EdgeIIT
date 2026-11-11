"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  BrainCircuit,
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
  Trash2,
  AlertTriangle,
  AlertOctagon,
  X,
  ArrowRight,
  FolderOpen,
  ArrowLeft,
  Copy,
  Users,
} from "lucide-react";
import {
  MIND_MAP_SUBJECTS,
  getDefaultSubjectForFolder,
  isStandardMindMapSubject,
  matchesSubjectFilter,
} from "@/lib/mindMapFolders";

interface ResourceFolder {
  id: string;
  name: string;
  description?: string;
  exam_category: string;
  subject?: string;
  is_active: boolean;
  resource_count: number;
  batch_id?: string | null;
  batch_ids?: string[];
  batch_name?: string | null;
}

interface MindMapResource {
  id: string;
  folder_id?: string;
  title: string;
  resource_type: "MIND_MAP";
  google_drive_url: string;
  exam_category: string;
  subject: string;
  chapter: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  folder_name?: string;
  already_in_destination?: boolean;
  resource_folders?: {
    id: string;
    name: string;
  };
}

export default function MindMapsManagement() {
  const [activeTab, setActiveTab] = useState<"resources" | "folders">("folders");
  const [folders, setFolders] = useState<ResourceFolder[]>([]);
  const [resources, setResources] = useState<MindMapResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Dedicated Open Folder View
  const [openedFolder, setOpenedFolder] = useState<ResourceFolder | null>(null);
  const openedFolderRef = useRef<ResourceFolder | null>(null);
  openedFolderRef.current = openedFolder;
  const [folderSearch, setFolderSearch] = useState("");
  const [folderSubjectFilter, setFolderSubjectFilter] = useState("all");

  // Folder-Based Mind Map Extraction
  const [showExtractModal, setShowExtractModal] = useState(false);
  const [selectedSourceFolderId, setSelectedSourceFolderId] = useState("");
  const [sourceMindMaps, setSourceMindMaps] = useState<MindMapResource[]>([]);
  const [selectedMindMapIds, setSelectedMindMapIds] = useState<string[]>([]);
  const [isLoadingSource, setIsLoadingSource] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractConfirmStep, setExtractConfirmStep] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractResult, setExtractResult] = useState<{
    sourceFolderName: string;
    destinationFolderName: string;
    selectedCount: number;
    addedCount: number;
    alreadyPresentCount: number;
    failedCount: number;
  } | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [selectedExam, setSelectedExam] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Modals
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [editingResource, setEditingResource] = useState<MindMapResource | null>(null);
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
    resource: MindMapResource | null;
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
        fetch("/api/admin/resources?resource_type=MIND_MAP"),
      ]);

      const fData = await fRes.json();
      const rData = await rRes.json();

      if (fData.success) {
        setFolders(fData.folders || []);
        // Safely update opened folder details only if that specific folder is still currently opened
        const currentOpen = openedFolderRef.current;
        if (currentOpen) {
          const updated = (fData.folders || []).find((f: ResourceFolder) => f.id === currentOpen.id);
          if (updated && openedFolderRef.current?.id === currentOpen.id) {
            setOpenedFolder(updated);
          }
        }
      } else {
        setError(fData.error || "Failed to load mind map folders");
      }

      if (rData.success) {
        setResources(rData.resources || []);
      } else {
        setError(rData.error || "Failed to load mind maps");
      }
    } catch {
      setError("Network error while connecting to server");
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty dependencies: stable callback, avoids re-running when openedFolder changes

  const handleSelectSourceFolder = async (folderId: string) => {
    setSelectedSourceFolderId(folderId);
    setSelectedMindMapIds([]);
    setExtractConfirmStep(false);
    setExtractResult(null);
    setExtractError(null);

    if (!folderId) {
      setSourceMindMaps([]);
      return;
    }

    if (openedFolder && folderId === openedFolder.id) {
      setExtractError("Source folder and destination folder cannot be the same. Please choose another folder.");
      setSelectedSourceFolderId("");
      setSourceMindMaps([]);
      return;
    }

    setIsLoadingSource(true);
    try {
      const destQuery = openedFolder?.id
        ? `&destination_folder_id=${encodeURIComponent(openedFolder.id)}`
        : "";
      const res = await fetch(
        `/api/admin/resources/extract?folder_id=${encodeURIComponent(folderId)}${destQuery}`
      );
      const data = await res.json();
      if (data.success) {
        setSourceMindMaps(data.mindMaps || []);
      } else {
        setExtractError(data.error || "Failed to load mind maps from source folder");
      }
    } catch {
      setExtractError("Network error loading source folder mind maps");
    } finally {
      setIsLoadingSource(false);
    }
  };

  const handleOpenExtractModal = () => {
    setShowExtractModal(true);
    setExtractConfirmStep(false);
    setExtractResult(null);
    setExtractError(null);
    setSelectedMindMapIds([]);
    setSelectedSourceFolderId("");
    setSourceMindMaps([]);
  };

  const handleToggleSelectMindMap = (id: string) => {
    setSelectedMindMapIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllMindMaps = () => {
    setSelectedMindMapIds(sourceMindMaps.map((m) => m.id));
  };

  const handleDeselectAllMindMaps = () => {
    setSelectedMindMapIds([]);
  };

  const handleExecuteExtraction = async () => {
    if (!openedFolder || !selectedSourceFolderId || selectedMindMapIds.length === 0) return;
    if (selectedSourceFolderId === openedFolder.id) {
      setExtractError("Source and destination folders cannot be the same.");
      return;
    }
    setIsExtracting(true);
    setExtractError(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/resources/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceFolderId: selectedSourceFolderId,
          destinationFolderId: openedFolder.id,
          resourceIds: selectedMindMapIds,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setExtractResult(data);
        setExtractConfirmStep(false);
        setSuccessMessage(
          `Extracted ${data.addedCount} mind map(s) from "${data.sourceFolderName}" into "${openedFolder.name}"!`
        );
        await Promise.all([fetchFolderResources(openedFolder.id), fetchData()]);
      } else {
        const msg = data.error || "Failed to extract mind maps";
        setExtractError(msg);
        setError(msg);
      }
    } catch {
      const msg = "Network error while extracting mind maps";
      setExtractError(msg);
      setError(msg);
    } finally {
      setIsExtracting(false);
    }
  };

  const [folderResources, setFolderResources] = useState<MindMapResource[]>([]);
  const [isLoadingFolderResources, setIsLoadingFolderResources] = useState(false);

  const fetchFolderResources = useCallback(async (folderId: string) => {
    setIsLoadingFolderResources(true);
    try {
      const res = await fetch(`/api/admin/resources?folder_id=${encodeURIComponent(folderId)}&resource_type=MIND_MAP`);
      const data = await res.json();
      if (data.success && openedFolderRef.current?.id === folderId) {
        setFolderResources(data.resources || []);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoadingFolderResources(false);
    }
  }, []);

  const handleOpenFolder = (folder: ResourceFolder) => {
    openedFolderRef.current = folder;
    setOpenedFolder(folder);
    setFolderSearch("");
    setFolderSubjectFilter("all");
    fetchFolderResources(folder.id);
  };

  const handleBackToAllFolders = useCallback(() => {
    openedFolderRef.current = null;
    setOpenedFolder(null);
    setActiveTab("folders");
    setFolderSearch("");
    setFolderSubjectFilter("all");
    setFolderResources([]);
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
          setSuccessMessage(`Mind map folder "${folderForm.name}" updated!`);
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
          setSuccessMessage(`Mind map folder "${folderForm.name}" created!`);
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
            resource_type: "MIND_MAP",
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
          setSuccessMessage(`Mind map updated successfully!`);
          setShowResourceModal(false);
          setEditingResource(null);
          if (openedFolder) fetchFolderResources(openedFolder.id);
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
            resourceType: "MIND_MAP",
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Mind map "${resourceForm.title}" saved successfully!`);
          setShowResourceModal(false);
          setResourceForm({
            title: "",
            googleDriveUrl: "",
            folderId: openedFolder ? openedFolder.id : "",
            examCategory: openedFolder ? openedFolder.exam_category : "JEE",
            subject: openedFolder ? getDefaultSubjectForFolder(openedFolder) : "Physics",
            chapter: "",
            description: "",
          });
          if (openedFolder) fetchFolderResources(openedFolder.id);
          fetchData();
        } else {
          setError(data.error);
        }
      }
    } catch {
      setError("Failed to save mind map");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleResourceStatus = async (resource: MindMapResource) => {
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
        setSuccessMessage(`Mind map is now ${!resource.is_active ? "Active" : "Archived"}`);
        if (openedFolder) fetchFolderResources(openedFolder.id);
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
  const handleOpenDeleteResourceModal = (resource: MindMapResource) => {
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
        setSuccessMessage(`Mind map "${deleteResourceModal.resource.title}" deleted successfully.`);
        setDeleteResourceModal({
          open: false,
          resource: null,
          step: 1,
          deleting: false,
          error: null,
        });
        if (openedFolder) fetchFolderResources(openedFolder.id);
        fetchData();
      } else {
        setDeleteResourceModal((prev) => ({
          ...prev,
          deleting: false,
          error: data.error || "Failed to delete mind map.",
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
        if (openedFolder && openedFolder.id === deleteFolderModal.folder.id) {
          handleBackToAllFolders();
        } else if (openedFolder) {
          fetchFolderResources(openedFolder.id);
        }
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

  // Legacy subject values present in existing records (preserved without mutation)
  const legacyResourceSubjects = Array.from(
    new Set(
      resources
        .map((r) => (r.subject || "").trim())
        .filter((s) => s && !isStandardMindMapSubject(s))
    )
  );

  const legacyFolderSubjects = Array.from(
    new Set(
      folders
        .map((f) => (f.subject || "").trim())
        .filter((s) => s && !isStandardMindMapSubject(s))
    )
  );

  const legacyAllSubjects = Array.from(
    new Set([...legacyResourceSubjects, ...legacyFolderSubjects])
  );

  const legacyOpenedFolderSubjects = Array.from(
    new Set(
      folderResources
        .map((r) => (r.subject || "").trim())
        .filter((s) => s && !isStandardMindMapSubject(s))
    )
  );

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
    const matchesSubject = matchesSubjectFilter(r.subject, selectedSubject);
    return matchesSearch && matchesFolder && matchesExam && matchesSubject;
  });

  const filteredFolders = folders.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.subject && f.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesExam =
      selectedExam === "all" || f.exam_category === selectedExam;
    const matchesSubject =
      selectedSubject === "all" || matchesSubjectFilter(f.subject, selectedSubject);
    return matchesSearch && matchesExam && matchesSubject;
  });

  const displayedFolderResources = folderResources.filter((r) => {
    const q = folderSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      (r.chapter && r.chapter.toLowerCase().includes(q));
    const matchesSubject = matchesSubjectFilter(r.subject, folderSubjectFilter);
    return matchesSearch && matchesSubject;
  });

  return (
    <div className="space-y-6">
      {/* If a folder is opened, show dedicated folder view; otherwise show standard mind maps & folders view */}
      {openedFolder ? (
        /* DEDICATED OPENED FOLDER VIEW */
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              onClick={handleBackToAllFolders}
              className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-xl border border-border/60 hover:bg-muted/40 transition-colors self-start"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to All Folders
            </button>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <button
                onClick={() => handleOpenExtractModal()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm"
              >
                <Copy className="w-3.5 h-3.5" />
                Extract Mind Map
              </button>
              <button
                onClick={() => {
                  setEditingResource(null);
                  setResourceForm({
                    title: "",
                    googleDriveUrl: "",
                    folderId: openedFolder.id,
                    examCategory: openedFolder.exam_category,
                    subject: getDefaultSubjectForFolder(openedFolder),
                    chapter: "",
                    description: "",
                  });
                  setShowResourceModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
              >
                <Plus className="w-4 h-4" />
                Add Mind Map
              </button>
            </div>
          </div>

          {/* Folder Hero Banner */}
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-card via-card/90 to-primary/5 border border-border/80 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-500 border border-amber-500/20">
                {openedFolder.exam_category}
              </span>
              {openedFolder.subject && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                  {openedFolder.subject}
                </span>
              )}
              {openedFolder.batch_name && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 inline-flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  Batch: {openedFolder.batch_name}
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  openedFolder.is_active
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {openedFolder.is_active ? "Active" : "Archived"}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2.5">
                  <FolderOpen className="w-6 h-6 text-primary" />
                  {openedFolder.name}
                </h2>
                {openedFolder.description && (
                  <p className="text-xs text-muted-foreground mt-1 max-w-2xl leading-relaxed">
                    {openedFolder.description}
                  </p>
                )}
              </div>
              <div className="text-xs font-semibold text-muted-foreground sm:text-right shrink-0">
                <span className="text-foreground text-sm font-bold">{folderResources.length}</span> Mind Maps contained
              </div>
            </div>
          </div>

          {/* Opened Folder Search & Subject Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={folderSearch}
                onChange={(e) => setFolderSearch(e.target.value)}
                placeholder="Search inside this folder..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              <select
                value={folderSubjectFilter}
                onChange={(e) => setFolderSubjectFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Subjects</option>
                {MIND_MAP_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
                {legacyOpenedFolderSubjects.map((legacySubj) => (
                  <option key={legacySubj} value={legacySubj}>
                    {legacySubj} (Legacy)
                  </option>
                ))}
              </select>

              <button
                onClick={() => fetchFolderResources(openedFolder.id)}
                title="Refresh Folder Resources"
                className="p-1.5 rounded-xl border border-border/50 bg-card hover:bg-muted/50 text-muted-foreground transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFolderResources ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Opened Folder Resources List */}
          {isLoadingFolderResources ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <RefreshCw className="w-6 h-6 animate-spin text-primary mb-2" />
              <p className="text-xs font-medium">Loading folder mind maps...</p>
            </div>
          ) : displayedFolderResources.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40 space-y-3">
              <Folder className="w-10 h-10 mx-auto text-muted-foreground/40 mb-1" />
              <h3 className="text-sm font-bold text-foreground">
                {folderResources.length === 0
                  ? "No mind maps in this folder yet"
                  : "No mind maps match your search or filter"}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {folderResources.length === 0
                  ? "Add a new mind map directly into this folder or extract existing mind maps from another folder."
                  : "Try clearing your search query or selecting 'All Subjects'."}
              </p>
              {folderResources.length === 0 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    onClick={() => handleOpenExtractModal()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Extract from Another Folder
                  </button>
                  <button
                    onClick={() => {
                      setEditingResource(null);
                      setResourceForm({
                        title: "",
                        googleDriveUrl: "",
                        folderId: openedFolder.id,
                        examCategory: openedFolder.exam_category,
                        subject: getDefaultSubjectForFolder(openedFolder),
                        chapter: "",
                        description: "",
                      });
                      setShowResourceModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Mind Map
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayedFolderResources.map((res) => (
                <div
                  key={res.id}
                  className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-500 border border-purple-500/20">
                        <Tag className="w-2.5 h-2.5" />
                        Mind Map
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
                      {res.subject && !isStandardMindMapSubject(res.subject) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[10px] font-medium">
                          Legacy
                        </span>
                      )}
                      <span>•</span>
                      <span className="truncate max-w-[150px]">{res.chapter}</span>
                    </div>

                    {res.folder_id && res.folder_id !== openedFolder.id && res.resource_folders?.name && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-indigo-600 font-medium">
                        <Copy className="w-3 h-3 shrink-0" />
                        <span>From: {res.resource_folders.name}</span>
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
                        title="Edit Mind Map"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => toggleResourceStatus(res)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs"
                        title={res.is_active ? "Archive Mind Map" : "Activate Mind Map"}
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenDeleteResourceModal(res)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors text-xs"
                        title="Permanently Delete Mind Map"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-500 hover:text-red-700" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* STANDARD VIEW: HEADER, TABS, FILTERS & MAIN LISTS */
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-xs font-semibold mb-2">
                <BrainCircuit className="w-3.5 h-3.5" />
                Visual Concept Architecture
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Mind Maps
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Organize chapter-wise revision mind maps linked to secure Google Drive folders for JEE & NEET.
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
                    folderId: "",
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
                Add Mind Map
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
              <BrainCircuit className="w-4 h-4" />
              Mind Maps ({resources.length})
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
              Mind Map Folders ({folders.length})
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

              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Subjects</option>
                {MIND_MAP_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
                {legacyAllSubjects.map((legacySubj) => (
                  <option key={legacySubj} value={legacySubj}>
                    {legacySubj} (Legacy)
                  </option>
                ))}
              </select>

              {activeTab === "resources" && (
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
              <p className="text-sm font-medium">Loading mind maps from Supabase...</p>
            </div>
          ) : activeTab === "resources" ? (
            filteredResources.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
                <BrainCircuit className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
                <h3 className="text-base font-semibold text-foreground">No mind maps found</h3>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  Add chapter-wise mind maps linked directly to your Google Drive destination.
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
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/10 text-purple-500 border border-purple-500/20">
                          <Tag className="w-2.5 h-2.5" />
                          Mind Map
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
                        {res.subject && !isStandardMindMapSubject(res.subject) && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[10px] font-medium">
                            Legacy
                          </span>
                        )}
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
                          title="Edit Mind Map"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleResourceStatus(res)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs"
                          title={res.is_active ? "Archive Mind Map" : "Activate Mind Map"}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenDeleteResourceModal(res)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-red-600 hover:bg-red-500/10 transition-colors text-xs"
                          title="Permanently Delete Mind Map"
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
              <h3 className="text-base font-semibold text-foreground">No mind map folders found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Create folders like &ldquo;JEE Class 11 — Physics Mind Maps&rdquo; or &ldquo;NEET Chemistry Mind Maps&rdquo;.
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
                    {folder.batch_name && (
                      <p className="text-xs text-primary/80 mt-1 flex items-center gap-1 font-medium">
                        <Users className="w-3 h-3 text-primary" />
                        Batch: {folder.batch_name}
                      </p>
                    )}
                    {folder.description && (
                      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                        {folder.description}
                      </p>
                    )}

                    <div className="mt-4 pt-3 border-t border-border/40 text-xs text-muted-foreground flex items-center justify-between">
                      <span>Mind maps inside:</span>
                      <span className="font-semibold text-foreground">
                        {folder.resource_count} Mind Maps
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-border/40">
                    <button
                      onClick={() => handleOpenFolder(folder)}
                      className="px-3 py-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      Open Folder
                    </button>
                    <div className="flex items-center gap-1">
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
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Mind Map Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-bold text-[#173F7A]">
              {editingResource ? "Edit Mind Map" : "Add Mind Map"}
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
                  Mind Map Title *
                </label>
                <input
                  type="text"
                  required
                  value={resourceForm.title}
                  onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                  placeholder="e.g. Rotational Dynamics — Full Chapter Mind Map"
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
                    {MIND_MAP_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                    {editingResource &&
                      resourceForm.subject &&
                      !isStandardMindMapSubject(resourceForm.subject) && (
                        <option value={resourceForm.subject}>
                          {resourceForm.subject} (Legacy)
                        </option>
                      )}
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
                    placeholder="e.g. Rotational Motion"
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
                  placeholder="Key concepts covered, revision points, or chapter unit..."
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
                  {isSubmitting ? "Saving..." : editingResource ? "Save Changes" : "Save Mind Map"}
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
              {editingFolder ? "Edit Mind Map Folder" : "Create Mind Map Folder"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Group related mind maps for batch-wide assignment.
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
                  placeholder="e.g. JEE Class 11 — Physics Mind Maps"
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
                  <select
                    value={folderForm.subject}
                    onChange={(e) => setFolderForm({ ...folderForm, subject: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  >
                    <option value="">No specific subject</option>
                    {MIND_MAP_SUBJECTS.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                    {editingFolder &&
                      folderForm.subject &&
                      !isStandardMindMapSubject(folderForm.subject) && (
                        <option value={folderForm.subject}>
                          {folderForm.subject} (Legacy)
                        </option>
                      )}
                  </select>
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
                  placeholder="Target batch, syllabus coverage or notes..."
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
                      ? "Delete Mind Map — Step 1 of 2"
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
                    <li>This mind map study resource will be permanently removed from EdgeIIT.</li>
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
                      ? "Delete Mind Map Folder — Step 1 of 2"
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
                      <strong>Contained Materials:</strong> The {deleteFolderModal.folder.resource_count} mind map(s) inside this folder will NOT be destroyed; they will simply become unbundled (folder = Unassigned) so no materials are lost.
                    </li>
                    <li>
                      <strong>Assignments:</strong> Any active cohort/student assignments explicitly linked to this folder container will be cleared.
                    </li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Contained Mind Maps:</span>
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
                    This will delete the folder container and unassign it from all student cohorts. The contained mind maps will remain safe and available in unbundled view.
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

      {/* EXTRACT MIND MAP MODAL */}
      {showExtractModal && openedFolder && (() => {
        const availableSourceFolders = folders.filter((f) => f.id !== openedFolder.id);
        const selectedSourceFolder = availableSourceFolders.find(
          (f) => f.id === selectedSourceFolderId
        );

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700">
                    <Copy className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Extract Mind Maps
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Destination Folder:{" "}
                      <span className="text-indigo-600 font-semibold">{openedFolder.name}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowExtractModal(false);
                    setExtractResult(null);
                    setExtractConfirmStep(false);
                    setExtractError(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content Body */}
              <div className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
                {extractError && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{extractError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExtractError(null)}
                      className="text-[11px] font-semibold hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {extractResult ? (
                  /* Step 4: Result feedback */
                  <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h4 className="text-base font-bold text-emerald-950">
                      Extraction Completed
                    </h4>
                    <p className="text-xs text-emerald-800 max-w-md mx-auto">
                      Mind maps from &ldquo;{extractResult.sourceFolderName}&rdquo; were processed into
                      &ldquo;{extractResult.destinationFolderName}&rdquo;.
                    </p>
                    <div className="grid grid-cols-4 gap-2 pt-2 max-w-md mx-auto">
                      <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                        <div className="text-[10px] text-slate-500 uppercase font-semibold">Selected</div>
                        <div className="text-base font-bold text-slate-800">{extractResult.selectedCount}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                        <div className="text-[10px] text-emerald-600 uppercase font-semibold">Added</div>
                        <div className="text-base font-bold text-emerald-700">{extractResult.addedCount}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                        <div className="text-[10px] text-amber-600 uppercase font-semibold">Existing</div>
                        <div className="text-base font-bold text-amber-700">{extractResult.alreadyPresentCount}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white border border-emerald-200">
                        <div className="text-[10px] text-red-500 uppercase font-semibold">Failed</div>
                        <div className="text-base font-bold text-red-700">{extractResult.failedCount}</div>
                      </div>
                    </div>
                  </div>
                ) : extractConfirmStep ? (
                  /* Step 3: Confirmation */
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950 space-y-2">
                      <div className="font-bold flex items-center gap-1.5 text-indigo-900">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Confirm Mind Map Extraction</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-700">
                        You are about to extract{" "}
                        <strong className="text-indigo-900">{selectedMindMapIds.length}</strong> mind
                        map(s) from source folder &ldquo;
                        {selectedSourceFolder?.name || "Selected Folder"}&rdquo; into &ldquo;
                        {openedFolder.name}&rdquo;.
                      </p>
                      <div className="p-3 bg-white/80 rounded-xl border border-indigo-100 text-[11px] text-slate-600 space-y-1">
                        <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Safe additive reuse operation
                        </div>
                        <p>
                          The source folder will retain all original mind maps, Google Drive URLs,
                          subjects, and counts. Nothing in the source folder will be moved, modified,
                          or deleted.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Source Folder:</span>
                        <span className="font-semibold text-slate-800">
                          {selectedSourceFolder?.name || "Selected Folder"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Destination Folder:</span>
                        <span className="font-semibold text-slate-800">{openedFolder.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Selected Mind Maps:</span>
                        <span className="font-bold text-indigo-700">
                          {selectedMindMapIds.length} item(s)
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Steps 1 & 2: Source Folder select and mind maps list */
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                        Step 1: Select Source Folder *
                      </label>
                      {availableSourceFolders.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-600 text-xs">
                          No other folders are available to extract from. Create another folder first.
                        </div>
                      ) : (
                        <select
                          value={selectedSourceFolderId}
                          onChange={(e) => handleSelectSourceFolder(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          <option value="">-- Choose Source Folder --</option>
                          {availableSourceFolders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name} — {f.exam_category}
                              {f.subject ? ` • ${f.subject}` : ""}
                              {f.batch_name ? ` • ${f.batch_name}` : ""} ({f.resource_count} mind map
                              {f.resource_count === 1 ? "" : "s"})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {selectedSourceFolderId && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                            Step 2: Select Mind Maps ({selectedMindMapIds.length}/{sourceMindMaps.length} selected)
                          </label>
                          {sourceMindMaps.length > 0 && (
                            <div className="flex items-center gap-2 text-[11px]">
                              <button
                                type="button"
                                onClick={handleSelectAllMindMaps}
                                className="text-indigo-600 hover:underline font-semibold"
                              >
                                Select All
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                type="button"
                                onClick={handleDeselectAllMindMaps}
                                className="text-slate-500 hover:underline"
                              >
                                Deselect All
                              </button>
                            </div>
                          )}
                        </div>

                        {isLoadingSource ? (
                          <div className="py-8 text-center text-slate-500">
                            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
                            <span>Loading mind maps from folder...</span>
                          </div>
                        ) : sourceMindMaps.length === 0 ? (
                          <div className="p-6 text-center rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-500">
                            No active mind maps found in this source folder.
                          </div>
                        ) : (
                          <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                            {sourceMindMaps.map((item) => {
                              const isSelected = selectedMindMapIds.includes(item.id);
                              return (
                                <div
                                  key={item.id}
                                  onClick={() => handleToggleSelectMindMap(item.id)}
                                  className={`p-2.5 flex items-center justify-between cursor-pointer transition-colors ${
                                    isSelected ? "bg-indigo-50/70" : "hover:bg-slate-50"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-3">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => {}}
                                      className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                                    />
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="font-semibold text-slate-900 truncate text-xs">
                                          {item.title}
                                        </span>
                                        {item.already_in_destination && (
                                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[9px] font-semibold shrink-0">
                                            Already in folder
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 mt-0.5">
                                        <span className="font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                                          {item.subject}
                                        </span>
                                        {item.chapter && (
                                          <>
                                            <span>•</span>
                                            <span className="truncate">{item.chapter}</span>
                                          </>
                                        )}
                                        {item.folder_name && (
                                          <>
                                            <span>•</span>
                                            <span className="text-slate-400">
                                              Source: {item.folder_name}
                                            </span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 shrink-0">
                                    {item.exam_category}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
                {extractResult ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowExtractModal(false);
                      setExtractResult(null);
                      setExtractConfirmStep(false);
                      setExtractError(null);
                    }}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    Done
                  </button>
                ) : extractConfirmStep ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setExtractConfirmStep(false)}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 text-xs"
                    >
                      ← Back to Selection
                    </button>
                    <button
                      type="button"
                      disabled={isExtracting}
                      onClick={handleExecuteExtraction}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      {isExtracting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Extracting...</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Extract Selected Mind Maps</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setShowExtractModal(false);
                        setExtractConfirmStep(false);
                        setExtractError(null);
                      }}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={selectedMindMapIds.length === 0}
                      onClick={() => setExtractConfirmStep(true)}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <span>Review & Extract ({selectedMindMapIds.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
