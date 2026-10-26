"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  BookOpen,
  Layers,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Archive,
  RefreshCw,
  Edit2,
  Calendar,
  Users,
  GraduationCap,
  ExternalLink,
  Tag,
  ArrowRight,
  FileQuestion,
  Share2,
  Award,
} from "lucide-react";

interface Course {
  id: string;
  code: string;
  name: string;
  exam_category: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  batches?: {
    id: string;
    name: string;
    academic_year: string;
    is_active: boolean;
  }[];
}

interface Batch {
  id: string;
  course_id: string;
  name: string;
  academic_year: string;
  start_date?: string;
  calendly_link?: string;
  is_active: boolean;
  created_at: string;
  enrolled_count: number;
  courses?: {
    id: string;
    code: string;
    name: string;
    exam_category: string;
  };
}

export default function CoursesManagement() {
  const [activeTab, setActiveTab] = useState<"batches" | "courses">("batches");
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Core Offering category selection: 1. JEE, 2. NEET, 3. NEET Dropper
  const [coreCategory, setCoreCategory] = useState<"ALL" | "JEE" | "NEET" | "DROPPER">("ALL");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExam, setSelectedExam] = useState("all");
  const [selectedCourseFilter, setSelectedCourseFilter] = useState("all");

  // Modals
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  // Form states
  const [courseForm, setCourseForm] = useState({
    code: "",
    name: "",
    examCategory: "JEE",
    description: "",
  });

  const [batchForm, setBatchForm] = useState({
    courseId: "",
    name: "",
    academicYear: "2026-2027",
    startDate: "",
    calendlyLink: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [cRes, bRes] = await Promise.all([
        fetch("/api/admin/courses"),
        fetch("/api/admin/batches"),
      ]);

      const cData = await cRes.json();
      const bData = await bRes.json();

      if (cData.success) {
        setCourses(cData.courses);
      } else {
        setError(cData.error || "Failed to load courses");
      }

      if (bData.success) {
        setBatches(bData.batches);
      } else {
        setError(bData.error || "Failed to load batches");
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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (editingCourse) {
        const res = await fetch("/api/admin/courses", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingCourse.id,
            name: courseForm.name,
            exam_category: courseForm.examCategory,
            description: courseForm.description,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Course updated successfully!`);
          setShowCourseModal(false);
          setEditingCourse(null);
          fetchData();
        } else {
          setError(data.error);
        }
      } else {
        const res = await fetch("/api/admin/courses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(courseForm),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Course "${courseForm.name}" created!`);
          setShowCourseModal(false);
          setCourseForm({ code: "", name: "", examCategory: "JEE", description: "" });
          fetchData();
        } else {
          setError(data.error);
        }
      }
    } catch {
      setError("Failed to save course");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateOrUpdateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      if (editingBatch) {
        const res = await fetch("/api/admin/batches", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingBatch.id,
            name: batchForm.name,
            academic_year: batchForm.academicYear,
            start_date: batchForm.startDate || null,
            calendly_link: batchForm.calendlyLink || null,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Batch "${batchForm.name}" updated!`);
          setShowBatchModal(false);
          setEditingBatch(null);
          fetchData();
        } else {
          setError(data.error);
        }
      } else {
        const res = await fetch("/api/admin/batches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(batchForm),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Batch "${batchForm.name}" created!`);
          setShowBatchModal(false);
          setBatchForm({
            courseId: courses[0]?.id || "",
            name: "",
            academicYear: "2026-2027",
            startDate: "",
            calendlyLink: "",
          });
          fetchData();
        } else {
          setError(data.error);
        }
      }
    } catch {
      setError("Failed to save batch");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleBatchStatus = async (batch: Batch) => {
    try {
      const res = await fetch("/api/admin/batches", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: batch.id,
          is_active: !batch.is_active,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Batch ${batch.name} is now ${!batch.is_active ? "Active" : "Archived"}`);
        fetchData();
      }
    } catch {
      setError("Failed to change batch status");
    }
  };

  const toggleCourseStatus = async (course: Course) => {
    try {
      const res = await fetch("/api/admin/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: course.id,
          is_active: !course.is_active,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Course ${course.name} is now ${!course.is_active ? "Active" : "Archived"}`);
        fetchData();
      }
    } catch {
      setError("Failed to change course status");
    }
  };

  // Helper to identify dropper offerings
  const isDropper = (c?: { code?: string; name?: string }) => {
    const code = c?.code?.toUpperCase() || "";
    const name = c?.name?.toUpperCase() || "";
    return code.includes("DROPPER") || name.includes("DROPPER") || name.includes("REPEATER");
  };

  // Derived stats for the three core offerings
  const jeeBatchesCount = batches.filter((b) => b.courses?.exam_category === "JEE" && !isDropper(b.courses)).length;
  const jeeStudentsCount = batches
    .filter((b) => b.courses?.exam_category === "JEE" && !isDropper(b.courses))
    .reduce((sum, b) => sum + (b.enrolled_count || 0), 0);

  const neetBatchesCount = batches.filter((b) => b.courses?.exam_category === "NEET" && !isDropper(b.courses)).length;
  const neetStudentsCount = batches
    .filter((b) => b.courses?.exam_category === "NEET" && !isDropper(b.courses))
    .reduce((sum, b) => sum + (b.enrolled_count || 0), 0);

  const dropperBatchesCount = batches.filter((b) => isDropper(b.courses)).length;
  const dropperStudentsCount = batches
    .filter((b) => isDropper(b.courses))
    .reduce((sum, b) => sum + (b.enrolled_count || 0), 0);

  // Filtered lists
  const filteredBatches = batches.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.courses?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.courses?.code.toLowerCase().includes(searchQuery.toLowerCase());
    
    let matchesCore = true;
    if (coreCategory === "JEE") {
      matchesCore = b.courses?.exam_category === "JEE" && !isDropper(b.courses);
    } else if (coreCategory === "NEET") {
      matchesCore = b.courses?.exam_category === "NEET" && !isDropper(b.courses);
    } else if (coreCategory === "DROPPER") {
      matchesCore = isDropper(b.courses);
    }

    const matchesExam =
      selectedExam === "all" || b.courses?.exam_category === selectedExam;
    const matchesCourse =
      selectedCourseFilter === "all" || b.course_id === selectedCourseFilter;
    return matchesSearch && matchesCore && matchesExam && matchesCourse;
  });

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase());

    let matchesCore = true;
    if (coreCategory === "JEE") {
      matchesCore = c.exam_category === "JEE" && !isDropper(c);
    } else if (coreCategory === "NEET") {
      matchesCore = c.exam_category === "NEET" && !isDropper(c);
    } else if (coreCategory === "DROPPER") {
      matchesCore = isDropper(c);
    }

    const matchesExam =
      selectedExam === "all" || c.exam_category === selectedExam;
    return matchesSearch && matchesCore && matchesExam;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 text-xs font-semibold mb-2">
            <Layers className="w-3.5 h-3.5" />
            Academic Catalog & Cohort Management
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Courses & Batches
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure target programs, active batches, student counts, and direct test/resource workflows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingCourse(null);
              setCourseForm({ code: "", name: "", examCategory: "JEE", description: "" });
              setShowCourseModal(true);
            }}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-border/80 bg-card hover:bg-muted/50 text-foreground transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            New Course
          </button>
          <button
            onClick={() => {
              setEditingBatch(null);
              setBatchForm({
                courseId: courses[0]?.id || "",
                name: "",
                academicYear: "2026-2027",
                startDate: "",
                calendlyLink: "",
              });
              setShowBatchModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Create Batch
          </button>
        </div>
      </div>

      {/* 3 Core Course Offerings Highlight */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Target Course Offerings
          </span>
          {coreCategory !== "ALL" && (
            <button
              onClick={() => setCoreCategory("ALL")}
              className="text-xs text-primary hover:underline font-medium"
            >
              Reset to All Offerings
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. JEE */}
          <button
            type="button"
            onClick={() => setCoreCategory(coreCategory === "JEE" ? "ALL" : "JEE")}
            className={`p-4 rounded-2xl border text-left transition-all ${
              coreCategory === "JEE"
                ? "border-amber-500 bg-amber-500/10 shadow-sm"
                : "border-border/60 bg-card hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                1. JEE
              </span>
              <BookOpen className="w-4 h-4 text-amber-500" />
            </div>
            <h3 className="text-sm font-bold text-foreground">JEE (Main & Advanced)</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Comprehensive 2-Year & 1-Year Cohorts
            </p>
            <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-border/40 text-[11px] text-muted-foreground">
              <span>{jeeBatchesCount} Active Batches</span>
              <span>•</span>
              <span className="font-semibold text-foreground">{jeeStudentsCount} Enrolled</span>
            </div>
          </button>

          {/* 2. NEET */}
          <button
            type="button"
            onClick={() => setCoreCategory(coreCategory === "NEET" ? "ALL" : "NEET")}
            className={`p-4 rounded-2xl border text-left transition-all ${
              coreCategory === "NEET"
                ? "border-emerald-500 bg-emerald-500/10 shadow-sm"
                : "border-border/60 bg-card hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                2. NEET
              </span>
              <Award className="w-4 h-4 text-emerald-500" />
            </div>
            <h3 className="text-sm font-bold text-foreground">NEET (Medical UG)</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Class 11 & Class 12 Medical Batches
            </p>
            <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-border/40 text-[11px] text-muted-foreground">
              <span>{neetBatchesCount} Active Batches</span>
              <span>•</span>
              <span className="font-semibold text-foreground">{neetStudentsCount} Enrolled</span>
            </div>
          </button>

          {/* 3. NEET Dropper */}
          <button
            type="button"
            onClick={() => setCoreCategory(coreCategory === "DROPPER" ? "ALL" : "DROPPER")}
            className={`p-4 rounded-2xl border text-left transition-all ${
              coreCategory === "DROPPER"
                ? "border-purple-500 bg-purple-500/10 shadow-sm"
                : "border-border/60 bg-card hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                3. NEET Dropper
              </span>
              <GraduationCap className="w-4 h-4 text-purple-500" />
            </div>
            <h3 className="text-sm font-bold text-foreground">NEET Dropper / Repeaters</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Intensive Dropper Cohorts & Rankers
            </p>
            <div className="flex items-center gap-3 mt-3 pt-2.5 border-t border-border/40 text-[11px] text-muted-foreground">
              <span>{dropperBatchesCount} Active Batches</span>
              <span>•</span>
              <span className="font-semibold text-foreground">{dropperStudentsCount} Enrolled</span>
            </div>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40">
        <button
          onClick={() => setActiveTab("batches")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "batches"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          Active Batches ({filteredBatches.length})
        </button>
        <button
          onClick={() => setActiveTab("courses")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "courses"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Course Catalog ({filteredCourses.length})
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

      {/* Filter toolbar */}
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

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
          <select
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
          >
            <option value="all">All Exam Categories</option>
            <option value="JEE">JEE</option>
            <option value="NEET">NEET</option>
            <option value="FOUNDATION">Foundation</option>
          </select>

          {activeTab === "batches" && (
            <select
              value={selectedCourseFilter}
              onChange={(e) => setSelectedCourseFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground focus:outline-none"
            >
              <option value="all">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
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
          <p className="text-sm font-medium">Loading catalog data from Supabase...</p>
        </div>
      ) : activeTab === "batches" ? (
        filteredBatches.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
            <GraduationCap className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
            <h3 className="text-base font-semibold text-foreground">No batches found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              Create a batch like "JEE Class 11 (2026-27)" to start enrolling students and assigning resources.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBatches.map((batch) => (
              <div
                key={batch.id}
                className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        batch.courses?.exam_category === "JEE"
                          ? "bg-amber-500/10 text-amber-500 border border-amber-500/20"
                          : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                      }`}
                    >
                      <Tag className="w-2.5 h-2.5" />
                      {batch.courses?.exam_category || "COURSE"}
                    </span>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        batch.is_active
                          ? "bg-emerald-500/10 text-emerald-500"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {batch.is_active ? "Active" : "Archived"}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground line-clamp-1">
                    {batch.name}
                  </h3>

                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                    <BookOpen className="w-3 h-3 shrink-0" />
                    <span>{batch.courses?.name || "Unassigned Course"}</span>
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-border/40 text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">
                        Academic Year
                      </span>
                      <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-muted-foreground" />
                        {batch.academic_year}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase text-muted-foreground block font-medium">
                        Enrolled
                      </span>
                      <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                        <Users className="w-3 h-3 text-muted-foreground" />
                        {batch.enrolled_count} Students
                      </span>
                    </div>
                  </div>

                  {batch.calendly_link && (
                    <div className="mt-3 p-2 rounded-xl bg-muted/40 text-[11px] flex items-center justify-between text-muted-foreground">
                      <span className="truncate pr-2">Calendly: {batch.calendly_link}</span>
                      <a
                        href={batch.calendly_link}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-border/40">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href="/AB/BC/CD/admin/tests"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20 text-[11px] font-semibold transition-colors"
                      title="Manage tests for this batch"
                    >
                      <FileQuestion className="w-3 h-3" />
                      Tests
                    </Link>
                    <Link
                      href="/AB/BC/CD/admin/resources"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/20 text-[11px] font-semibold transition-colors"
                      title="Assign Mind Maps and Formula Sheets"
                    >
                      <Share2 className="w-3 h-3" />
                      Resources
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingBatch(batch);
                        setBatchForm({
                          courseId: batch.course_id,
                          name: batch.name,
                          academicYear: batch.academic_year,
                          startDate: batch.start_date || "",
                          calendlyLink: batch.calendly_link || "",
                        });
                        setShowBatchModal(true);
                      }}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs inline-flex items-center gap-1"
                      title="Edit Batch"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => toggleBatchStatus(batch)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs inline-flex items-center gap-1"
                      title={batch.is_active ? "Archive Batch" : "Activate Batch"}
                    >
                      <Archive className="w-3.5 h-3.5" />
                      {batch.is_active ? "Archive" : "Activate"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredCourses.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
          <BookOpen className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
          <h3 className="text-base font-semibold text-foreground">No courses found</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Create academic courses like "JEE 2-Year Program" or "NEET Droppers".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCourses.map((course) => (
            <div
              key={course.id}
              className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                      {course.code}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        course.exam_category === "JEE"
                          ? "bg-amber-500/10 text-amber-500"
                          : "bg-emerald-500/10 text-emerald-500"
                      }`}
                    >
                      {course.exam_category}
                    </span>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      course.is_active
                        ? "bg-emerald-500/10 text-emerald-500"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {course.is_active ? "Active" : "Archived"}
                  </span>
                </div>

                <h3 className="text-base font-bold text-foreground">{course.name}</h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {course.description || "No description provided."}
                </p>

                <div className="mt-4 pt-3 border-t border-border/40 text-xs text-muted-foreground flex items-center justify-between">
                  <span>Batches under course:</span>
                  <span className="font-semibold text-foreground">
                    {course.batches?.length || 0} Batches
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-border/40">
                <button
                  onClick={() => {
                    setEditingCourse(course);
                    setCourseForm({
                      code: course.code,
                      name: course.name,
                      examCategory: course.exam_category,
                      description: course.description || "",
                    });
                    setShowCourseModal(true);
                  }}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors text-xs inline-flex items-center gap-1"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => toggleCourseStatus(course)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors text-xs inline-flex items-center gap-1"
                >
                  <Archive className="w-3.5 h-3.5" />
                  {course.is_active ? "Archive" : "Activate"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Course Modal */}
      {showCourseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border shadow-2xl p-6">
            <h2 className="text-lg font-bold text-foreground">
              {editingCourse ? "Edit Course" : "Create New Course"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define the academic syllabus code and target exam.
            </p>

            <form onSubmit={handleCreateCourse} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Course Code *
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingCourse)}
                  value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
                  placeholder="e.g. JEE-11, NEET-DROPPER"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-muted/40 border border-border/60 text-foreground uppercase focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Course Name *
                </label>
                <input
                  type="text"
                  required
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  placeholder="e.g. JEE 2-Year Comprehensive Program (Class 11)"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Exam Category *
                </label>
                <select
                  value={courseForm.examCategory}
                  onChange={(e) => setCourseForm({ ...courseForm, examCategory: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="JEE">JEE (Main & Advanced)</option>
                  <option value="NEET">NEET (Medical Entrance)</option>
                  <option value="FOUNDATION">Foundation (Class 9-10)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Optional syllabus details or target year overview..."
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-border/70 hover:bg-muted/40 text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingCourse ? "Save Changes" : "Create Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border shadow-2xl p-6">
            <h2 className="text-lg font-bold text-foreground">
              {editingBatch ? "Edit Batch" : "Create New Batch"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Set up student cohorts, academic year, and Calendly meeting links.
            </p>

            <form onSubmit={handleCreateOrUpdateBatch} className="mt-4 space-y-3.5">
              {!editingBatch && (
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Select Course *
                  </label>
                  <select
                    required
                    value={batchForm.courseId}
                    onChange={(e) => setBatchForm({ ...batchForm, courseId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.exam_category})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Batch Name *
                </label>
                <input
                  type="text"
                  required
                  value={batchForm.name}
                  onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                  placeholder="e.g. JEE Class 11 — Alpha Batch"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={batchForm.academicYear}
                    onChange={(e) => setBatchForm({ ...batchForm, academicYear: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={batchForm.startDate}
                    onChange={(e) => setBatchForm({ ...batchForm, startDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-foreground mb-1">
                  Batch Calendly Link (Optional)
                </label>
                <input
                  type="url"
                  value={batchForm.calendlyLink}
                  onChange={(e) => setBatchForm({ ...batchForm, calendlyLink: e.target.value })}
                  placeholder="https://calendly.com/edgeiit/batch-alpha"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/60 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <span className="text-[10px] text-muted-foreground mt-0.5 block">
                  Counselling link allocated exclusively to this batch's enrolled students.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/40">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-border/70 hover:bg-muted/40 text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingBatch ? "Save Changes" : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
