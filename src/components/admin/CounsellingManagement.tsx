"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  ExternalLink,
  Edit2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  GraduationCap,
  Users,
  Link as LinkIcon,
  Check,
  X,
  HelpCircle,
} from "lucide-react";

interface BatchItem {
  id: string;
  name: string;
  academic_year: string;
  calendly_link?: string;
  is_active: boolean;
  enrolled_count: number;
  courses?: {
    id: string;
    code: string;
    name: string;
    exam_category: string;
  };
}

export default function CounsellingManagement() {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [examFilter, setExamFilter] = useState("all");

  // Editing state
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [tempUrl, setTempUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling");
      const data = await res.json();
      if (data.success) {
        setBatches(data.batches);
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to load counselling links from server");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSaveLink = async (batchId: string) => {
    setIsSaving(true);
    setError(null);

    if (tempUrl.trim() && !tempUrl.includes("calendly.com")) {
      setError("Please provide a valid Calendly URL (e.g. https://calendly.com/...)");
      setIsSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/counselling", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          calendlyUrl: tempUrl.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage("Calendly link updated successfully!");
        setEditingBatchId(null);
        setTempUrl("");
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to save Calendly link");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredBatches = batches.filter((b) => {
    const matchSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.courses?.name && b.courses.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchExam =
      examFilter === "all" || b.courses?.exam_category === examFilter;
    return matchSearch && matchExam;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-500 text-xs font-semibold mb-2">
            <Calendar className="w-3.5 h-3.5" />
            1-on-1 IITian Consultation Slots
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Batch-Specific Counselling Links
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure designated Calendly booking links for each cohort. Students can access their batch-specific mentor calendar directly in their student portal.
          </p>
        </div>

        <button
          onClick={fetchData}
          title="Refresh"
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-card hover:bg-muted/50 text-foreground transition-all shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Info notice */}
      <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 text-xs text-muted-foreground flex items-start gap-3">
        <HelpCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-foreground">
            Strict Isolation Notice
          </p>
          <p>
            The public website&apos;s general inquiry booking link remains locked at{" "}
            <code className="text-primary font-mono text-[11px]">
              calendly.com/edgeiit/iitian-couselling-edgeiit
            </code>
            . Links configured here apply strictly to logged-in enrolled students based on their assigned academic cohort.
          </p>
        </div>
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
            placeholder="Search batches..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Exam Formats</option>
            <option value="JEE">JEE Batches</option>
            <option value="NEET">NEET Batches</option>
            <option value="FOUNDATION">Foundation</option>
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
          <RefreshCw className="w-7 h-7 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium">Loading batches from Supabase...</p>
        </div>
      ) : filteredBatches.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
          <Calendar className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-semibold text-foreground">No batches found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Please configure academic batches in the &ldquo;Courses &amp; Batches&rdquo; section first.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBatches.map((batch) => {
            const isEditing = editingBatchId === batch.id;

            return (
              <div
                key={batch.id}
                className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        batch.courses?.exam_category === "JEE"
                          ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                      }`}
                    >
                      {batch.courses?.exam_category || "COHORT"}
                    </span>
                    <h3 className="text-base font-bold text-foreground">
                      {batch.name}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" />
                      {batch.courses?.name || "Program"}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {batch.academic_year}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {batch.enrolled_count} Enrolled
                    </span>
                  </div>

                  {/* Calendly URL Display or Input */}
                  {isEditing ? (
                    <div className="flex items-center gap-2 pt-2 max-w-lg">
                      <input
                        type="url"
                        value={tempUrl}
                        onChange={(e) => setTempUrl(e.target.value)}
                        placeholder="https://calendly.com/edgeiit/batch-alpha"
                        className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <button
                        onClick={() => handleSaveLink(batch.id)}
                        disabled={isSaving}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setEditingBatchId(null);
                          setTempUrl("");
                        }}
                        className="p-1.5 rounded-xl border border-border/60 hover:bg-muted/40 text-muted-foreground transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="pt-2 flex items-center gap-2">
                      {batch.calendly_link ? (
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-primary/10 border border-primary/20 text-xs font-mono text-primary">
                          <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate max-w-xs">{batch.calendly_link}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">
                          No batch-specific Calendly URL configured yet.
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {batch.calendly_link && !isEditing && (
                    <a
                      href={batch.calendly_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-border/70 hover:bg-muted/40 text-foreground transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Test Link
                    </a>
                  )}

                  {!isEditing && (
                    <button
                      onClick={() => {
                        setEditingBatchId(batch.id);
                        setTempUrl(batch.calendly_link || "");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-muted/60 hover:bg-muted text-foreground transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {batch.calendly_link ? "Change Link" : "Assign Link"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
