"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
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
  BookOpen,
  FileQuestion,
  Share2,
  ShieldCheck,
  Image as ImageIcon,
} from "lucide-react";
import BatchPosterModal from "./BatchPosterModal";
import BatchAitsScheduleModal from "./BatchAitsScheduleModal";
import { broadcastPricingUpdate } from "@/lib/livePricingSync";

interface Course {
  id: string;
  code: string;
  name: string;
  exam_category: string;
  description?: string;
  actual_price?: number;
  discounted_price?: number;
  has_discount?: boolean;
  course_discount?: number;
  selling_price?: number;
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

export const STANDARD_BATCH_NAMES = [
  "JEE 11",
  "JEE 12",
  "JEE Dropper",
  "NEET 11",
  "NEET 12",
  "NEET Dropper",
];

export default function CoursesManagement() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // View Switcher: "batches" | "pricing"
  const [activeTab, setActiveTab] = useState<"batches" | "pricing">("batches");

  // Course Pricing Modals & Form
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [editingCoursePricing, setEditingCoursePricing] = useState<Course | null>(null);
  const [pricingForm, setPricingForm] = useState({
    actualPrice: 750,
    discountedPrice: 750,
    hasDiscount: false,
  });
  const [pricingError, setPricingError] = useState<string | null>(null);
  const [isSavingPricing, setIsSavingPricing] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExam, setSelectedExam] = useState<"all" | "JEE" | "NEET">("all");

  // Modals
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [posterBatch, setPosterBatch] = useState<Batch | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleBatch, setScheduleBatch] = useState<Batch | null>(null);

  // Form state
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
        setCourses(cData.courses || []);
      } else {
        setError(cData.error || "Failed to load courses");
      }

      if (bData.success) {
        setBatches(bData.batches || []);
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
            name: batchForm.name.trim(),
            academic_year: batchForm.academicYear.trim(),
            start_date: batchForm.startDate || null,
            calendly_link: batchForm.calendlyLink?.trim() || null,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Batch "${batchForm.name}" updated successfully!`);
          setShowBatchModal(false);
          setEditingBatch(null);
          fetchData();
        } else {
          setError(data.error || "Failed to update batch");
        }
      } else {
        const res = await fetch("/api/admin/batches", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            courseId: batchForm.courseId,
            name: batchForm.name.trim(),
            academicYear: batchForm.academicYear.trim(),
            startDate: batchForm.startDate || null,
            calendlyLink: batchForm.calendlyLink?.trim() || null,
          }),
        });
        const data = await res.json();
        if (data.success) {
          setSuccessMessage(`Batch "${batchForm.name}" created successfully!`);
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
          setError(data.error || "Failed to create batch");
        }
      }
    } catch {
      setError("Failed to save batch details");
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
        setSuccessMessage(`Batch "${batch.name}" is now ${!batch.is_active ? "Active" : "Archived"}`);
        fetchData();
      } else {
        setError(data.error || "Failed to change batch status");
      }
    } catch {
      setError("Failed to change batch status");
    }
  };

  const handleOpenPricingModal = (course: Course) => {
    setEditingCoursePricing(course);
    const actual = typeof course.actual_price === "number" ? course.actual_price : 750;
    const discounted = typeof course.discounted_price === "number" ? course.discounted_price : actual;
    const hasDiscount = Boolean(course.has_discount && discounted < actual);
    setPricingForm({
      actualPrice: actual,
      discountedPrice: discounted,
      hasDiscount,
    });
    setPricingError(null);
    setShowPricingModal(true);
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoursePricing) return;

    const actual = Math.round(Number(pricingForm.actualPrice));
    const discounted = pricingForm.hasDiscount ? Math.round(Number(pricingForm.discountedPrice)) : actual;

    if (isNaN(actual) || actual < 0) {
      setPricingError("Actual Price must be a non-negative number.");
      return;
    }
    if (isNaN(discounted) || discounted < 0) {
      setPricingError("Discounted Price must be a non-negative number.");
      return;
    }
    if (discounted > actual) {
      setPricingError("Discounted Price cannot be greater than Actual Price.");
      return;
    }

    setIsSavingPricing(true);
    setPricingError(null);

    try {
      const res = await fetch("/api/admin/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingCoursePricing.id,
          actual_price: actual,
          discounted_price: pricingForm.hasDiscount ? discounted : null,
        }),
      });

      const data = await res.json();
      if (data.success) {
        broadcastPricingUpdate(data.pricing);
        setSuccessMessage(`Pricing for "${editingCoursePricing.name}" updated successfully! (Actual: ₹${actual}, Selling: ₹${discounted})`);
        setShowPricingModal(false);
        setEditingCoursePricing(null);
        fetchData();
      } else {
        setPricingError(data.error || "Failed to update course pricing.");
      }
    } catch {
      setPricingError("Network error while updating course pricing.");
    } finally {
      setIsSavingPricing(false);
    }
  };

  // Filtered batches
  const filteredBatches = batches.filter((b) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      b.name.toLowerCase().includes(q) ||
      (b.courses?.name || "").toLowerCase().includes(q) ||
      (b.courses?.code || "").toLowerCase().includes(q);

    const matchesExam =
      selectedExam === "all" || b.courses?.exam_category === selectedExam;

    return matchesSearch && matchesExam;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 text-[#173F7A] text-xs font-semibold mb-2">
            <Layers className="w-3.5 h-3.5 text-[#173F7A]" />
            <span>Academic Batches & Course Pricing Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {activeTab === "batches" ? "Batches & Cohorts" : "Course Pricing & Offers"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {activeTab === "batches"
              ? "Manage the six standard student cohorts, active enrollments, and direct test/resource workflows."
              : "Configure dynamic Actual Price (MRP) and Discounted Price (Offer Price) for each student curriculum."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "batches" && (
            <button
              onClick={() => {
                setEditingBatch(null);
                setBatchForm({
                  courseId: courses[0]?.id || "",
                  name: "",
                  academicYear: "2026-2027",
                  startDate: "",
                  calendlyLink: "https://calendly.com/edgeiit/iitian-couselling-edgeiit",
                });
                setShowBatchModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all shadow-md shadow-[#173F7A]/20"
            >
              <Plus className="w-4 h-4" />
              <span>Create Batch</span>
            </button>
          )}
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-border/40 pb-2">
        <button
          onClick={() => setActiveTab("batches")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "batches"
              ? "bg-[#173F7A] text-white shadow-sm"
              : "bg-muted/40 text-muted-foreground hover:text-foreground"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Academic Batches ({batches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("pricing")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "pricing"
              ? "bg-[#173F7A] text-white shadow-sm"
              : "bg-muted/40 text-muted-foreground hover:text-foreground"
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Course Pricing &amp; Offers ({courses.length})</span>
        </button>
      </div>

      {/* 2. Notifications */}
      {error && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 text-xs">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-xs font-semibold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 3. Batches View or Course Pricing View */}
      {activeTab === "batches" ? (
        <>
          {/* Search and Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60 shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search batches..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-muted/40 border border-border/50 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/40 border border-border/50 text-xs">
                <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                <select
                  value={selectedExam}
                  onChange={(e) => setSelectedExam(e.target.value as "all" | "JEE" | "NEET")}
                  className="bg-transparent text-xs text-foreground font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all">All Exam Categories</option>
                  <option value="JEE">JEE Batches</option>
                  <option value="NEET">NEET Batches</option>
                </select>
              </div>

              <div className="text-xs text-muted-foreground px-2 hidden md:block">
                Showing <strong className="text-foreground">{filteredBatches.length}</strong> batches
              </div>

              <button
                onClick={fetchData}
                title="Refresh batches"
                className="p-2 rounded-xl border border-border/50 bg-card hover:bg-muted/50 text-muted-foreground transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Batches Grid */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
              <RefreshCw className="w-7 h-7 animate-spin text-[#173F7A] mb-3" />
              <p className="text-xs font-semibold">Loading batches from Supabase...</p>
            </div>
          ) : filteredBatches.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40">
              <GraduationCap className="w-10 h-10 mx-auto text-muted-foreground/50 mb-3" />
              <h3 className="text-base font-bold text-foreground">No batches found</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                {searchQuery
                  ? "No batches matched your filter criteria."
                  : "Standard batches are loading from database."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBatches.map((batch) => {
                const isStandard = STANDARD_BATCH_NAMES.includes(batch.name);
                const examCategory = batch.courses?.exam_category || (batch.name.startsWith("NEET") ? "NEET" : "JEE");

                return (
                  <div
                    key={batch.id}
                    className="p-5 rounded-2xl border border-border/60 bg-white hover:border-[#173F7A]/30 transition-all shadow-xs flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Badges Row */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              examCategory === "JEE"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            }`}
                          >
                            <Tag className="w-2.5 h-2.5" />
                            <span>{examCategory}</span>
                          </span>

                          {isStandard ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#173F7A] border border-blue-200">
                              <ShieldCheck className="w-2.5 h-2.5" />
                              <span>Standard Batch</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                              Custom Cohort
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            batch.is_active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          {batch.is_active ? "Active" : "Archived"}
                        </span>
                      </div>

                      {/* Batch Title */}
                      <h3 className="text-lg font-bold text-[#202124] tracking-tight group-hover:text-[#173F7A] transition-colors">
                        {batch.name}
                      </h3>

                      {/* Course Name */}
                      <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                        <BookOpen className="w-3 h-3 shrink-0 text-slate-400" />
                        <span className="line-clamp-1">{batch.courses?.name || "Standard Curriculum"}</span>
                      </p>

                      {/* Metadata Row */}
                      <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-[10px] uppercase text-slate-400 block font-bold tracking-wider">
                            Academic Year
                          </span>
                          <span className="font-semibold text-slate-700 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{batch.academic_year || "2026-2027"}</span>
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] uppercase text-slate-400 block font-bold tracking-wider">
                            Enrolled
                          </span>
                          <span className="font-semibold text-[#173F7A] flex items-center gap-1 mt-0.5">
                            <Users className="w-3 h-3 text-[#173F7A]" />
                            <span>{batch.enrolled_count} Students</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Actions Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href="/AB/BC/CD/admin/tests"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 text-[11px] font-bold transition-colors border border-purple-200"
                          title="Manage tests for this batch"
                        >
                          <FileQuestion className="w-3 h-3" />
                          <span>Tests</span>
                        </Link>
                        <Link
                          href="/AB/BC/CD/admin/resources"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold transition-colors border border-indigo-200"
                          title="Assign Mind Maps"
                        >
                          <Share2 className="w-3 h-3" />
                          <span>Resources</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setPosterBatch(batch);
                            setShowPosterModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#173F7A] hover:bg-blue-100 text-[11px] font-bold transition-colors border border-blue-200"
                          title={`Upload or manage promotional poster for ${batch.name}`}
                        >
                          <ImageIcon className="w-3 h-3" />
                          <span>Poster</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setScheduleBatch(batch);
                            setShowScheduleModal(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-[11px] font-bold transition-colors border border-emerald-200"
                          title={`Upload or manage AITS schedule for ${batch.name}`}
                        >
                          <Calendar className="w-3 h-3" />
                          <span>AITS Schedule</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBatch(batch);
                            setBatchForm({
                              courseId: batch.course_id,
                              name: batch.name,
                              academicYear: batch.academic_year || "2026-2027",
                              startDate: batch.start_date || "",
                              calendlyLink: batch.calendly_link || "",
                            });
                            setShowBatchModal(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#173F7A] hover:bg-slate-100 transition-colors text-xs inline-flex items-center gap-1"
                          title="Edit Batch"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBatchStatus(batch)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors text-xs inline-flex items-center gap-1"
                          title={batch.is_active ? "Archive Batch" : "Activate Batch"}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Course Pricing View */
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-border/60 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Course Pricing Configuration
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Set the Actual Price (MRP) and Discounted Price (Offer Price) for each curriculum. Coupons stack directly on top of discounted prices.
              </p>
            </div>
            <button
              onClick={fetchData}
              title="Refresh pricing"
              className="p-2 rounded-xl border border-border/50 bg-card hover:bg-muted/50 text-muted-foreground transition-colors shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((course) => {
              const actual = typeof course.actual_price === "number" ? course.actual_price : 750;
              const discounted = typeof course.discounted_price === "number" ? course.discounted_price : actual;
              const hasDiscount = Boolean(course.has_discount && discounted < actual);
              const courseDiscount = hasDiscount ? actual - discounted : 0;
              const sellingPrice = hasDiscount ? discounted : actual;

              return (
                <div
                  key={course.id}
                  className="p-5 rounded-2xl border border-border/60 bg-white hover:border-[#173F7A]/30 transition-all shadow-xs flex flex-col justify-between group"
                >
                  <div>
                    {/* Top Exam Category Badge */}
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          course.exam_category === "JEE"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        <Tag className="w-2.5 h-2.5" />
                        <span>{course.exam_category}</span>
                      </span>

                      {hasDiscount ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Offer Active (-₹{courseDiscount})
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          Standard Price
                        </span>
                      )}
                    </div>

                    {/* Course Title & Code */}
                    <h3 className="text-base font-bold text-[#202124] tracking-tight group-hover:text-[#173F7A] transition-colors">
                      {course.name}
                    </h3>
                    <span className="text-[11px] font-mono font-medium text-slate-400 block mt-0.5">
                      Code: {course.code}
                    </span>

                    {/* Pricing Cards */}
                    <div className="mt-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 font-medium">Actual Price (MRP)</span>
                        <span className={`font-semibold ${hasDiscount ? "line-through text-slate-400" : "text-slate-800"}`}>
                          ₹{actual}
                        </span>
                      </div>

                      {hasDiscount && (
                        <div className="flex items-center justify-between text-xs text-emerald-700 font-medium">
                          <span>Discounted Price</span>
                          <span className="font-bold">₹{discounted}</span>
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Effective Selling Price</span>
                        <span className="text-base font-extrabold text-[#173F7A]">
                          ₹{sellingPrice}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() => handleOpenPricingModal(course)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] text-xs font-bold transition-all shadow-xs"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Configure Pricing</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Create / Edit Batch Modal */}
      {showBatchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7">
            <h2 className="text-lg font-bold text-[#173F7A]">
              {editingBatch ? "Edit Batch" : "Create New Batch"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure student cohorts and academic year.
            </p>

            <form onSubmit={handleCreateOrUpdateBatch} className="mt-5 space-y-4">
              {!editingBatch && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Associated Course Curriculum *
                  </label>
                  <select
                    required
                    value={batchForm.courseId}
                    onChange={(e) => setBatchForm({ ...batchForm, courseId: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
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
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Batch Name *
                </label>
                <input
                  type="text"
                  required
                  value={batchForm.name}
                  onChange={(e) => setBatchForm({ ...batchForm, name: e.target.value })}
                  placeholder="e.g. JEE 11, NEET Dropper"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Academic Year *
                  </label>
                  <input
                    type="text"
                    required
                    value={batchForm.academicYear}
                    onChange={(e) => setBatchForm({ ...batchForm, academicYear: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={batchForm.startDate}
                    onChange={(e) => setBatchForm({ ...batchForm, startDate: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingBatch ? "Save Changes" : "Create Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Configure Course Pricing Modal */}
      {showPricingModal && editingCoursePricing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#173F7A]">
                  Course Pricing Configuration
                </span>
                <h2 className="text-base font-bold text-[#202124] mt-0.5">
                  {editingCoursePricing.name}
                </h2>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                {editingCoursePricing.code}
              </span>
            </div>

            {pricingError && (
              <div className="mt-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pricingError}</span>
              </div>
            )}

            <form onSubmit={handleSavePricing} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Actual Price (MRP in ₹) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={pricingForm.actualPrice}
                  onChange={(e) =>
                    setPricingForm({
                      ...pricingForm,
                      actualPrice: Math.max(0, parseInt(e.target.value) || 0),
                    })
                  }
                  placeholder="e.g. 1000"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  The base list price for this course curriculum.
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pricingForm.hasDiscount}
                    onChange={(e) =>
                      setPricingForm({
                        ...pricingForm,
                        hasDiscount: e.target.checked,
                        discountedPrice: e.target.checked
                          ? Math.min(pricingForm.discountedPrice, pricingForm.actualPrice)
                          : pricingForm.actualPrice,
                      })
                    }
                    className="w-4 h-4 rounded text-[#173F7A] focus:ring-[#173F7A]"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Apply Course Discount (Offer Price)
                  </span>
                </label>

                {pricingForm.hasDiscount && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      Discounted Price (Selling Price in ₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={pricingForm.actualPrice}
                      step="1"
                      required
                      value={pricingForm.discountedPrice}
                      onChange={(e) =>
                        setPricingForm({
                          ...pricingForm,
                          discountedPrice: Math.max(0, parseInt(e.target.value) || 0),
                        })
                      }
                      placeholder="e.g. 800"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Must be less than or equal to Actual Price (₹{pricingForm.actualPrice}).
                    </span>
                  </div>
                )}
              </div>

              {/* Pricing Live Preview */}
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-1">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Actual Price:</span>
                  <span className={pricingForm.hasDiscount ? "line-through" : "font-bold text-slate-800"}>
                    ₹{pricingForm.actualPrice}
                  </span>
                </div>
                {pricingForm.hasDiscount && (
                  <>
                    <div className="flex items-center justify-between text-emerald-700">
                      <span>Course Discount:</span>
                      <span className="font-bold">
                        -₹{Math.max(0, pricingForm.actualPrice - pricingForm.discountedPrice)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-bold text-[#173F7A] pt-1 border-t border-blue-200">
                      <span>Selling Price:</span>
                      <span>₹{pricingForm.discountedPrice}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowPricingModal(false);
                    setEditingCoursePricing(null);
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPricing}
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors shadow-xs disabled:opacity-50"
                >
                  {isSavingPricing ? "Saving..." : "Save Pricing"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Batch Poster Upload & Management Modal */}
      <BatchPosterModal
        isOpen={showPosterModal}
        onClose={() => {
          setShowPosterModal(false);
          setPosterBatch(null);
        }}
        batch={posterBatch}
        onSuccess={(posterUrl) => {
          setSuccessMessage(
            posterUrl
              ? `Poster for "${posterBatch?.name}" updated successfully!`
              : `Default poster for "${posterBatch?.name}" restored.`
          );
          fetchData();
        }}
      />

      {/* Batch AITS Schedule Upload & Management Modal */}
      <BatchAitsScheduleModal
        isOpen={showScheduleModal}
        onClose={() => {
          setShowScheduleModal(false);
          setScheduleBatch(null);
        }}
        batch={scheduleBatch}
        onSuccess={(msg) => {
          setSuccessMessage(msg);
          fetchData();
        }}
      />
    </div>
  );
}
