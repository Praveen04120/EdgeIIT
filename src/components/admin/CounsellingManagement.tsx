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
  Clock,
  Ban,
  Phone,
  Mail,
  Eye,
  MessageSquare,
  ShieldAlert,
  CalendarCheck,
  RotateCcw,
  Download,
  Sliders,
  Plus,
  Minus,
  UserCheck,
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

interface CounsellingBookingItem {
  id: string;
  student_id: string;
  student_code?: string;
  student_name: string;
  student_phone: string;
  student_email: string;
  batch_id: string;
  batch_name: string;
  booking_date: string;
  slot_time: string;
  slot_index: number;
  motto: string;
  status: "requested" | "confirmed" | "completed" | "cancelled" | "rescheduled";
  rescheduled_from_id?: string | null;
  admin_notes?: string | null;
  assigned_mentor_name?: string;
  effective_mentor_name?: string;
  is_mentor_substituted?: boolean;
  created_at: string;
  updated_at: string;
}

interface BlockedSlotItem {
  id: string;
  date: string;
  slot_time?: string;
  reason?: string;
  created_at: string;
}

interface AvailableSlotItem {
  index: number;
  timeString: string;
  startTime: string;
  endTime: string;
  period: "morning" | "afternoon" | "evening";
  capacity?: number;
  bookedCount?: number;
  remainingCapacity?: number;
  isBooked: boolean;
  isBlocked: boolean;
  isPast: boolean;
  isAvailable: boolean;
}

interface SlotCapacityOverviewItem {
  date: string;
  slot_time: string;
  capacity: number;
  bookedCount: number;
  remainingCapacity: number;
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }).format(date);
  } catch {
    return dateStr;
  }
}

export default function CounsellingManagement() {
  const [activeTab, setActiveTab] = useState<"bookings" | "capacity" | "availability">("bookings");
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [bookings, setBookings] = useState<CounsellingBookingItem[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotItem[]>([]);
  const [customCapacities, setCustomCapacities] = useState<SlotCapacityOverviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filters for Bookings
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Booking Details Modal
  const [selectedBooking, setSelectedBooking] = useState<CounsellingBookingItem | null>(null);
  const [completingBooking, setCompletingBooking] = useState<CounsellingBookingItem | null>(null);
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Rescheduling Flow State (Part 5)
  const [reschedulingBooking, setReschedulingBooking] = useState<CounsellingBookingItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlots, setRescheduleSlots] = useState<AvailableSlotItem[]>([]);
  const [rescheduleLoadingSlots, setRescheduleLoadingSlots] = useState(false);
  const [rescheduleSelectedSlot, setRescheduleSelectedSlot] = useState<AvailableSlotItem | null>(null);
  const [rescheduleNotes, setRescheduleNotes] = useState("");
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);

  // Helper for tomorrow in IST YYYY-MM-DD
  const tomorrowMinDate = (() => {
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const [y, m, d] = today.split("-").map(Number);
    const tmrw = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0));
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(tmrw);
  })();

  const fetchRescheduleDateSlots = async (date: string) => {
    if (!date) return;
    setRescheduleLoadingSlots(true);
    setRescheduleSelectedSlot(null);
    try {
      const res = await fetch(`/api/admin/counselling?date=${encodeURIComponent(date)}`);
      const data = await res.json();
      if (data.success && data.dateSlots) {
        setRescheduleSlots(data.dateSlots.allSlots || []);
      } else {
        setRescheduleSlots([]);
      }
    } catch {
      setRescheduleSlots([]);
    } finally {
      setRescheduleLoadingSlots(false);
    }
  };

  const handleAdminReschedule = async () => {
    if (!reschedulingBooking || !rescheduleDate || !rescheduleSelectedSlot) return;
    setIsSubmittingReschedule(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          bookingId: reschedulingBooking.id,
          newDate: rescheduleDate,
          newSlotTime: rescheduleSelectedSlot.timeString,
          adminNotes: rescheduleNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || "Session rescheduled successfully.");
        setReschedulingBooking(null);
        fetchData();
      } else {
        setError(data.error || "Failed to reschedule session.");
      }
    } catch {
      setError("Network error while rescheduling session.");
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling");
      const data = await res.json();
      if (data.success) {
        setBatches(data.batches || []);
        setBookings(data.bookings || []);
        setBlockedSlots(data.blockedSlots || []);
        setCustomCapacities(data.slotCapacities || []);
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to load counselling records from server");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Slot Capacity Management State (Part 1.2)
  const upcomingCapacityDates = React.useMemo(() => {
    const list: Array<{ dateString: string; dayName: string; dayNumber: number; monthName: string; isSunday: boolean }> = [];
    const todayStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const [y, m, d] = todayStr.split("-").map(Number);

    for (let i = 1; i <= 14; i++) {
      const dt = new Date(Date.UTC(y, m - 1, d + i, 12, 0, 0));
      const dateString = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(dt);
      const dayName = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "short" }).format(dt);
      const monthName = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", month: "short" }).format(dt);
      const dayNumber = parseInt(
        new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", day: "numeric" }).format(dt),
        10
      );
      list.push({ dateString, dayName, dayNumber, monthName, isSunday: dayName === "Sun" });
    }
    return list;
  }, []);

  const [capacityDate, setCapacityDate] = useState<string>(() => tomorrowMinDate);
  const [capacityDateSlots, setCapacityDateSlots] = useState<AvailableSlotItem[]>([]);
  const [capacityDayName, setCapacityDayName] = useState<string>("");
  const [capacityLoading, setCapacityLoading] = useState(false);
  const [selectedCapacitySlotTime, setSelectedCapacitySlotTime] = useState<string | null>(null);
  const [capacityInputValue, setCapacityInputValue] = useState<number>(1);
  const [savingCapacity, setSavingCapacity] = useState(false);

  const fetchCapacityDateSlots = useCallback(async (date: string) => {
    if (!date) return;
    setCapacityLoading(true);
    try {
      const res = await fetch(`/api/admin/counselling?date=${encodeURIComponent(date)}`);
      const data = await res.json();
      if (data.success && data.dateSlots) {
        const allSlots: AvailableSlotItem[] = data.dateSlots.allSlots || [];
        setCapacityDateSlots(allSlots);
        setCapacityDayName(data.dateSlots.dayName || "");
        setSelectedCapacitySlotTime((prev) => {
          const matched = prev ? allSlots.find((s) => s.timeString === prev) : allSlots[0];
          if (matched) {
            setCapacityInputValue(matched.capacity ?? 1);
            return matched.timeString;
          }
          return null;
        });
      } else {
        setCapacityDateSlots([]);
      }
    } catch {
      setError("Failed to retrieve slot capacities for selected date.");
    } finally {
      setCapacityLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "capacity" && capacityDate) {
      fetchCapacityDateSlots(capacityDate);
    }
  }, [activeTab, capacityDate, fetchCapacityDateSlots]);

  const handleSaveSlotCapacity = async (slotTime: string, newCapacity: number) => {
    if (!capacityDate || !slotTime) return;
    setSavingCapacity(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_capacity",
          date: capacityDate,
          slot_time: slotTime,
          capacity: newCapacity,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || `Slot capacity updated to ${newCapacity}.`);
        await Promise.all([fetchCapacityDateSlots(capacityDate), fetchData()]);
      } else {
        setError(data.error || "Unable to update slot capacity.");
      }
    } catch {
      setError("Network error while updating slot capacity.");
    } finally {
      setSavingCapacity(false);
    }
  };

  // Export Complete Counselling Dataset to Excel (.xlsx)
  const handleDownloadExcel = async (scope: "all" | "filtered" = "all") => {
    setIsExportingExcel(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("scope", scope);
      if (scope === "filtered") {
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (batchFilter !== "all") params.set("batchId", batchFilter);
        if (dateFilter) params.set("date", dateFilter);
      }

      const res = await fetch(`/api/admin/counselling/export?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        setError(errData?.error || "Failed to generate Excel export.");
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);
      const filename = filenameMatch?.[1] || `edgeiit-counselling-bookings.xlsx`;

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setSuccessMessage("Counselling bookings Excel workbook downloaded successfully.");
    } catch {
      setError("Network error while generating Excel export.");
    } finally {
      setIsExportingExcel(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Update Status of Booking
  const handleUpdateBookingStatus = async (
    bookingId: string,
    newStatus: CounsellingBookingItem["status"],
    notes?: string
  ) => {
    setIsUpdatingStatus(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          status: newStatus,
          admin_notes: notes || selectedBooking?.admin_notes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(data.message || `Status updated to ${newStatus}`);
        if (selectedBooking && selectedBooking.id === bookingId) {
          setSelectedBooking({
            ...selectedBooking,
            status: newStatus,
            admin_notes: notes || selectedBooking.admin_notes,
          });
        }
        fetchData();
      } else {
        setError(data.error || "Failed to update status");
      }
    } catch {
      setError("Network error updating appointment status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Block Slot Workflow State
  const [selectedBlockDate, setSelectedBlockDate] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<AvailableSlotItem[]>([]);
  const [isLoadingDateSlots, setIsLoadingDateSlots] = useState(false);
  const [selectedSlotToBlock, setSelectedSlotToBlock] = useState<AvailableSlotItem | null>(null);
  const [showBlockConfirmModal, setShowBlockConfirmModal] = useState(false);
  const [dateInfo, setDateInfo] = useState<{ dayName?: string; totalSlots?: number } | null>(null);
  const [isBlocking, setIsBlocking] = useState(false);

  // Fetch available slots for a selected date
  const fetchDateSlots = useCallback(async (date: string) => {
    if (!date) {
      setAvailableSlots([]);
      setDateInfo(null);
      setSelectedSlotToBlock(null);
      return;
    }
    setIsLoadingDateSlots(true);
    setSelectedSlotToBlock(null);
    try {
      const res = await fetch(`/api/admin/counselling?date=${encodeURIComponent(date)}`);
      const data = await res.json();
      if (data.success && data.dateSlots) {
        setAvailableSlots(data.dateSlots.availableSlots || []);
        setDateInfo({
          dayName: data.dateSlots.dayName,
          totalSlots: data.dateSlots.totalSlots,
        });
      } else {
        setAvailableSlots([]);
        setDateInfo(null);
      }
    } catch {
      setError("Failed to retrieve schedule slots for selected date");
    } finally {
      setIsLoadingDateSlots(false);
    }
  }, []);

  const handleDateChange = (date: string) => {
    setSelectedBlockDate(date);
    fetchDateSlots(date);
  };

  const initiateBlockSlot = () => {
    if (!selectedBlockDate) {
      setError("Please select a date first.");
      return;
    }
    if (!selectedSlotToBlock) {
      setError("Please select a time slot to block.");
      return;
    }
    setShowBlockConfirmModal(true);
  };

  const confirmBlockSlot = async () => {
    if (!selectedBlockDate || !selectedSlotToBlock) return;
    setIsBlocking(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "block",
          date: selectedBlockDate,
          slot_time: selectedSlotToBlock.timeString,
          reason: "Administrative block",
        }),
      });
      const data = await res.json();
      if (data.success) {
        const blockedTime = selectedSlotToBlock.timeString;
        setSuccessMessage(`Slot successfully blocked: ${blockedTime} on ${formatDisplayDate(selectedBlockDate)}`);
        // Remove blocked slot immediately from available list
        setAvailableSlots((prev) => prev.filter((s) => s.timeString !== blockedTime));
        setSelectedSlotToBlock(null);
        setShowBlockConfirmModal(false);
        fetchData();
      } else {
        setError(data.error || "Failed to block slot");
        setShowBlockConfirmModal(false);
        // Refresh availability in case another admin or booking occurred
        fetchDateSlots(selectedBlockDate);
      }
    } catch {
      setError("Network error while blocking slot");
      setShowBlockConfirmModal(false);
    } finally {
      setIsBlocking(false);
    }
  };

  // Unblock Slot
  const handleUnblockSlot = async (slot: BlockedSlotItem) => {
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "unblock",
          date: slot.date,
          slot_time: slot.slot_time,
          id: slot.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage("Unblocked successfully");
        fetchData();
        if (selectedBlockDate === slot.date) {
          fetchDateSlots(selectedBlockDate);
        }
      } else {
        setError(data.error);
      }
    } catch {
      setError("Network error unblocking slot");
    }
  };

  // Filtered Bookings
  const filteredBookings = bookings.filter((b) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      b.student_name.toLowerCase().includes(q) ||
      b.student_phone.includes(q) ||
      b.student_email.toLowerCase().includes(q) ||
      (b.student_code && b.student_code.toLowerCase().includes(q)) ||
      b.batch_name.toLowerCase().includes(q);

    const matchStatus = statusFilter === "all" || b.status === statusFilter;
    const matchBatch =
      batchFilter === "all" ||
      b.batch_id === batchFilter ||
      b.batch_name.toLowerCase() === batchFilter.toLowerCase();
    const matchDate = !dateFilter || b.booking_date === dateFilter;

    return matchSearch && matchStatus && matchBatch && matchDate;
  });

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-semibold mb-2">
            <Calendar className="w-3.5 h-3.5" />
            <span>IITian Mentorship Booking Engine</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Counselling &amp; Mentorship Management
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage paid-batch student mentorship appointments, inspect student session mottos, manage availability, and configure fallback Calendly URLs.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border/80 bg-card hover:bg-muted/50 text-xs font-semibold text-foreground transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Alerts */}
      {successMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border/50 pb-2">
        <button
          onClick={() => setActiveTab("bookings")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "bookings"
              ? "bg-[#173F7A] text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Mentorship Bookings</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {bookings.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("capacity")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "capacity"
              ? "bg-[#173F7A] text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Slot Capacity Management</span>
          {customCapacities.filter((c) => c.capacity > 1).length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {customCapacities.filter((c) => c.capacity > 1).length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("availability")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "availability"
              ? "bg-[#173F7A] text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          }`}
        >
          <Ban className="w-4 h-4" />
          <span>Block Slots / Dates</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {blockedSlots.length}
          </span>
        </button>
      </div>

      {/* TAB 1: MENTORSHIP BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="space-y-4">
          {/* Filters Bar + Download Excel */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60">
            <div className="relative w-full lg:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, phone, batch..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto justify-between lg:justify-end">
              {/* Batch Filter Dropdown (Requirement 2.1) */}
              <select
                value={batchFilter}
                onChange={(e) => setBatchFilter(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 text-foreground font-semibold"
              >
                <option value="all">All Batches</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>

              {/* Status Filter (Requirement 2.3) */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 text-foreground font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="completed">Completed</option>
                <option value="rescheduled">Rescheduled</option>
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 text-foreground font-semibold"
              />

              {dateFilter && (
                <button
                  onClick={() => setDateFilter("")}
                  className="p-2 rounded-xl text-xs text-muted-foreground hover:text-foreground"
                  title="Clear date filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                disabled={isExportingExcel}
                onClick={() => handleDownloadExcel("all")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50"
                title="Download complete counselling booking dataset (.xlsx)"
              >
                <Download className={`w-3.5 h-3.5 ${isExportingExcel ? "animate-bounce" : ""}`} />
                <span>{isExportingExcel ? "Exporting..." : "Download Excel"}</span>
              </button>
            </div>
          </div>

          {/* Bookings Table */}
          {isLoading ? (
            <div className="p-16 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#173F7A]" />
              <span>Retrieving live counselling bookings...</span>
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-border/70 bg-card/40 space-y-2">
              <CalendarCheck className="w-8 h-8 mx-auto text-muted-foreground/40" />
              <p className="text-xs font-bold text-foreground">No bookings found</p>
              <p className="text-[11px] text-muted-foreground">
                {bookings.length === 0
                  ? "No student has requested a mentorship session yet."
                  : "No bookings match the selected filters."}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 border-b border-border/50 text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3.5">Student</th>
                      <th className="p-3.5">Batch</th>
                      <th className="p-3.5">Scheduled Slot (IST)</th>
                      <th className="p-3.5">Motto / Objective</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Counselor</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                        <td className="p-3.5">
                          <span className="font-bold text-foreground block">{b.student_name}</span>
                          <span className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                            <Phone className="w-3 h-3" />
                            <span>{b.student_phone}</span>
                            {b.student_code && (
                              <span className="font-mono text-[10px] px-1 rounded bg-muted/60">
                                {b.student_code}
                              </span>
                            )}
                          </span>
                        </td>

                        <td className="p-3.5 font-medium text-foreground">
                          {b.batch_name}
                        </td>

                        <td className="p-3.5">
                          <span className="font-bold text-foreground block">{b.booking_date}</span>
                          <span className="text-[11px] text-[#173F7A] font-semibold flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-[#E5CBA9]" />
                            <span>{b.slot_time}</span>
                          </span>
                        </td>

                        <td className="p-3.5 max-w-xs">
                          <p className="line-clamp-2 text-muted-foreground italic text-[11px]">
                            &ldquo;{b.motto}&rdquo;
                          </p>
                        </td>

                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              b.status === "completed"
                                ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                : b.status === "requested"
                                ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                : b.status === "rescheduled"
                                ? "bg-purple-500/10 text-purple-600 border border-purple-500/20"
                                : "bg-muted text-muted-foreground border border-border/40"
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <UserCheck className="w-3.5 h-3.5 text-[#173F7A] shrink-0" />
                            <span>{b.effective_mentor_name || b.assigned_mentor_name || "Anyone"}</span>
                          </span>
                        </td>

                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedBooking(b);
                                setAdminNotesInput(b.admin_notes || "");
                              }}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                              title="View Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {b.status === "requested" && (
                              <button
                                onClick={() => setCompletingBooking(b)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] transition-colors flex items-center gap-1 shadow-xs"
                              >
                                <Check className="w-3 h-3" />
                                <span>Mark Completed</span>
                              </button>
                            )}

                            {b.status === "completed" && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold text-emerald-600 bg-emerald-500/10">
                                Completed
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SLOT CAPACITY MANAGEMENT (Part 1.2) */}
      {activeTab === "capacity" && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl border border-border/60 bg-card space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-4">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <Sliders className="w-4 h-4 text-[#173F7A]" />
                <h3 className="text-sm font-bold text-foreground">Slot Capacity Management</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Default capacity for every date and slot is <strong>1 booking</strong>. Configure higher capacities for specific dates/slots without affecting other timings.
              </p>
            </div>

            {/* Step 1: Upcoming Dates Calendar (matching Student Portal) + Custom Date Input */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Step 1: Select Date (IST)
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground">Or pick any date:</span>
                  <input
                    type="date"
                    min={tomorrowMinDate}
                    value={capacityDate}
                    onChange={(e) => setCapacityDate(e.target.value)}
                    className="px-2.5 py-1.5 text-xs rounded-xl bg-muted/30 border border-border/80 font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                {upcomingCapacityDates.map((item) => {
                  const isSelected = capacityDate === item.dateString;
                  return (
                    <button
                      key={item.dateString}
                      type="button"
                      onClick={() => setCapacityDate(item.dateString)}
                      className={`shrink-0 flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all min-w-[68px] ${
                        isSelected
                          ? "bg-[#173F7A] text-white border-[#173F7A] shadow-sm"
                          : "bg-muted/30 text-foreground border-border/70 hover:bg-muted/60"
                      }`}
                    >
                      <span className={`text-[10px] font-bold uppercase ${isSelected ? "text-[#E5CBA9]" : "text-muted-foreground"}`}>
                        {item.dayName}
                      </span>
                      <span className="text-sm font-extrabold my-0.5">{item.dayNumber}</span>
                      <span className="text-[10px] font-medium opacity-80">{item.monthName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Display Slots for Selected Date + Interactive Capacity Controls */}
            {capacityDate && (
              <div className="space-y-4 pt-2 border-t border-border/40">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Step 2: Slots for {formatDisplayDate(capacityDate)}
                    </span>
                    {capacityDayName && (
                      <span className="text-[11px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted">
                        {capacityDayName}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Click any slot to adjust its capacity
                  </span>
                </div>

                {capacityLoading ? (
                  <div className="p-10 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                    <span>Loading slot capacities...</span>
                  </div>
                ) : capacityDateSlots.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">No schedule slots found for this date.</p>
                ) : (
                  <>
                    {/* Selected Slot Adjuster Card */}
                    {(() => {
                      const activeSlot = capacityDateSlots.find(
                        (s) => s.timeString === selectedCapacitySlotTime
                      );
                      if (!activeSlot) return null;
                      const booked = activeSlot.bookedCount ?? 0;
                      const currentCap = activeSlot.capacity ?? 1;
                      const previewRemaining = Math.max(0, capacityInputValue - booked);

                      return (
                        <div className="p-4 rounded-2xl bg-[#173F7A]/5 border border-[#173F7A]/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-[10px] uppercase font-bold text-[#173F7A] tracking-wider block">
                              Selected Time Slot
                            </span>
                            <div className="text-sm font-bold text-foreground flex items-center gap-2">
                              <Clock className="w-4 h-4 text-[#173F7A]" />
                              <span>{activeSlot.timeString}</span>
                              {activeSlot.isBlocked && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 font-bold">
                                  Blocked
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                              Saved Capacity: <strong>{currentCap}</strong> &bull; Booked: <strong>{booked}</strong> &bull; Remaining: <strong>{Math.max(0, currentCap - booked)}</strong>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl p-1">
                              <button
                                type="button"
                                disabled={savingCapacity || capacityInputValue <= 1}
                                onClick={() => setCapacityInputValue((v) => Math.max(1, v - 1))}
                                className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-40"
                                title="Decrease capacity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={capacityInputValue}
                                onChange={(e) =>
                                  setCapacityInputValue(Math.max(1, parseInt(e.target.value, 10) || 1))
                                }
                                className="w-12 text-center text-xs font-extrabold bg-transparent focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingCapacity || capacityInputValue >= 100}
                                onClick={() => setCapacityInputValue((v) => Math.min(100, v + 1))}
                                className="p-1.5 rounded-lg hover:bg-muted disabled:opacity-40"
                                title="Increase capacity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="text-[11px] text-muted-foreground">
                              Remaining after save: <strong className="text-foreground">{previewRemaining}</strong>
                            </div>

                            <button
                              type="button"
                              disabled={savingCapacity}
                              onClick={() => handleSaveSlotCapacity(activeSlot.timeString, capacityInputValue)}
                              className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{savingCapacity ? "Saving..." : "Save Capacity"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Structured Capacity Overview Table */}
                    <div className="rounded-2xl border border-border/60 overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-muted/50 border-b border-border/50 text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="p-3">Date</th>
                            <th className="p-3">Time</th>
                            <th className="p-3 text-right">Capacity</th>
                            <th className="p-3 text-right">Booked</th>
                            <th className="p-3 text-right">Remaining</th>
                            <th className="p-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/40">
                          {capacityDateSlots.map((slot) => {
                            const isSelected = selectedCapacitySlotTime === slot.timeString;
                            const cap = slot.capacity ?? 1;
                            const booked = slot.bookedCount ?? 0;
                            const remaining = slot.remainingCapacity ?? Math.max(0, cap - booked);
                            return (
                              <tr
                                key={slot.timeString}
                                onClick={() => {
                                  setSelectedCapacitySlotTime(slot.timeString);
                                  setCapacityInputValue(cap);
                                }}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? "bg-[#173F7A]/10" : "hover:bg-muted/20"
                                }`}
                              >
                                <td className="p-3 font-medium text-foreground">{capacityDate}</td>
                                <td className="p-3 font-bold text-foreground">
                                  {slot.timeString}
                                  {slot.isBlocked && (
                                    <span className="ml-2 text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-600 font-bold">
                                      Blocked
                                    </span>
                                  )}
                                </td>
                                <td className="p-3 text-right font-extrabold text-[#173F7A]">{cap}</td>
                                <td className="p-3 text-right font-semibold text-foreground">{booked}</td>
                                <td className="p-3 text-right">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      remaining > 0
                                        ? "bg-emerald-500/10 text-emerald-600"
                                        : "bg-rose-500/10 text-rose-600"
                                    }`}
                                  >
                                    {remaining}
                                  </span>
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedCapacitySlotTime(slot.timeString);
                                      setCapacityInputValue(cap);
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-border text-[11px] font-semibold hover:bg-muted"
                                  >
                                    Edit
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: BLOCK SLOTS / DATES */}
      {activeTab === "availability" && (
        <div className="space-y-6">
          {/* Step 1 & 2: Select Date & Available Slots Engine */}
          <div className="p-6 rounded-2xl border border-border/60 bg-card space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-4">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <Ban className="w-4 h-4 text-[#173F7A]" />
                <h3 className="text-sm font-bold text-foreground">Block Counselling Time Slot</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Select a date, choose an available time slot, and confirm blocking. Blocked slots immediately disappear from the student booking portal.
              </p>
            </div>

            {/* Step 1: Select a Date */}
            <div className="space-y-1.5 max-w-sm">
              <label className="block text-xs font-bold text-foreground">
                Step 1: Select Date *
              </label>
              <input
                type="date"
                required
                value={selectedBlockDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary font-medium"
              />
            </div>

            {/* Step 2 & 3: Display Genuine Available Slots for Date & Selection */}
            {selectedBlockDate && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Step 2: Available Slots for {formatDisplayDate(selectedBlockDate)}
                    </span>
                    {dateInfo?.dayName && (
                      <span className="text-[11px] font-semibold text-muted-foreground px-2 py-0.5 rounded-md bg-muted">
                        {dateInfo.dayName}
                      </span>
                    )}
                  </div>
                  {availableSlots.length > 0 && (
                    <span className="text-[11px] text-[#173F7A] font-bold">
                      {availableSlots.length} slot(s) available
                    </span>
                  )}
                </div>

                {isLoadingDateSlots ? (
                  <div className="p-10 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 animate-spin text-[#173F7A]" />
                    <span>Fetching live availability for {formatDisplayDate(selectedBlockDate)}...</span>
                  </div>
                ) : availableSlots.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-border/70 bg-card/40 space-y-1">
                    <AlertCircle className="w-6 h-6 mx-auto text-amber-500/60" />
                    <p className="text-xs font-bold text-foreground">No Available Slots on this Date</p>
                    <p className="text-[11px] text-muted-foreground">
                      All slots on this date are either already booked, administratively blocked, or outside operating hours.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-[11px] text-muted-foreground">
                      Step 3: Click one available time slot to select it:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {availableSlots.map((slot) => {
                        const isSelected = selectedSlotToBlock?.timeString === slot.timeString;
                        return (
                          <button
                            key={slot.timeString}
                            type="button"
                            onClick={() => setSelectedSlotToBlock(slot)}
                            className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                              isSelected
                                ? "border-[#173F7A] bg-[#173F7A] text-white shadow-sm ring-2 ring-[#173F7A]/30"
                                : "border-border/70 bg-card hover:bg-muted/40 hover:border-border text-foreground"
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span
                                className={`text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {slot.period}
                              </span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-white" />}
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-xs mt-0.5">
                              <Clock className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-white" : "text-muted-foreground"}`} />
                              <span>{slot.timeString}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Step 4: Block Action Button (No reason/description input) */}
                    {selectedSlotToBlock && (
                      <div className="p-4 rounded-2xl bg-muted/40 border border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fadeIn">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Selected Slot to Block
                          </span>
                          <span className="text-xs font-bold text-[#173F7A] block">
                            {formatDisplayDate(selectedBlockDate)} &bull; {selectedSlotToBlock.timeString}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={initiateBlockSlot}
                          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block Slot</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Blocked Slots List */}
          <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            <div className="p-4 bg-muted/30 border-b border-border/50 flex items-center justify-between">
              <h3 className="text-xs font-bold text-foreground">Currently Blocked Dates &amp; Slots</h3>
              <span className="text-[11px] text-muted-foreground">{blockedSlots.length} Record(s)</span>
            </div>

            {blockedSlots.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                No dates or slots currently blocked. All schedule timings are active.
              </div>
            ) : (
              <div className="divide-y divide-border/40">
                {blockedSlots.map((slot) => (
                  <div key={slot.id} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-foreground block">{formatDisplayDate(slot.date)} ({slot.date})</span>
                      <span className="text-[11px] text-muted-foreground mt-0.5 block">
                        {slot.slot_time ? `Slot: ${slot.slot_time}` : "Entire Day Blocked"}
                      </span>
                    </div>

                    <button
                      onClick={() => handleUnblockSlot(slot)}
                      className="px-3 py-1.5 rounded-xl border border-border hover:bg-muted text-xs font-semibold text-foreground transition-colors"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 5: CONFIRMATION MODAL FOR SLOT BLOCKING */}
      {showBlockConfirmModal && selectedSlotToBlock && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                <Ban className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Confirm Slot Blocking</h3>
                <p className="text-xs text-muted-foreground">Administrative schedule hold</p>
              </div>
            </div>

            <p className="text-xs text-foreground leading-relaxed">
              Are you sure you want to block this counselling slot?
            </p>

            <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Date:</span>
                <span className="font-bold text-foreground">{formatDisplayDate(selectedBlockDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Time:</span>
                <span className="font-bold text-[#173F7A]">{selectedSlotToBlock.timeString}</span>
              </div>
              <div className="pt-2 border-t border-border/40 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>This slot will no longer be available for students to book.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isBlocking}
                onClick={() => setShowBlockConfirmModal(false)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBlocking}
                onClick={confirmBlockSlot}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {isBlocking ? "Blocking..." : "Confirm & Block"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION POPUP FOR MARKING COMPLETED (Requirement 2.3) */}
      {completingBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center gap-3 text-emerald-600">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Complete Mentorship Session</h3>
                <p className="text-xs text-muted-foreground">Confirm completion of 1-on-1 session</p>
              </div>
            </div>

            <p className="text-xs text-foreground leading-relaxed">
              Are you sure you want to mark this counselling session as completed?
            </p>

            <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Student Name:</span>
                <span className="font-bold text-foreground">{completingBooking.student_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Batch:</span>
                <span className="font-semibold text-foreground">{completingBooking.batch_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Booked Date:</span>
                <span className="font-bold text-foreground">{completingBooking.booking_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground font-medium">Booked Time:</span>
                <span className="font-bold text-[#173F7A] dark:text-[#E5CBA9]">{completingBooking.slot_time}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => setCompletingBooking(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={async () => {
                  await handleUpdateBookingStatus(completingBooking.id, "completed");
                  setCompletingBooking(null);
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1.5"
              >
                {isUpdatingStatus ? "Updating..." : "Yes, Mark Completed"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOOKING DETAILS & STATUS UPDATE MODAL */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2 text-[#173F7A]">
                <CalendarCheck className="w-5 h-5 text-[#173F7A]" />
                <h2 className="text-base font-bold text-foreground">Mentorship Booking Details</h2>
              </div>
              <button
                onClick={() => setSelectedBooking(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-muted/30 border border-border/60">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Student</span>
                  <span className="font-bold text-foreground text-sm">{selectedBooking.student_name}</span>
                  {selectedBooking.student_code && (
                    <span className="font-mono text-[10px] text-muted-foreground block">{selectedBooking.student_code}</span>
                  )}
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Batch</span>
                  <span className="font-semibold text-foreground">{selectedBooking.batch_name}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Phone</span>
                  <span className="font-medium text-foreground">{selectedBooking.student_phone}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Email</span>
                  <span className="font-medium text-foreground truncate block">{selectedBooking.student_email}</span>
                </div>

                <div className="col-span-2 pt-2 border-t border-border/40">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Scheduled Slot</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-bold text-[#173F7A] text-sm">
                      {selectedBooking.booking_date} &bull; {selectedBooking.slot_time}
                    </span>
                    {selectedBooking.rescheduled_from_id && (
                      <span className="text-[9px] font-bold text-rose-700 bg-rose-500/10 border border-rose-500/30 px-2 py-0.5 rounded-full">
                        Rescheduled Session
                      </span>
                    )}
                  </div>
                </div>

                {/* Assigned Mentor Details (Part 7.1) */}
                <div className="col-span-2 pt-2 border-t border-border/40">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Assigned Mentor (Internal Only)
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-bold text-foreground">
                      {selectedBooking.effective_mentor_name || selectedBooking.assigned_mentor_name || "Anyone"}
                    </span>
                    {selectedBooking.is_mentor_substituted && (
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                        Temporary Substitute
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Student Motto / Objective Box */}
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-blue-950 space-y-1">
                <span className="text-[10px] uppercase font-bold text-blue-700 block">Student Motto / Objective:</span>
                <p className="italic text-xs text-blue-900 leading-relaxed">
                  &ldquo;{selectedBooking.motto}&rdquo;
                </p>
              </div>

              {/* Status Update Dropdown & Admin Notes */}
              <div className="space-y-2 pt-2 border-t border-border/50">
                <label className="block text-[11px] font-bold text-foreground uppercase tracking-wider">
                  Update Booking Status
                </label>
                <div className="flex items-center gap-2">
                  {(["requested", "completed"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => handleUpdateBookingStatus(selectedBooking.id, status, adminNotesInput)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                        selectedBooking.status === status
                          ? "bg-[#173F7A] text-white shadow-xs"
                          : "bg-muted/40 text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                <div className="pt-2">
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                    Coordinator Notes (Internal)
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotesInput}
                    onChange={(e) => setAdminNotesInput(e.target.value)}
                    placeholder="e.g. Conducted by Mentor IIT-B; discussed Mechanics error patterns."
                    className="w-full p-2.5 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border/50">
              <button
                type="button"
                onClick={() => {
                  setReschedulingBooking(selectedBooking);
                  setRescheduleDate("");
                  setRescheduleSelectedSlot(null);
                  setRescheduleSlots([]);
                  setRescheduleNotes("");
                  setSelectedBooking(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reschedule Counselling</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted/40"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={isUpdatingStatus}
                  onClick={() =>
                    handleUpdateBookingStatus(selectedBooking.id, selectedBooking.status, adminNotesInput)
                  }
                  className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs"
                >
                  {isUpdatingStatus ? "Saving..." : "Save Notes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADMIN RESCHEDULE MODAL (Part 5) */}
      {reschedulingBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-card rounded-3xl shadow-2xl border border-border p-6 space-y-4 text-foreground">
            <div className="flex items-center justify-between pb-3 border-b border-border/50">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <RotateCcw className="w-5 h-5 text-amber-600" />
                <h2 className="text-base font-bold text-foreground">Reschedule Mentorship Session</h2>
              </div>
              <button
                onClick={() => setReschedulingBooking(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Student:</span>
                  <span className="font-bold text-foreground">{reschedulingBooking.student_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Batch:</span>
                  <span className="font-semibold text-foreground">{reschedulingBooking.batch_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-medium">Current Appointment:</span>
                  <span className="font-bold text-[#173F7A] dark:text-[#E5CBA9]">
                    {reschedulingBooking.booking_date} &bull; {reschedulingBooking.slot_time}
                  </span>
                </div>
              </div>

              {/* Step 1: Select New Date */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-foreground uppercase tracking-wider">
                  Select New Appointment Date (Earliest: Tomorrow)
                </label>
                <input
                  type="date"
                  min={tomorrowMinDate}
                  value={rescheduleDate}
                  onChange={(e) => {
                    const newD = e.target.value;
                    setRescheduleDate(newD);
                    fetchRescheduleDateSlots(newD);
                  }}
                  className="w-full p-2.5 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>

              {/* Step 2: Slot Selection */}
              {rescheduleDate && (
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-foreground uppercase tracking-wider">
                    Select Available Time Slot
                  </label>
                  {rescheduleLoadingSlots ? (
                    <div className="py-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Checking slot availability...</span>
                    </div>
                  ) : rescheduleSlots.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">No slots found for this date.</p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
                      {rescheduleSlots.map((slot) => {
                        const isSelected = rescheduleSelectedSlot?.timeString === slot.timeString;
                        const isUnavailable = !slot.isAvailable;
                        return (
                          <button
                            key={slot.index}
                            type="button"
                            disabled={isUnavailable}
                            onClick={() => setRescheduleSelectedSlot(slot)}
                            className={`p-2 rounded-xl border text-[11px] font-semibold flex flex-col items-center justify-center transition-all ${
                              isSelected
                                ? "bg-[#173F7A] text-white border-[#173F7A] shadow-xs"
                                : isUnavailable
                                ? "bg-muted/40 text-muted-foreground/60 border-border/50 cursor-not-allowed opacity-50"
                                : "bg-card text-foreground border-border hover:border-primary"
                            }`}
                          >
                            <span className="font-bold">{slot.timeString}</span>
                            <span className={`text-[9px] mt-0.5 font-bold ${
                              isSelected
                                ? "text-[#E5CBA9]"
                                : slot.isBooked || slot.isBlocked
                                ? "text-rose-500"
                                : "text-emerald-600"
                            }`}>
                              {slot.isBooked || slot.isBlocked ? "Reserved" : "Available"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Admin Note Input */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-muted-foreground">
                  Reason / Coordinator Note for Reschedule
                </label>
                <textarea
                  rows={2}
                  value={rescheduleNotes}
                  onChange={(e) => setRescheduleNotes(e.target.value)}
                  placeholder="e.g. Rescheduled upon student request due to school exams."
                  className="w-full p-2.5 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <button
                type="button"
                disabled={isSubmittingReschedule}
                onClick={() => setReschedulingBooking(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-muted-foreground hover:bg-muted/40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rescheduleDate || !rescheduleSelectedSlot || isSubmittingReschedule}
                onClick={handleAdminReschedule}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs disabled:opacity-50 transition-colors"
              >
                {isSubmittingReschedule ? "Rescheduling..." : "Confirm Reschedule"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
