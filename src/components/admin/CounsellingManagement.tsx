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

export default function CounsellingManagement() {
  const [activeTab, setActiveTab] = useState<"bookings" | "availability" | "batches">("bookings");
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [bookings, setBookings] = useState<CounsellingBookingItem[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlotItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Search & Filters for Bookings
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Search & Filter for Batches
  const [batchExamFilter, setBatchExamFilter] = useState("all");

  // Editing Calendly Link
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [tempUrl, setTempUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Booking Details Modal
  const [selectedBooking, setSelectedBooking] = useState<CounsellingBookingItem | null>(null);
  const [adminNotesInput, setAdminNotesInput] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Block Slot Form
  const [blockForm, setBlockForm] = useState({
    date: "",
    slot_time: "",
    reason: "",
  });
  const [isBlocking, setIsBlocking] = useState(false);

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
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to load counselling records from server");
    } finally {
      setIsLoading(false);
    }
  }, []);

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

  // Block Slot / Date
  const handleBlockSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockForm.date) {
      setError("Please select a date to block.");
      return;
    }
    setIsBlocking(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/counselling", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "block",
          date: blockForm.date,
          slot_time: blockForm.slot_time.trim() || undefined,
          reason: blockForm.reason.trim() || "Administrative hold",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage("Slot/Date blocked successfully");
        setBlockForm({ date: "", slot_time: "", reason: "" });
        fetchData();
      } else {
        setError(data.error || "Failed to block slot");
      }
    } catch {
      setError("Network error while blocking slot");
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
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage("Unblocked successfully");
        fetchData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Network error unblocking slot");
    }
  };

  // Save Calendly Link for Batch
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
      setError("Failed to save Calendly link to server");
    } finally {
      setIsSaving(false);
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
    const matchDate = !dateFilter || b.booking_date === dateFilter;

    return matchSearch && matchStatus && matchDate;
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
      <div className="flex items-center gap-2 border-b border-border/50 pb-2">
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

        <button
          onClick={() => setActiveTab("batches")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "batches"
              ? "bg-[#173F7A] text-white shadow-xs"
              : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
          }`}
        >
          <LinkIcon className="w-4 h-4" />
          <span>Batch Calendly Links (Free Cohorts)</span>
        </button>
      </div>

      {/* TAB 1: MENTORSHIP BOOKINGS */}
      {activeTab === "bookings" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-card border border-border/60">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, phone, batch..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 text-foreground font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="cancelled">Cancelled</option>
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
                              b.status === "confirmed"
                                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                : b.status === "requested"
                                ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                : b.status === "completed"
                                ? "bg-blue-500/10 text-blue-600 border border-blue-500/20"
                                : b.status === "rescheduled"
                                ? "bg-purple-500/10 text-purple-600 border border-purple-500/20"
                                : "bg-destructive/10 text-destructive border border-destructive/20"
                            }`}
                          >
                            {b.status}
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
                              title="View Details & Update"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {b.status === "requested" && (
                              <button
                                onClick={() => handleUpdateBookingStatus(b.id, "confirmed")}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 font-bold text-[10px] transition-colors"
                              >
                                Confirm
                              </button>
                            )}

                            {b.status === "confirmed" && (
                              <button
                                onClick={() => handleUpdateBookingStatus(b.id, "completed")}
                                className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 font-bold text-[10px] transition-colors"
                              >
                                Completed
                              </button>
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

      {/* TAB 2: BLOCK SLOTS / DATES */}
      {activeTab === "availability" && (
        <div className="space-y-6">
          {/* Block Form */}
          <div className="p-6 rounded-2xl border border-border/60 bg-card space-y-4">
            <div className="flex items-center gap-2 text-[#173F7A]">
              <Ban className="w-4 h-4" />
              <h3 className="text-sm font-bold text-foreground">Block Date or Specific Time Slot</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              Blocked slots are immediately disabled in the student portal, preventing new reservations.
            </p>

            <form onSubmit={handleBlockSlot} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Date to Block *
                </label>
                <input
                  type="date"
                  required
                  value={blockForm.date}
                  onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Specific Slot (Leave blank for whole day)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 5:00 PM – 5:30 PM"
                  value={blockForm.slot_time}
                  onChange={(e) => setBlockForm({ ...blockForm, slot_time: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Reason for Hold
                </label>
                <input
                  type="text"
                  placeholder="e.g. Faculty examination review"
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-muted/30 border border-border/80 focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="sm:col-span-3 flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isBlocking}
                  className="px-5 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors disabled:opacity-50"
                >
                  {isBlocking ? "Blocking..." : "Block Slot/Date"}
                </button>
              </div>
            </form>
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
                      <span className="font-bold text-foreground block">{slot.date}</span>
                      <span className="text-[11px] text-muted-foreground mt-0.5 block">
                        {slot.slot_time ? `Slot: ${slot.slot_time}` : "Entire Day Blocked"} &bull; Reason: {slot.reason || "Administrative hold"}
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

      {/* TAB 3: BATCH CALENDLY LINKS (FREE COHORTS) */}
      {activeTab === "batches" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-400 text-xs flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Calendly Integration for Free Mentorship Cohorts</p>
              <p className="text-muted-foreground leading-relaxed">
                Free students receive the Calendly link configured below. Paid batch students automatically use the internal EdgeIIT appointment engine.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {batches.map((batch) => (
              <div
                key={batch.id}
                className="p-5 rounded-2xl border border-border/60 bg-card hover:border-border transition-all shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 border border-blue-500/20">
                      {batch.courses?.exam_category || "Standard"}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1 font-semibold">
                      <Users className="w-3.5 h-3.5 text-muted-foreground/70" />
                      {batch.enrolled_count} Active
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-foreground">{batch.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{batch.academic_year}</p>

                  <div className="mt-4 pt-3 border-t border-border/40 text-xs space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Assigned Calendly URL
                    </span>
                    {batch.calendly_link ? (
                      <a
                        href={batch.calendly_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#173F7A] dark:text-[#E5CBA9] font-medium flex items-center gap-1 truncate hover:underline"
                      >
                        <span className="truncate">{batch.calendly_link}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground/60 italic">No link configured</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/40">
                  {editingBatchId === batch.id ? (
                    <div className="space-y-2">
                      <input
                        type="url"
                        value={tempUrl}
                        onChange={(e) => setTempUrl(e.target.value)}
                        placeholder="https://calendly.com/edgeiit/..."
                        className="w-full px-2.5 py-1.5 text-xs rounded-xl bg-muted/40 border border-border focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingBatchId(null)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold text-muted-foreground hover:bg-muted"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleSaveLink(batch.id)}
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] disabled:opacity-50"
                        >
                          {isSaving ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setEditingBatchId(batch.id);
                        setTempUrl(batch.calendly_link || "");
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-border/80 hover:bg-muted/40 text-xs font-semibold text-foreground transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{batch.calendly_link ? "Edit Calendly URL" : "Set Calendly URL"}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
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
                  <span className="font-bold text-[#173F7A] text-sm">
                    {selectedBooking.booking_date} &bull; {selectedBooking.slot_time}
                  </span>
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
                  {(["requested", "confirmed", "completed", "cancelled"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={isUpdatingStatus}
                      onClick={() => handleUpdateBookingStatus(selectedBooking.id, status, adminNotesInput)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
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

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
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
      )}
    </div>
  );
}
