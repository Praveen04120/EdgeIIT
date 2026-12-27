"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Users,
  CalendarCheck,
  LogOut,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  X,
  Phone,
  Mail,
  GraduationCap,
  Clock,
  FileText,
  ExternalLink,
  Search,
} from "lucide-react";

interface MentorProfile {
  id: string;
  mentor_code?: string;
  name: string;
  college?: string;
  email?: string;
  phone?: string;
  is_active: boolean;
}

interface AssignedStudent {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  phone: string;
  targetExam: string;
  targetYear: number;
  isActive: boolean;
  batch: string;
  course: string;
  reasonForBuying: string;
  reasonUpdatedAt: string | null;
}

interface MentorBooking {
  id: string;
  student_id: string;
  student_code: string;
  student_name: string;
  student_phone: string;
  student_email: string;
  batch_name: string;
  booking_date: string;
  slot_time: string;
  motto: string;
  status: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

interface StudentPreviewData {
  student: AssignedStudent;
  attempts: Array<{
    id: string;
    testId: string;
    title: string;
    examType: string;
    status: string;
    totalScore: number | null;
    maxMarks: number | null;
    percentage: number | null;
    startedAt: string;
    submittedAt: string | null;
  }>;
  bookings: Array<{
    id: string;
    bookingDate: string;
    slotTime: string;
    motto: string;
    status: string;
    adminNotes: string;
  }>;
}

interface MentorPortalClientProps {
  initialMentor: MentorProfile | null;
  initialGateEnabled: boolean;
}

export default function MentorPortalClient({
  initialMentor,
  initialGateEnabled,
}: MentorPortalClientProps) {
  const [mentor, setMentor] = useState<MentorProfile | null>(initialMentor);
  const [gateEnabled, setGateEnabled] = useState<boolean>(initialGateEnabled);

  // Login state
  const [loginMentorId, setLoginMentorId] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginGatePasscode, setLoginGatePasscode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Portal state
  const [activeSection, setActiveSection] = useState<"students" | "bookings">("students");
  const [students, setStudents] = useState<AssignedStudent[]>([]);
  const [bookings, setBookings] = useState<MentorBooking[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState("");
  const [bookingFilter, setBookingFilter] = useState("all");

  // Modals
  const [reasonStudent, setReasonStudent] = useState<AssignedStudent | null>(null);
  const [previewState, setPreviewState] = useState<{
    open: boolean;
    loading: boolean;
    error: string | null;
    data: StudentPreviewData | null;
  }>({ open: false, loading: false, error: null, data: null });

  const [bookingModal, setBookingModal] = useState<{
    open: boolean;
    booking: MentorBooking | null;
    notes: string;
    saving: boolean;
    error: string | null;
  }>({ open: false, booking: null, notes: "", saving: false, error: null });

  const fetchMentorData = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [sRes, bRes] = await Promise.all([
        fetch("/api/mentor/students", { cache: "no-store" }),
        fetch("/api/mentor/bookings", { cache: "no-store" }),
      ]);

      if (sRes.status === 401 || bRes.status === 401) {
        setMentor(null);
        return;
      }

      const [sData, bData] = await Promise.all([sRes.json(), bRes.json()]);
      if (!sRes.ok || !sData.success) {
        setDataError(sData.error || "Unable to load assigned students.");
      } else {
        setStudents(sData.students || []);
      }

      if (!bRes.ok || !bData.success) {
        setDataError((prev) => prev || bData.error || "Unable to load mentorship bookings.");
      } else {
        setBookings(bData.bookings || []);
      }
    } catch {
      setDataError("Network error while connecting to EdgeIIT.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (mentor) {
      fetchMentorData();
    }
  }, [mentor, fetchMentorData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/mentor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorId: loginMentorId.trim().toUpperCase(),
          password: loginPassword,
          ...(gateEnabled ? { gatePasscode: loginGatePasscode } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.error || "Invalid Mentor ID or password.");
      } else {
        setMentor(data.mentor);
        setLoginPassword("");
        setLoginGatePasscode("");
      }
    } catch {
      setLoginError("Unable to reach authentication server.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/mentor/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setMentor(null);
    setStudents([]);
    setBookings([]);
    setActionSuccess(null);
    // Refresh gate status cleanly
    fetch("/api/mentor/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (typeof d.gateEnabled === "boolean") setGateEnabled(d.gateEnabled);
      })
      .catch(() => {});
  };

  const openStudentPreview = async (student: AssignedStudent) => {
    setPreviewState({ open: true, loading: true, error: null, data: null });
    try {
      const res = await fetch(`/api/mentor/students/${encodeURIComponent(student.id)}/preview`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setPreviewState({
          open: true,
          loading: false,
          error: data.error || "Unable to load read-only student view.",
          data: null,
        });
        return;
      }
      setPreviewState({
        open: true,
        loading: false,
        error: null,
        data: {
          student: data.student,
          attempts: data.attempts || [],
          bookings: data.bookings || [],
        },
      });
    } catch {
      setPreviewState({
        open: true,
        loading: false,
        error: "Network error loading student preview.",
        data: null,
      });
    }
  };

  const handleUpdateBooking = async (markCompleted: boolean) => {
    if (!bookingModal.booking) return;
    setBookingModal((prev) => ({ ...prev, saving: true, error: null }));
    setActionSuccess(null);
    try {
      const res = await fetch("/api/mentor/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingModal.booking.id,
          ...(markCompleted ? { status: "completed" } : {}),
          sessionNotes: bookingModal.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setBookingModal((prev) => ({
          ...prev,
          saving: false,
          error: data.error || "Unable to update booking.",
        }));
        return;
      }
      setActionSuccess(data.message || "Booking updated successfully.");
      setBookingModal({ open: false, booking: null, notes: "", saving: false, error: null });
      await fetchMentorData();
    } catch {
      setBookingModal((prev) => ({
        ...prev,
        saving: false,
        error: "Network error updating booking.",
      }));
    }
  };

  // =========================================================================
  // LOGIN VIEW
  // =========================================================================
  if (!mentor) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-slate-100 via-[#F8F4EE] to-slate-100 text-slate-800">
        <header className="w-full max-w-7xl mx-auto p-4 sm:p-6 flex items-center justify-between">
          <Link href="/" className="flex items-center py-1">
            <Image
              src="/images/logo-horizontal-transparent.png"
              alt="EdgeIIT"
              width={145}
              height={40}
              className="h-8 w-auto object-contain"
              priority
            />
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A] px-3 py-1 rounded-full bg-[#173F7A]/10 border border-[#173F7A]/20">
            Mentor Access
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-7 pb-6 bg-gradient-to-br from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white text-center">
              <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 mx-auto flex items-center justify-center mb-3">
                <GraduationCap className="w-6 h-6 text-[#E5CBA9]" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-white">EdgeIIT Mentor Portal</h1>
              <p className="text-xs text-white/85 mt-1.5 leading-relaxed">
                Sign in with your unique Mentor ID and password to view assigned students and manage mentorship bookings.
              </p>
            </div>

            <form onSubmit={handleLogin} className="p-7 space-y-4">
              {loginError && (
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="mentor-id-input" className="text-xs font-bold text-slate-700 block">
                  Mentor ID
                </label>
                <input
                  id="mentor-id-input"
                  type="text"
                  required
                  value={loginMentorId}
                  onChange={(e) => setLoginMentorId(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                  placeholder="e.g. MNT-2026-0001"
                  autoComplete="username"
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="mentor-password-input" className="text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#173F7A] hover:underline flex items-center gap-1"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPassword ? "Hide" : "Show"}</span>
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="mentor-password-input"
                    type={showPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your mentor password"
                    autoComplete="current-password"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
                  />
                </div>
              </div>

              {gateEnabled && (
                <div className="space-y-1.5">
                  <label htmlFor="mentor-gate-input" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#173F7A]" />
                    <span>Portal Access Passcode</span>
                  </label>
                  <input
                    id="mentor-gate-input"
                    type="password"
                    required
                    value={loginGatePasscode}
                    onChange={(e) => setLoginGatePasscode(e.target.value)}
                    placeholder="Enter portal access passcode"
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white hover:opacity-95 shadow-md disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loggingIn && <RefreshCw className="w-4 h-4 animate-spin" />}
                <span>{loggingIn ? "Signing In..." : "Sign In to Mentor Portal"}</span>
              </button>

              <p className="text-[11px] text-center text-slate-500 pt-1">
                Need a password reset? Contact EdgeIIT administration.
              </p>
            </form>
          </div>
        </main>

        <footer className="p-6 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} EdgeIIT. Restricted Mentor Portal.
        </footer>
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATED MENTOR PORTAL (Strictly 2 Sections: My Students | Mentorship Bookings)
  // =========================================================================
  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.studentId.toLowerCase().includes(q) ||
      s.batch.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.phone.toLowerCase().includes(q)
    );
  });

  const filteredBookings = bookings.filter((b) =>
    bookingFilter === "all" ? true : b.status === bookingFilter
  );

  return (
    <div className="min-h-screen bg-[#F8F4EE] text-slate-800 flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Image
              src="/images/logo-horizontal-transparent.png"
              alt="EdgeIIT"
              width={135}
              height={36}
              className="h-7 sm:h-8 w-auto object-contain"
              priority
            />
            <div className="border-l border-slate-200 pl-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
                  Mentor Portal
                </span>
                {mentor.mentor_code && (
                  <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                    {mentor.mentor_code}
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-slate-700 mt-0.5">
                {mentor.name}
                {mentor.college ? <span className="text-slate-400"> • {mentor.college}</span> : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={fetchMentorData}
              disabled={loadingData}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? "animate-spin text-[#173F7A]" : ""}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Strictly Two Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 border-t border-slate-100 py-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSection("students")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeSection === "students"
                ? "bg-[#173F7A] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>My Students ({students.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection("bookings")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeSection === "bookings"
                ? "bg-[#173F7A] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Mentorship Bookings ({bookings.length})</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {dataError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{dataError}</span>
            </div>
            <button type="button" onClick={fetchMentorData} className="underline">
              Retry
            </button>
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button type="button" onClick={() => setActionSuccess(null)} className="p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {activeSection === "students" ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#173F7A]">My Assigned Students</h2>
                <p className="text-xs text-slate-500">
                  Read-only access to students currently assigned to you by EdgeIIT administration.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search name, ID, batch, phone..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20"
                />
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              {loadingData ? (
                <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                  <span>Loading assigned students...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="p-12 text-center space-y-2 text-xs text-slate-500">
                  <Users className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-bold text-slate-700">No students assigned yet</p>
                  <p>Students assigned to you in Admin Portal will appear here automatically.</p>
                </div>
              ) : (
                <>
                  {/* Desktop & Tablet Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student Name</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student ID</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student Contact Number</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Email Address</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Batch</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Reason for Buying</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student Portal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredStudents.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/60">
                            <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                              {s.fullName}
                            </td>
                            <td className="py-3.5 px-4 font-mono font-bold text-[#173F7A] whitespace-nowrap">
                              {s.studentId}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-800 whitespace-nowrap">
                              {s.phone || "—"}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                              {s.email}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                              {s.batch}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setReasonStudent(s)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                              >
                                <FileText className="w-3 h-3" />
                                <span>View Reason</span>
                              </button>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {s.isActive ? (
                                <a
                                  href={`/api/mentor/students/${encodeURIComponent(s.id)}/open-portal`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#173F7A]/10 hover:bg-[#173F7A] text-[#173F7A] hover:text-white font-bold text-[11px] transition-colors"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>Open Student Portal</span>
                                </a>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-400 font-semibold text-[11px]">
                                  Suspended
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card Layout */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {filteredStudents.map((s) => (
                      <div key={s.id} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{s.fullName}</div>
                            <div className="font-mono text-[11px] font-bold text-[#173F7A]">{s.studentId}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px] shrink-0">
                            {s.batch}
                          </span>
                        </div>
                        <div className="space-y-1 text-slate-700">
                          <div className="flex items-center gap-1.5 font-mono">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{s.phone || "—"}</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{s.email}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setReasonStudent(s)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                          >
                            <FileText className="w-3 h-3" />
                            <span>View Reason</span>
                          </button>
                          {s.isActive ? (
                            <a
                              href={`/api/mentor/students/${encodeURIComponent(s.id)}/open-portal`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[#173F7A]/10 hover:bg-[#173F7A] text-[#173F7A] hover:text-white font-bold text-[11px] transition-colors"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Open Student Portal</span>
                            </a>
                          ) : (
                            <span className="flex-1 inline-flex items-center justify-center px-2.5 py-2 rounded-lg bg-slate-100 text-slate-400 font-semibold text-[11px]">
                              Suspended
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#173F7A]">Mentorship Bookings</h2>
                <p className="text-xs text-slate-500">
                  Bookings belonging to students currently assigned to you.
                </p>
              </div>
              <select
                value={bookingFilter}
                onChange={(e) => setBookingFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 w-full sm:w-auto"
              >
                <option value="all">All Statuses</option>
                <option value="requested">Requested</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="rescheduled">Rescheduled</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              {loadingData ? (
                <div className="py-16 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                  <span>Loading mentorship bookings...</span>
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="p-12 text-center space-y-2 text-xs text-slate-500">
                  <CalendarCheck className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-bold text-slate-700">No mentorship bookings found</p>
                  <p>Bookings from your assigned students will appear here automatically.</p>
                </div>
              ) : (
                <>
                  {/* Desktop & Tablet Table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Student Contact Number</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Motive</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                          <th className="py-3.5 px-4 text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-slate-50/60">
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-900">{b.student_name}</div>
                              <div className="text-[10px] font-mono text-slate-500">
                                {b.student_code} • {b.batch_name}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-800 whitespace-nowrap">
                              {b.student_phone || "—"}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-semibold text-slate-800">{b.booking_date}</div>
                              <div className="text-[11px] text-slate-500">{b.slot_time}</div>
                            </td>
                            <td className="py-3.5 px-4 max-w-xs truncate text-slate-600" title={b.motto}>
                              {b.motto || "—"}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                                  b.status === "completed"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : b.status === "confirmed"
                                    ? "bg-blue-50 text-blue-700 border-blue-200"
                                    : b.status === "cancelled" || b.status === "rescheduled"
                                    ? "bg-slate-100 text-slate-600 border-slate-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setBookingModal({
                                    open: true,
                                    booking: b,
                                    notes: b.admin_notes || "",
                                    saving: false,
                                    error: null,
                                  })
                                }
                                className="px-3 py-1.5 rounded-lg bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-[11px]"
                              >
                                Open
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card Layout */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {filteredBookings.map((b) => (
                      <div key={b.id} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate">{b.student_name}</div>
                            <div className="text-[10px] font-mono text-slate-500">
                              {b.student_code} • {b.batch_name}
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border shrink-0 ${
                              b.status === "completed"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : b.status === "confirmed"
                                ? "bg-blue-50 text-blue-700 border-blue-200"
                                : b.status === "cancelled" || b.status === "rescheduled"
                                ? "bg-slate-100 text-slate-600 border-slate-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-slate-800">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{b.student_phone || "—"}</span>
                        </div>
                        <div className="text-slate-700">
                          <span className="font-semibold">{b.booking_date}</span> • {b.slot_time}
                        </div>
                        {b.motto && (
                          <p className="text-slate-600 line-clamp-2">{b.motto}</p>
                        )}
                        <div className="flex justify-end pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              setBookingModal({
                                open: true,
                                booking: b,
                                notes: b.admin_notes || "",
                                saving: false,
                                error: null,
                              })
                            }
                            className="px-4 py-2 rounded-lg bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-[11px]"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* READ-ONLY REASON FOR BUYING MODAL */}
      {reasonStudent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#173F7A]">Reason for Buying (Read-Only)</h3>
                <p className="text-xs text-slate-500">
                  {reasonStudent.fullName} ({reasonStudent.studentId})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReasonStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed min-h-[100px]">
              {reasonStudent.reasonForBuying}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setReasonStudent(null)}
                className="px-5 py-2 rounded-xl bg-[#173F7A] text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCOPED READ-ONLY STUDENT PORTAL PREVIEW MODAL */}
      {previewState.open && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[calc(100dvh-2rem)]">
            <div className="p-5 bg-gradient-to-r from-[#102A54] to-[#173F7A] text-white flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9]">
                  Read-Only Student Portal View
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {previewState.data?.student.fullName || "Loading Student..."}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewState({ open: false, loading: false, error: null, data: null })}
                className="p-1.5 rounded-xl text-white/80 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs flex-1">
              {previewState.loading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-slate-500">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
                  <span>Loading authorized student view...</span>
                </div>
              ) : previewState.error ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {previewState.error}
                </div>
              ) : previewState.data ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Student ID</span>
                      <div className="font-mono font-bold text-[#173F7A]">{previewState.data.student.studentId}</div>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400">Batch</span>
                      <div className="font-semibold text-slate-800">
                        {previewState.data.student.batch}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-mono">{previewState.data.student.phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{previewState.data.student.email}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold text-[#173F7A]">Reason for Buying (Read-Only)</h4>
                    <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-slate-800 whitespace-pre-wrap min-h-[48px]">
                      {previewState.data.student.reasonForBuying}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-bold text-[#173F7A]">Recent CBT Test Attempts ({previewState.data.attempts.length})</h4>
                    {previewState.data.attempts.length === 0 ? (
                      <p className="text-slate-500 p-3 rounded-xl bg-slate-50 border border-slate-200">
                        No mock test attempts recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {previewState.data.attempts.map((a) => (
                          <div
                            key={a.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-slate-900 truncate">{a.title}</div>
                              <div className="text-[10px] text-slate-500 capitalize">
                                {a.examType} • {a.status}
                              </div>
                            </div>
                            <div className="font-mono font-bold text-[#173F7A] shrink-0">
                              {a.totalScore !== null && a.maxMarks !== null
                                ? `${a.totalScore}/${a.maxMarks}`
                                : "—"}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* BOOKING DETAILS & COMPLETION MODAL */}
      {bookingModal.open && bookingModal.booking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#173F7A]">Mentorship Session Details</h3>
                <p className="text-xs text-slate-500">
                  {bookingModal.booking.student_name} ({bookingModal.booking.student_code})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingModal({ open: false, booking: null, notes: "", saving: false, error: null })}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Date</span>
                <div className="font-bold text-slate-800">{bookingModal.booking.booking_date}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Time Slot</span>
                <div className="font-bold text-slate-800 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#173F7A]" />
                  <span>{bookingModal.booking.slot_time}</span>
                </div>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Student Contact Number</span>
                <div className="font-mono font-semibold text-slate-800">{bookingModal.booking.student_phone || "—"}</div>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Student Motive</span>
                <div className="text-slate-700 mt-0.5">{bookingModal.booking.motto || "—"}</div>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] font-bold uppercase text-slate-400">Current Status</span>
                <div className="font-bold capitalize text-[#173F7A]">{bookingModal.booking.status}</div>
              </div>
            </div>

            {bookingModal.error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {bookingModal.error}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-slate-700 block">Session Notes</label>
              <textarea
                rows={4}
                value={bookingModal.notes}
                onChange={(e) => setBookingModal((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Summarize discussion points, study plan, and follow-up goals..."
                className="w-full p-3 border border-slate-200 rounded-2xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setBookingModal({ open: false, booking: null, notes: "", saving: false, error: null })}
                className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 font-semibold text-xs"
              >
                Close
              </button>
              <button
                type="button"
                disabled={bookingModal.saving}
                onClick={() => handleUpdateBooking(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs disabled:opacity-60"
              >
                Save Notes
              </button>
              {bookingModal.booking.status !== "completed" &&
                bookingModal.booking.status !== "cancelled" &&
                bookingModal.booking.status !== "rescheduled" && (
                  <button
                    type="button"
                    disabled={bookingModal.saving}
                    onClick={() => handleUpdateBooking(true)}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs disabled:opacity-60 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Completed</span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
