"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  CheckCircle2,
  Clock,
  IndianRupee,
  TicketPercent,
  Search,
  Filter,
  Download,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff,
  Copy,
  Check,
  Building2,
  KeyRound,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Sparkles,
} from "lucide-react";

interface ReferralRecord {
  id: string;
  studentName: string;
  studentId: string | null;
  mobile: string;
  email: string;
  course: string;
  batch: string;
  registrationDate: string;
  paymentStatus: "Paid" | "Pending" | "Failed" | "Refunded";
  amountPaid: number;
  paymentId: string;
  enrollmentStatus: "Active" | "Pending" | "Suspended";
}

interface DashboardStats {
  totalRegistrations: number;
  successfulEnrollments: number;
  pendingRegistrations: number;
  totalRevenue: number;
  grossRevenue: number;
  totalRefunds: number;
  couponRedemptions: number;
}

export default function ReferralPortalPage() {
  // Session State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [activePartnerCode, setActivePartnerCode] = useState<string>("");
  const [activePartnerName, setActivePartnerName] = useState<string | null>(null);
  const [partnerStatus, setPartnerStatus] = useState<string>("Active");

  // Login Form State
  const [loginCode, setLoginCode] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard Data State
  const [stats, setStats] = useState<DashboardStats>({
    totalRegistrations: 0,
    successfulEnrollments: 0,
    pendingRegistrations: 0,
    totalRevenue: 0,
    grossRevenue: 0,
    totalRefunds: 0,
    couponRedemptions: 0,
  });
  const [records, setRecords] = useState<ReferralRecord[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");
  const [batchFilter, setBatchFilter] = useState("all");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("all");
  const [enrollmentStatusFilter, setEnrollmentStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecordsCount, setTotalRecordsCount] = useState(0);

  // UI Utilities
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<ReferralRecord | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // 1. Check Existing Session on Mount
  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/referral/session", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.authenticated) {
        setIsAuthenticated(true);
        setActivePartnerCode(data.couponCode);
        setActivePartnerName(data.partnerName || null);
        setPartnerStatus(data.status || "Active");
      } else {
        setIsAuthenticated(false);
      }
    } catch {
      setIsAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // 2. Fetch Dashboard Data
  const fetchDashboardData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingDashboard(true);
    setDashboardError(null);

    try {
      const params = new URLSearchParams({
        search: searchQuery,
        course: courseFilter,
        batch: batchFilter,
        paymentStatus: paymentStatusFilter,
        enrollmentStatus: enrollmentStatusFilter,
        page: String(page),
        pageSize: String(pageSize),
        _t: String(Date.now()),
      });

      const res = await fetch(`/api/referral/dashboard?${params.toString()}`, {
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setStats(data.stats);
        setRecords(data.records || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalRecordsCount(data.pagination?.totalRecords || 0);
        if (data.partner) {
          setActivePartnerCode(data.partner.code);
          setActivePartnerName(data.partner.name);
          setPartnerStatus(data.partner.status);
        }
      } else {
        setDashboardError(data?.error || "Failed to load referral statistics.");
      }
    } catch {
      setDashboardError("Network error while connecting to EdgeIIT server.");
    } finally {
      setIsLoadingDashboard(false);
    }
  }, [
    isAuthenticated,
    searchQuery,
    courseFilter,
    batchFilter,
    paymentStatusFilter,
    enrollmentStatusFilter,
    page,
    pageSize,
  ]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboardData();
    }
  }, [isAuthenticated, fetchDashboardData]);

  // 3. Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const cleanCode = loginCode.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode) {
      setLoginError("Please enter your referral code.");
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError("Please enter your password.");
      return;
    }

    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/referral/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          password: loginPassword,
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setActivePartnerCode(data.couponCode);
        setActivePartnerName(data.partnerName || null);
        setIsAuthenticated(true);
        setPage(1);
      } else {
        setLoginError(data?.error || "Invalid referral code or password.");
      }
    } catch {
      setLoginError("Failed to reach server. Please check your network connection.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // 4. Handle Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/referral/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    setIsAuthenticated(false);
    setActivePartnerCode("");
    setActivePartnerName(null);
    setRecords([]);
    setLoginCode("");
    setLoginPassword("");
  };

  // 5. Handle CSV Export
  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const res = await fetch("/api/referral/export", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("Export request failed");
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      a.download = `edgeiit-referrals-${activePartnerCode}-${dateStr}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      alert("Unable to export referral data. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // 6. Copy text helper
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Unique lists for filter dropdowns
  const availableCourses = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.course) set.add(r.course);
    });
    return Array.from(set);
  }, [records]);

  const availableBatches = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => {
      if (r.batch) set.add(r.batch);
    });
    return Array.from(set);
  }, [records]);

  // Initial Session Loading State
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#102A54] text-white flex items-center justify-center font-black text-xl shadow-md">
            E
          </div>
          <div>
            <span className="font-extrabold text-2xl tracking-tight text-[#102A54]">
              Edge<span className="text-[#D4AF37]">IIT</span>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500 font-semibold">
          <RefreshCw className="w-4 h-4 animate-spin text-[#173F7A]" />
          <span>Connecting to Coaching Centre Referral Portal...</span>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW A: LOGIN SCREEN (When Unauthenticated)
  // ==========================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col justify-between bg-gradient-to-b from-slate-100 via-slate-50 to-slate-100 text-slate-800">
        {/* Top Minimal EdgeIIT Bar */}
        <header className="w-full max-w-7xl mx-auto p-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#102A54] to-[#1E4D8F] text-white flex items-center justify-center font-black text-lg shadow-md group-hover:scale-105 transition-transform">
              E
            </div>
            <span className="font-extrabold text-xl tracking-tight text-[#102A54]">
              Edge<span className="text-[#D4AF37]">IIT</span>
            </span>
          </Link>

          <Link
            href="/"
            className="text-xs font-semibold text-slate-600 hover:text-[#102A54] transition-colors flex items-center gap-1.5"
          >
            <span>Back to Main Website</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </header>

        {/* Center Login Box */}
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Login Card Header */}
            <div className="p-8 pb-6 bg-gradient-to-br from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white text-center relative">
              <div className="w-12 h-12 rounded-2xl bg-white/10 text-white border border-white/20 mx-auto flex items-center justify-center mb-3 shadow-inner">
                <Building2 className="w-6 h-6 text-amber-300" />
              </div>
              <h1 className="text-xl font-black tracking-tight">
                Coaching Centre Referral Portal
              </h1>
              <p className="text-xs text-white/80 mt-1 max-w-xs mx-auto leading-relaxed">
                Track your registrations, student enrollments and referral performance.
              </p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLogin} className="p-8 space-y-5">
              {loginError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5 animate-in shake">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span className="font-medium">{loginError}</span>
                </div>
              )}

              {/* Input 1: Referral Code */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Referral Code</span>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                    Assigned by EdgeIIT
                  </span>
                </label>
                <div className="relative">
                  <TicketPercent className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={loginCode}
                    onChange={(e) => setLoginCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    placeholder="e.g. APEXIIT"
                    required
                    autoFocus
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 font-mono font-bold tracking-wider text-sm focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent transition-all placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Input 2: Password */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span>Password</span>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-[11px] text-[#173F7A] font-semibold hover:underline flex items-center gap-1"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPassword ? "Hide" : "Show"}</span>
                  </button>
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter configured password"
                    required
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full py-3.5 rounded-2xl font-bold text-sm bg-gradient-to-r from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white hover:opacity-95 transition-all shadow-md shadow-[#173F7A]/20 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {isLoggingIn ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Log In to Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-2 text-center text-xs text-slate-500 space-y-1">
                <p>Protected by EdgeIIT Authentication & Session Shield.</p>
                <p className="text-[11px] text-slate-400">
                  Forgot credentials? Please contact your EdgeIIT program coordinator.
                </p>
              </div>
            </form>
          </div>
        </main>

        {/* Footer */}
        <footer className="w-full max-w-7xl mx-auto p-6 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} EdgeIIT (Edge IIT). All rights reserved.</p>
        </footer>
      </div>
    );
  }

  // ===============================================
  // VIEW B: REFERRAL TRACKING DASHBOARD (Authenticated)
  // ===============================================
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      {/* 1. Dashboard Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Brand & Partner Identity */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#102A54] to-[#1E4D8F] text-white flex items-center justify-center font-black text-xl shadow-md">
              E
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight text-[#102A54]">
                  Edge<span className="text-[#D4AF37]">IIT</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
                  Referral Partner
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  {partnerStatus}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5">
                <span>Code:</span>
                <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                  {activePartnerCode}
                </span>
                {activePartnerName && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-700 truncate max-w-[200px]" title={activePartnerName}>
                      {activePartnerName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 justify-end">
            {/* Export CSV */}
            <button
              onClick={handleExportCsv}
              disabled={isExporting || totalRecordsCount === 0}
              title="Export referral student roster to CSV"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isExporting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-slate-600" />
              ) : (
                <Download className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            {/* Refresh Data */}
            <button
              onClick={fetchDashboardData}
              disabled={isLoadingDashboard}
              title="Refresh referral records"
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors border border-slate-200 shadow-xs cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingDashboard ? "animate-spin text-[#173F7A]" : ""}`} />
            </button>

            {/* Logout */}
            <button
              onClick={handleLogout}
              title="Log out of Referral Portal"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Banner Welcome */}
        <div className="p-6 rounded-3xl bg-gradient-to-r from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white shadow-lg border border-[#315C96]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-amber-300" />
              <h2 className="text-lg font-black tracking-tight">
                {activePartnerName ? `${activePartnerName} — Referral Dashboard` : "Coaching Centre Referral Dashboard"}
              </h2>
            </div>
            <p className="text-xs text-white/80 max-w-xl">
              Authentic real-time metrics for students registered through referral code{" "}
              <span className="font-mono font-bold text-amber-300">{activePartnerCode}</span>.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs bg-white/10 px-4 py-2.5 rounded-2xl border border-white/15">
            <div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">Active Code</div>
              <div className="font-mono font-extrabold text-amber-300 text-sm tracking-wider">{activePartnerCode}</div>
            </div>
            <button
              onClick={() => handleCopy(activePartnerCode)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
              title="Copy Referral Code"
            >
              {copiedId === activePartnerCode ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {dashboardError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{dashboardError}</span>
            </div>
            <button
              onClick={fetchDashboardData}
              className="text-xs font-bold underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        {/* 2. Statistical Metrics Cards (5 Cards) */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {/* Card 1: Total Registrations */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Registrations</span>
              <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900">{stats.totalRegistrations}</div>
            <div className="text-[10px] text-slate-500 font-medium">Students referred via code</div>
          </div>

          {/* Card 2: Successful Enrollments */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Successful Enrollments</span>
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-600">{stats.successfulEnrollments}</div>
            <div className="text-[10px] text-emerald-700 font-semibold">Active course students</div>
          </div>

          {/* Card 3: Pending Registrations */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Pending Registrations</span>
              <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-amber-600">{stats.pendingRegistrations}</div>
            <div className="text-[10px] text-slate-500 font-medium">Onboarding in progress</div>
          </div>

          {/* Card 4: Total Successful Revenue (Net) */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Net Successful Revenue</span>
              <div className="p-2 rounded-xl bg-[#173F7A]/10 text-[#173F7A]">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-[#102A54]">
              ₹{stats.totalRevenue.toLocaleString("en-IN")}
            </div>
            <div className="text-[10px] text-slate-500 truncate" title={`Gross: ₹${stats.grossRevenue} | Refunds: ₹${stats.totalRefunds}`}>
              Gross: ₹{stats.grossRevenue} {stats.totalRefunds > 0 ? `| Refunds: -₹${stats.totalRefunds}` : ""}
            </div>
          </div>

          {/* Card 5: Coupon Redemptions */}
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs space-y-1 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Code Redemptions</span>
              <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                <TicketPercent className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-indigo-600">{stats.couponRedemptions}</div>
            <div className="text-[10px] text-slate-500 font-medium">Verified checkouts</div>
          </div>
        </div>

        {/* 3. Search & Filters Toolbar */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student name, ID, mobile, or payment ID..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#173F7A]"
            />
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Course Filter */}
            {availableCourses.length > 0 && (
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">All Courses</option>
                {availableCourses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}

            {/* Batch Filter */}
            {availableBatches.length > 0 && (
              <select
                value={batchFilter}
                onChange={(e) => {
                  setBatchFilter(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all">All Batches</option>
                {availableBatches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}

            {/* Payment Status Filter */}
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Payment Statuses</option>
              <option value="Paid">Paid / Captured</option>
              <option value="Pending">Pending</option>
              <option value="Refunded">Refunded</option>
              <option value="Failed">Failed</option>
            </select>

            {/* Enrollment Status Filter */}
            <select
              value={enrollmentStatusFilter}
              onChange={(e) => {
                setEnrollmentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="all">All Enrollments</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>

            {/* Clear Filters Button */}
            {(searchQuery || courseFilter !== "all" || batchFilter !== "all" || paymentStatusFilter !== "all" || enrollmentStatusFilter !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setCourseFilter("all");
                  setBatchFilter("all");
                  setPaymentStatusFilter("all");
                  setEnrollmentStatusFilter("all");
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-[#173F7A] hover:bg-[#173F7A]/10 transition-colors"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* 4. Student Roster Table */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          {isLoadingDashboard ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin text-[#173F7A] mb-3" />
              <p className="text-xs font-semibold">Loading student referral records...</p>
            </div>
          ) : records.length === 0 ? (
            <div className="py-20 text-center space-y-3 px-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                {totalRecordsCount === 0 ? "No student registrations yet" : "No matching registrations found"}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {totalRecordsCount === 0
                  ? `Registrations completed using referral code "${activePartnerCode}" will appear here in real time.`
                  : "Try clearing active search or filter selections to view records."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Student ID</th>
                    <th className="py-3.5 px-4">Contact</th>
                    <th className="py-3.5 px-4">Course & Batch</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Paid (₹)</th>
                    <th className="py-3.5 px-4">Payment ID</th>
                    <th className="py-3.5 px-4">Enrollment</th>
                    <th className="py-3.5 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-50/60 transition-colors group"
                    >
                      {/* 1. Student Name */}
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {student.studentName}
                      </td>

                      {/* 2. Student ID */}
                      <td className="py-3.5 px-4 font-mono font-bold">
                        {student.studentId ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[#102A54] bg-slate-100 px-2 py-0.5 rounded text-[11px] border border-slate-200">
                              {student.studentId}
                            </span>
                            <button
                              onClick={() => handleCopy(student.studentId!)}
                              title="Copy Student ID"
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                            >
                              {copiedId === student.studentId ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Onboarding Pending
                          </span>
                        )}
                      </td>

                      {/* 3. Contact (Mobile & Email) */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-800 font-mono text-[11px]">
                            {student.mobile !== "—" ? `+91 ${student.mobile}` : "—"}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px]" title={student.email}>
                            {student.email}
                          </div>
                        </div>
                      </td>

                      {/* 4. Course & Batch */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-800 truncate max-w-[150px]" title={student.course}>
                            {student.course}
                          </div>
                          <div className="text-[10px] text-slate-500 font-semibold">
                            Batch: <span className="text-slate-700">{student.batch}</span>
                          </div>
                        </div>
                      </td>

                      {/* 5. Registration Date */}
                      <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                        <div>{new Date(student.registrationDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(student.registrationDate).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </td>

                      {/* 6. Payment Status */}
                      <td className="py-3.5 px-4">
                        {student.paymentStatus === "Paid" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Paid
                          </span>
                        ) : student.paymentStatus === "Refunded" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            Refunded
                          </span>
                        ) : student.paymentStatus === "Failed" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                            Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Pending
                          </span>
                        )}
                      </td>

                      {/* 7. Amount Paid */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        ₹{student.amountPaid}
                      </td>

                      {/* 8. Payment ID */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                        <div className="flex items-center gap-1">
                          <span className="truncate max-w-[100px]" title={student.paymentId}>
                            {student.paymentId}
                          </span>
                          {student.paymentId !== "—" && (
                            <button
                              onClick={() => handleCopy(student.paymentId)}
                              title="Copy Payment ID"
                              className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
                            >
                              {copiedId === student.paymentId ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* 9. Enrollment Status */}
                      <td className="py-3.5 px-4">
                        {student.enrollmentStatus === "Active" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            Active
                          </span>
                        ) : student.enrollmentStatus === "Suspended" ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Suspended
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Pending
                          </span>
                        )}
                      </td>

                      {/* 10. Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedStudent(student)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-[#173F7A] text-slate-700 hover:text-white transition-all cursor-pointer"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Controls */}
          {records.length > 0 && (
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div>
                Showing <strong className="text-slate-900">{records.length}</strong> of{" "}
                <strong className="text-slate-900">{totalRecordsCount}</strong> total referrals
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="font-semibold text-slate-700">
                  Page {page} of {totalPages}
                </span>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="ml-2 px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value={10}>10 per page</option>
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 5. Student Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-[#102A54] to-[#173F7A] text-white flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                  Referral Student Profile
                </span>
                <h3 className="text-base font-black tracking-tight">{selectedStudent.studentName}</h3>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-2 rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">EdgeIIT Student ID</div>
                  <div className="font-mono font-bold text-sm text-[#102A54]">
                    {selectedStudent.studentId || "Onboarding Pending"}
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="text-[10px] text-slate-500 font-bold uppercase">Enrollment Status</div>
                  <div className="font-bold text-sm">
                    {selectedStudent.enrollmentStatus === "Active" ? (
                      <span className="text-emerald-700">Active</span>
                    ) : (
                      <span className="text-amber-700">{selectedStudent.enrollmentStatus}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  Contact Information
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500">Mobile Phone:</span>
                    <div className="font-mono font-semibold text-slate-800">
                      {selectedStudent.mobile !== "—" ? `+91 ${selectedStudent.mobile}` : "—"}
                    </div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Email Address:</span>
                    <div className="font-semibold text-slate-800 truncate" title={selectedStudent.email}>
                      {selectedStudent.email}
                    </div>
                  </div>
                </div>
              </div>

              {/* Course & Batch */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  Course Enrollment
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500">Course Purchased:</span>
                    <div className="font-bold text-slate-800">{selectedStudent.course}</div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Assigned Batch:</span>
                    <div className="font-semibold text-slate-800">{selectedStudent.batch}</div>
                  </div>
                </div>
              </div>

              {/* Transaction & Payment */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="font-bold text-slate-800 text-[11px] uppercase tracking-wider">
                  Payment Verification
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-slate-500">Amount Paid:</span>
                    <div className="font-black text-emerald-600 text-sm">₹{selectedStudent.amountPaid}</div>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500">Payment Status:</span>
                    <div className="font-bold text-slate-800">{selectedStudent.paymentStatus}</div>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] text-slate-500">Razorpay Payment ID:</span>
                    <div className="font-mono text-[11px] text-slate-700 flex items-center justify-between bg-white px-2.5 py-1 rounded-lg border border-slate-200 mt-0.5">
                      <span className="truncate">{selectedStudent.paymentId}</span>
                      <button
                        onClick={() => handleCopy(selectedStudent.paymentId)}
                        className="text-slate-400 hover:text-slate-800 ml-2"
                        title="Copy"
                      >
                        {copiedId === selectedStudent.paymentId ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] text-slate-500">Registration Timestamp:</span>
                    <div className="text-slate-700 font-medium">
                      {new Date(selectedStudent.registrationDate).toLocaleString("en-IN", {
                        dateStyle: "full",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-5 py-2.5 rounded-xl font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-colors cursor-pointer"
                >
                  Close Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
