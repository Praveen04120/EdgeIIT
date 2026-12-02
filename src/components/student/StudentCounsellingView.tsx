"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CalendarCheck,
  ExternalLink,
  Sparkles,
  Award,
  CheckCircle2,
  Clock,
  UserCheck,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  BarChart3,
  Calendar as CalendarIcon,
  RotateCcw,
  MessageSquare,
  ShieldCheck,
  Check,
  ChevronRight,
  Send,
  PhoneCall,
  History,
  X,
} from "lucide-react";

interface SlotItem {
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

interface CounsellingData {
  isPaidBatch: boolean;
  hasBatch: boolean;
  batchId?: string;
  batchName?: string;
  academicYear?: string;
  calendlyLink?: string | null;
  message?: string;
  studentId?: string;
  studentCode?: string;
  studentName?: string;
  studentPhone?: string;
  studentEmail?: string;
  activeBooking?: CounsellingBookingItem | null;
  latestCompletedBooking?: CounsellingBookingItem | null;
  pastBookings?: CounsellingBookingItem[];
}

export default function StudentCounsellingView() {
  const [data, setData] = useState<CounsellingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking Flow States
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsData, setSlotsData] = useState<{
    date: string;
    dayName: string;
    isSunday: boolean;
    slots: SlotItem[];
  } | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotItem | null>(null);
  const [mottoText, setMottoText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Generate next 14 calendar dates in IST
  const [upcomingDates, setUpcomingDates] = useState<
    Array<{ dateString: string; dayName: string; dayNumber: number; monthName: string; isSunday: boolean }>
  >([]);

  useEffect(() => {
    // Part 4: Date Policy - Today's counselling slots must NEVER be bookable.
    // Earliest selectable date is strictly tomorrow in Asia/Kolkata timezone.
    const list: Array<{
      dateString: string;
      dayName: string;
      dayNumber: number;
      monthName: string;
      isSunday: boolean;
    }> = [];

    const todayKolkataStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const [todayY, todayM, todayD] = todayKolkataStr.split("-").map(Number);

    for (let i = 1; i <= 14; i++) {
      const d = new Date(Date.UTC(todayY, todayM - 1, todayD + i, 12, 0, 0));
      const dateString = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);

      const dayName = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
      }).format(d);

      const monthName = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        month: "short",
      }).format(d);

      const dayNumber = parseInt(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
        }).format(d),
        10
      );

      list.push({
        dateString,
        dayName,
        dayNumber,
        monthName,
        isSunday: dayName === "Sun",
      });
    }

    setUpcomingDates(list);
    if (list.length > 0) {
      setSelectedDate(list[0].dateString);
    }
  }, []);

  const fetchCounselling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/counselling");
      const json = await res.json();
      if (json.success) {
        setData(json.counselling);
      } else {
        setError(json.error || "Failed to load counselling information");
      }
    } catch {
      setError("Network error loading counselling schedules");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCounselling();
  }, [fetchCounselling]);

  // Fetch slots whenever selectedDate changes
  const fetchSlotsForDate = useCallback(async (dateStr: string) => {
    if (!dateStr) return;
    setSlotsLoading(true);
    setSelectedSlot(null);
    try {
      const res = await fetch(`/api/student/counselling/slots?date=${dateStr}`);
      const json = await res.json();
      if (json.success) {
        setSlotsData({
          date: json.date,
          dayName: json.dayName,
          isSunday: json.isSunday,
          slots: json.slots || [],
        });
      }
    } catch {
      // ignore slot fetch error
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDate && data?.isPaidBatch && (!data.activeBooking || isRescheduling)) {
      fetchSlotsForDate(selectedDate);
    }
  }, [selectedDate, data?.isPaidBatch, data?.activeBooking, isRescheduling, fetchSlotsForDate]);

  // Handle Session Booking Submission
  const handleBookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedSlot) {
      setBookingError("Please select an available date and time slot.");
      return;
    }

    if (!mottoText.trim() || mottoText.trim().length < 5) {
      setBookingError("Please share your motto/objective for this session (at least 5 characters).");
      return;
    }

    setIsSubmitting(true);
    setBookingError(null);

    try {
      const endpoint =
        isRescheduling && data?.activeBooking?.id
          ? "/api/student/counselling/reschedule"
          : "/api/student/counselling/book";

      const payload =
        isRescheduling && data?.activeBooking?.id
          ? {
              existingBookingId: data.activeBooking.id,
              newDate: selectedDate,
              newSlotTime: selectedSlot.timeString,
              newSlotIndex: selectedSlot.index,
              motto: mottoText.trim(),
            }
          : {
              booking_date: selectedDate,
              slot_time: selectedSlot.timeString,
              slot_index: selectedSlot.index,
              motto: mottoText.trim(),
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (resData.success) {
        setBookingSuccess(resData.message || "Session booked successfully!");
        setIsRescheduling(false);
        setSelectedSlot(null);
        setMottoText("");
        fetchCounselling();
      } else {
        setBookingError(resData.error || "Failed to book session.");
      }
    } catch {
      setBookingError("Network error while connecting to server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-[#173F7A] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-500">Retrieving authenticated counselling schedule...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
        <p className="text-sm font-bold text-rose-900">{error || "Counselling unavailable"}</p>
        <button
          onClick={fetchCounselling}
          className="px-4 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#E5CBA9]" />
            <span>Dedicated IITian Mentorship</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            1-on-1 IITian Mentorship &amp; Counselling
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Personalized strategy discussions, error log analysis, and chapter prioritization directly with IITian mentors.
          </p>
        </div>

        <button
          onClick={fetchCounselling}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* 2. FREE STUDENT VIEW (CALENDLY REMAINS 100% UNTOUCHED) */}
      {!data.isPaidBatch ? (
        <div className="bg-gradient-to-br from-[#173F7A] via-[#1E4D8F] to-[#315C96] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#E5CBA9] text-xs font-bold border border-white/10">
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>Free Orientation Mentorship</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold font-display leading-tight text-white !text-white">
              Schedule Your Free Orientation Session
            </h2>

            <p className="text-white/80 text-xs sm:text-sm leading-relaxed">
              Experience authentic guidance from someone who cracked JEE. Discuss your preparation goals and explore the EdgeIIT preparation ecosystem.
            </p>

            {data.calendlyLink ? (
              <div className="pt-3">
                <a
                  href={data.calendlyLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#E5CBA9] hover:bg-[#d8bc98] text-[#173F7A] font-extrabold text-sm shadow-lg hover:shadow-xl transition-all"
                >
                  <span>Book Free Session via Calendly</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                <p className="text-[11px] text-white/60 mt-2">
                  *Free session availability is subject to active Calendly slots.
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs text-white/90">
                <p className="font-bold flex items-center gap-2 text-[#E5CBA9]">
                  <Clock className="w-4 h-4" />
                  Mentorship Slots Synchronizing
                </p>
                <p className="mt-1 text-white/80">
                  Orientation slots are currently being updated by the academic team. Please check back shortly.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 3. PAID-BATCH STUDENT VIEW: EDGEIIT INTERNAL BOOKING ENGINE */
        <div className="space-y-6">
          {/* Active Booking Card (if student has an active session and is not currently rescheduling) */}
          {data.activeBooking && !isRescheduling ? (
            <div className="bg-gradient-to-br from-[#173F7A] via-[#1E4D8F] to-[#315C96] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-3 max-w-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Appointment {data.activeBooking.status === "completed" ? "Completed" : "Requested"}
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-bold font-display text-white !text-white">
                    {data.activeBooking.status === "completed"
                      ? "1-on-1 Mentorship Session Completed"
                      : "Upcoming 1-on-1 Mentorship Session"}
                  </h2>

                  {/* Rescheduled Notice (Part 5.3) */}
                  {(data.activeBooking.rescheduled_from_id ||
                    data.activeBooking.status === "rescheduled" ||
                    data.activeBooking.admin_notes?.toLowerCase().includes("rescheduled")) && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/25 border border-rose-400/50 text-rose-100 text-xs font-bold flex items-center gap-2.5 shadow-sm">
                      <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
                      <span>Your counselling session has been rescheduled.</span>
                    </div>
                  )}

                  {/* Scheduled Slot Details Box */}
                  <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 space-y-2 text-xs">
                    <div className="flex items-center gap-2 text-[#E5CBA9] font-bold text-sm">
                      <Clock className="w-4 h-4" />
                      <span>
                        {new Date(data.activeBooking.booking_date).toLocaleDateString("en-IN", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      <span>&bull;</span>
                      <span>{data.activeBooking.slot_time}</span>
                    </div>

                    <p className="text-white/80">
                      <strong>Assigned Cohort:</strong> {data.activeBooking.batch_name}
                    </p>

                    <div className="pt-2 border-t border-white/10 text-white/90">
                      <span className="text-[10px] uppercase font-bold text-white/60 block">Session Motto:</span>
                      <p className="italic text-white mt-0.5">&ldquo;{data.activeBooking.motto}&rdquo;</p>
                    </div>
                  </div>

                  {/* WhatsApp Coordination Notice (Requirement 3.4) */}
                  <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-400/30 text-emerald-100 text-xs flex items-start gap-3">
                    <PhoneCall className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold text-emerald-300">WhatsApp Meeting Room Coordination</p>
                      <p className="text-emerald-100/90 leading-relaxed text-[11px]">
                        An academic coordinator from EdgeIIT will connect with you on your registered WhatsApp number (
                        <strong>+91 {data.studentPhone || "registered phone"}</strong>) prior to your scheduled session to share the 1-on-1 meeting room link.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Reschedule Button */}
                <div className="shrink-0 self-start sm:self-center">
                  <button
                    onClick={() => {
                      setIsRescheduling(true);
                      setMottoText(data.activeBooking?.motto || "");
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs border border-white/20 transition-all shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#E5CBA9]" />
                    <span>Reschedule Session</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Booking / Rescheduling Interface */
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider mb-1">
                    <CalendarCheck className="w-3 h-3" />
                    <span>{isRescheduling ? "Reschedule Mentorship" : "Book New Session"}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A]">
                    {isRescheduling ? "Select New Mentorship Slot" : "Select Your Mentorship Slot"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Batch: <strong>{data.batchName}</strong> &bull; 30-Minute 1-on-1 Personalized Session
                  </p>
                </div>

                {isRescheduling && (
                  <button
                    onClick={() => setIsRescheduling(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel Reschedule</span>
                  </button>
                )}
              </div>

              {bookingSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{bookingSuccess}</span>
                </div>
              )}

              {bookingError && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{bookingError}</span>
                </div>
              )}

              {/* Step 1: Horizontal Date Selector */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Step 1: Choose Appointment Date (IST)
                </label>
                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {upcomingDates.map((item) => {
                    const isSelected = selectedDate === item.dateString;
                    return (
                      <button
                        key={item.dateString}
                        type="button"
                        onClick={() => setSelectedDate(item.dateString)}
                        className={`shrink-0 flex flex-col items-center justify-center p-3 rounded-2xl border transition-all min-w-[70px] ${
                          isSelected
                            ? "bg-[#173F7A] text-white border-[#173F7A] shadow-md"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <span className={`text-[10px] font-bold uppercase ${isSelected ? "text-[#E5CBA9]" : "text-slate-500"}`}>
                          {item.dayName}
                        </span>
                        <span className="text-base font-extrabold my-0.5">{item.dayNumber}</span>
                        <span className="text-[10px] font-medium opacity-80">{item.monthName}</span>
                        {item.isSunday && (
                          <span className={`text-[9px] font-bold mt-1 px-1.5 py-0.2 rounded-full ${isSelected ? "bg-white/20 text-white" : "bg-purple-100 text-purple-700"}`}>
                            17 Slots
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Time Slots Grid */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Step 2: Choose Available Slot &bull; {slotsData?.dayName || "Selected Date"}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {slotsData?.isSunday
                      ? "Sunday: 10 Morning/Afternoon + 7 Evening Slots"
                      : "Mon–Sat: 7 Evening Slots (5:00 PM – 9:30 PM)"}
                  </span>
                </div>

                {slotsLoading ? (
                  <div className="py-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                    <span>Checking live slot availability...</span>
                  </div>
                ) : !slotsData || slotsData.slots.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                    No slots available for this date.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Part 3.3: All slots booked message when no bookable slots remain */}
                    {slotsData.slots.every((s) => !s.isAvailable) && (
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>All counselling slots are booked for this day. Please choose another date.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                      {slotsData.slots.map((slot) => {
                        const isSelected = selectedSlot?.timeString === slot.timeString;
                        const isUnavailable = !slot.isAvailable;

                        return (
                          <button
                            key={slot.index}
                            type="button"
                            disabled={isUnavailable}
                            onClick={() => setSelectedSlot(slot)}
                            className={`p-3 rounded-2xl border text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                              isSelected
                                ? "bg-gradient-to-r from-[#173F7A] to-[#1E4D8F] text-white border-[#173F7A] shadow-md ring-2 ring-[#173F7A]/20"
                                : isUnavailable
                                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                                : "bg-white text-slate-800 border-slate-200 hover:border-[#173F7A] hover:bg-blue-50/50"
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              <Clock className={`w-3.5 h-3.5 ${isSelected ? "text-[#E5CBA9]" : "text-slate-400"}`} />
                              <span className="font-bold">{slot.timeString}</span>
                            </div>
                            <span className={`text-[10px] mt-1 font-bold ${
                              isSelected
                                ? "text-[#E5CBA9]"
                                : slot.isBooked || slot.isBlocked
                                ? "text-rose-500"
                                : "text-emerald-600"
                            }`}>
                              {slot.isBooked || slot.isBlocked
                                ? "Reserved"
                                : isSelected
                                ? "Selected"
                                : slot.capacity && slot.capacity > 1 && typeof slot.remainingCapacity === "number"
                                ? `Available (${slot.remainingCapacity} left)`
                                : "Available"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Step 3: Mandatory Motto Question (Requirement 3.3) */}
              <form onSubmit={handleBookSession} className="space-y-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Step 3: What is your motto to book this mentorship session? *
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Briefly describe what you want to achieve with your IITian mentor (e.g. test error analysis, time management in physics, backlog recovery).
                  </p>
                  <textarea
                    rows={3}
                    required
                    value={mottoText}
                    onChange={(e) => setMottoText(e.target.value)}
                    placeholder="e.g. I need guidance on my negative marks in JEE Mock Test #1 and want a chapter-wise priority plan for Mechanics and Organic Chemistry."
                    className="w-full p-3 text-xs rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#173F7A] focus:bg-white leading-relaxed font-medium"
                  />
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                    <span>Minimum 5 characters required</span>
                    <span>{mottoText.length} characters</span>
                  </div>
                </div>

                {/* Submit Booking */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={!selectedSlot || mottoText.trim().length < 5 || isSubmitting}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[#E5CBA9]" />
                    <span>
                      {isSubmitting
                        ? "Confirming Session..."
                        : isRescheduling
                        ? "Confirm Rescheduled Slot"
                        : "Confirm Mentorship Booking"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Past Bookings Section */}
          {data.pastBookings && data.pastBookings.length > 0 && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-slate-800">
                <History className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-bold">Past Mentorship Appointments</h3>
              </div>

              <div className="space-y-2.5">
                {data.pastBookings.map((pb) => (
                  <div
                    key={pb.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-bold text-slate-800">
                        <span>{pb.booking_date}</span>
                        <span>&bull;</span>
                        <span>{pb.slot_time}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 italic mt-0.5">&ldquo;{pb.motto}&rdquo;</p>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase self-start sm:self-auto ${
                        pb.status === "completed"
                          ? "bg-emerald-100 text-emerald-800"
                          : pb.status === "rescheduled"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {pb.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Mentorship Pillars Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-[#173F7A]/10 text-[#173F7A] flex items-center justify-center font-bold">
            <BarChart3 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Test Error Diagnostics</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Deep dive into questions where negative marks occurred, identifying whether errors were conceptual or calculation traps.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">CBT Time Optimization</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Learn authentic multi-round paper attempt strategies to maximize score velocity during high-pressure JEE and NEET testing.
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-slate-900">Rank Progression Roadmap</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Receive personalized weekly milestones for completing weak-area chapters and formula mastery before the final exam.
          </p>
        </div>
      </div>
    </div>
  );
}
