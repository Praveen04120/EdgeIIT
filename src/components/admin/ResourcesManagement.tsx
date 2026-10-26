"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileText,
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
  Sparkles,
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

interface StudyResource {
  id: string;
  folder_id?: string;
  title: string;
  resource_type: "MIND_MAP" | "FORMULA_SHEET";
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

export default function ResourcesManagement() {
  const [activeTab, setActiveTab] = useState<"resources" | "folders">("resources");
  const [folders, setFolders] = useState<ResourceFolder[]>([]);
  const [resources, setResources] = useState<StudyResource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedSubject, setSelectedSubject] = useState("all");

  // Modals
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showResourceModal, setShowResourceModal] = useState(false);
  const [editingResource, setEditingResource] = useState<StudyResource | null>(null);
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
    resourceType: "MIND_MAP",
    googleDriveUrl: "",
    folderId: "",
    examCategory: "JEE",
    subject: "Physics",
    chapter: "",
    description: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [fRes, rRes] = await Promise.all([
        fetch("/api/admin/resources/folders"),
        fetch("/api/admin/resources"),
      ]);

      const fData = await fRes.json();
      const rData = await rRes.json();

      if (fData.success) {
        setFolders(fData.folders);
      } else {
        setError(fData.error || "Failed to load folders");
      }

      if (rData.success) {
        setResources(rData.resources);
      } else {
        setError(rData.error || "Failed to load study resources");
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
          setSuccessMessage(`Folder "${folderForm.name}" updated!`);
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
          setSuccessMessage(`Folder "${folderForm.name}" created!`);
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

    // Basic client check for Google Drive URL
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
            resource_type: resourceForm.resourceType,
            google_drive_url: resourceForm.googleDriveUrl,
            folder_id: resourceForm.folderId || null,
            subject: resourceForm.subject,
            chapter: resourceForm.chapter,
            description: resourceForm.description,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Resource updated successfully!`);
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
          body: JSON.stringify(resourceForm),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Resource "${resourceForm.title}" added!`);
          setShowResourceModal(false);
          setResourceForm({
            title: "",
            resourceType: "MIND_MAP",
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
      setError("Failed to save resource");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleResourceStatus = async (resource: StudyResource) => {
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
        setSuccessMessage(`Resource is now ${!resource.is_active ? "Active" : "Archived"}`);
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

  // Filtered
  const filteredResources = resources.filter((r) => {
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder =
      selectedFolder === "all" || r.folder_id === selectedFolder;
    const matchesType =
      selectedType === "all" || r.resource_type === selectedType;
    const matchesSubject =
      selectedSubject === "all" || r.subject === selectedSubject;
    return matchesSearch && matchesFolder && matchesType && matchesSubject;
  });

  const filteredFolders = folders.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (f.subject && f.subject.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Curriculum Content Repository
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Mind Maps & Formula Sheets
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Organize high-yield revision mind maps and formula cheat sheets linked directly to Google Drive.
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
                resourceType: "MIND_MAP",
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
            Add Resource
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
          <FileText className="w-4 h-4" />
          All Resources ({resources.length})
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
          Resource Folders ({folders.length})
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

      {/* Filters toolbar */}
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
          {activeTab === "resources" && (
            <>
              <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value="MIND_MAP">Mind Maps</option>
                <option value="FORMULA_SHEET">Formula Sheets</option>
              </select>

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
          <p className="text-sm font-medium">Loading resources from Supabase...</p>
        </div>
      ) : activeTab === "resources" ? (
        filteredResources.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
            <FileText className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No resources found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Add your first revision Mind Map or Formula Sheet with a Google Drive share link.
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
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        res.resource_type === "MIND_MAP"
                          ? "bg-purple-500/10 text-purple-500 border border-purple-500/20"
                          : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                      }`}
                    >
                      <Tag className="w-2.5 h-2.5" />
                      {res.resource_type === "MIND_MAP" ? "Mind Map" : "Formula Sheet"}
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
                          resourceType: res.resource_type,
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
                      title="Edit Resource"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => toggleResourceStatus(res)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs"
                      title={res.is_active ? "Archive Resource" : "Activate Resource"}
                    >
                      <Archive className="w-3.5 h-3.5" />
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
          <h3 className="text-base font-semibold text-foreground">No resource folders found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Create folders like "JEE Class 11 Physics Mind Maps" or "NEET Chemistry Formula Sheets".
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
                  <span>Resources inside:</span>
                  <span className="font-semibold text-foreground">
                    {folder.resource_count} Files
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
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resource Modal */}
      {showResourceModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-slate-800">
            <h2 className="text-lg font-bold text-slate-900">
              {editingResource ? "Edit Resource" : "Add Study Resource"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste the Google Drive share link and categorize by subject and chapter.
            </p>

            <form onSubmit={handleCreateResource} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resource Title *
                </label>
                <input
                  type="text"
                  required
                  value={resourceForm.title}
                  onChange={(e) => setResourceForm({ ...resourceForm, title: e.target.value })}
                  placeholder="e.g. Rotational Dynamics — Full Chapter Mind Map"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resource Type *
                  </label>
                  <select
                    value={resourceForm.resourceType}
                    onChange={(e) =>
                      setResourceForm({ ...resourceForm, resourceType: e.target.value as any })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  >
                    <option value="MIND_MAP">Mind Map</option>
                    <option value="FORMULA_SHEET">Formula Sheet</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Resource Folder
                  </label>
                  <select
                    value={resourceForm.folderId}
                    onChange={(e) => setResourceForm({ ...resourceForm, folderId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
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
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
                <span className="text-[10px] text-slate-500 mt-0.5 block">
                  Ensure the Drive link permissions are configured for student access.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject *
                  </label>
                  <select
                    value={resourceForm.subject}
                    onChange={(e) => setResourceForm({ ...resourceForm, subject: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chapter *
                  </label>
                  <input
                    type="text"
                    required
                    value={resourceForm.chapter}
                    onChange={(e) => setResourceForm({ ...resourceForm, chapter: e.target.value })}
                    placeholder="e.g. Rotational Motion"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={2}
                  value={resourceForm.description}
                  onChange={(e) => setResourceForm({ ...resourceForm, description: e.target.value })}
                  placeholder="Key concepts covered, page count, or revision tips..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowResourceModal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingResource ? "Save Changes" : "Save Resource"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7 text-slate-800">
            <h2 className="text-lg font-bold text-slate-900">
              {editingFolder ? "Edit Folder" : "Create Resource Folder"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Group mind maps and formula sheets for unified batch assignment.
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
                  placeholder="e.g. JEE Class 11 — Physics Mind Maps"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    <option value="FOUNDATION">Foundation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subject (Optional)
                  </label>
                  <input
                    type="text"
                    value={folderForm.subject}
                    onChange={(e) => setFolderForm({ ...folderForm, subject: e.target.value })}
                    placeholder="e.g. Physics"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-primary focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={folderForm.description}
                  onChange={(e) => setFolderForm({ ...folderForm, description: e.target.value })}
                  placeholder="Target audience or syllabus units..."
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
                  {isSubmitting ? "Saving..." : editingFolder ? "Save Changes" : "Create Folder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
