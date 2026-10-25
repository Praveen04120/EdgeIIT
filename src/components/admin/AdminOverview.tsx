"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  GraduationCap,
  FileQuestion,
  BrainCircuit,
  CalendarCheck,
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Layers,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

interface StatsData {
  totalStudents: number;
  activeStudents: number;
  totalCourses: number;
  totalBatches: number;
  totalTests: number;
  totalResources: number;
  upcomingCounselling: number;
}

interface DatabaseStatus {
  isConfigured: boolean;
  isConnected: boolean;
  error?: string | null;
}

export default function AdminOverview() {
  const [stats, setStats] = useState<StatsData>({
    totalStudents: 0,
    activeStudents: 0,
    totalCourses: 0,
    totalBatches: 0,
    totalTests: 0,
    totalResources: 0,
    upcomingCounselling: 0,
  });

  const [dbStatus, setDbStatus] = useState<DatabaseStatus>({
    isConfigured: false,
    isConnected: false,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) {
        const data = await res.json();
        if (data.stats) setStats(data.stats);
        if (data.database) setDbStatus(data.database);
      }
    } catch (err) {
      console.error("Failed to load admin stats:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const statCards = [
    {
      title: "Total Students",
      value: stats.totalStudents,
      subtext: "Enrolled student profiles",
      icon: Users,
      color: "border-blue-200 bg-blue-50/50 text-[#173F7A]",
      iconBg: "bg-blue-100 text-[#173F7A]",
      link: "/AB/BC/CD/admin/students",
      status: "Active",
    },
    {
      title: "Active Accounts",
      value: stats.activeStudents,
      subtext: "Eligible for CBT & materials",
      icon: UserCheck,
      color: "border-emerald-200 bg-emerald-50/50 text-emerald-800",
      iconBg: "bg-emerald-100 text-emerald-700",
      link: "/AB/BC/CD/admin/students",
      status: "Active",
    },
    {
      title: "Courses & Batches",
      value: `${stats.totalCourses} / ${stats.totalBatches}`,
      subtext: "Configured JEE & NEET cohorts",
      icon: GraduationCap,
      color: "border-amber-200 bg-amber-50/50 text-amber-900",
      iconBg: "bg-amber-100 text-amber-800",
      link: "/AB/BC/CD/admin/courses",
      status: "Active",
    },
    {
      title: "Tests Configured",
      value: stats.totalTests,
      subtext: "CBT tests in Question Bank",
      icon: FileQuestion,
      color: "border-purple-200 bg-purple-50/50 text-purple-900",
      iconBg: "bg-purple-100 text-purple-800",
      link: "/AB/BC/CD/admin/tests",
      status: "Active",
    },
    {
      title: "Study Resources",
      value: stats.totalResources,
      subtext: "Google Drive mind maps & sheets",
      icon: BrainCircuit,
      color: "border-indigo-200 bg-indigo-50/50 text-indigo-900",
      iconBg: "bg-indigo-100 text-indigo-800",
      link: "/AB/BC/CD/admin/mind-maps",
      status: "Active",
    },
    {
      title: "Counselling Cohorts",
      value: stats.totalBatches,
      subtext: "Batch Calendly links configured",
      icon: CalendarCheck,
      color: "border-teal-200 bg-teal-50/50 text-teal-900",
      iconBg: "bg-teal-100 text-teal-800",
      link: "/AB/BC/CD/admin/counselling",
      status: "Active",
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#173F7A]">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Admin Management Suite — Phase 2 Live</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] tracking-tight mt-1">
            Dashboard Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time management metrics, Supabase relational sync, and academic administration.
          </p>
        </div>

        <button
          onClick={handleManualRefresh}
          disabled={refreshing || loading}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#173F7A] text-xs font-bold transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>{refreshing ? "Refreshing..." : "Sync Database"}</span>
        </button>
      </div>

      {/* Database Connection Status Banner */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all ${
          dbStatus.isConnected
            ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
            : dbStatus.isConfigured
            ? "bg-amber-50/80 border-amber-200 text-amber-900"
            : "bg-slate-50 border-slate-200 text-slate-800"
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-xl mt-0.5 flex-shrink-0 ${
              dbStatus.isConnected
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            <Database className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">
                {dbStatus.isConnected
                  ? "Supabase Database Connected"
                  : dbStatus.isConfigured
                  ? "Supabase Configured — Connecting Tables"
                  : "Database Configuration Ready (Phase 1 Migration Provided)"}
              </span>
              {dbStatus.isConnected ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Live
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  <AlertTriangle className="w-3 h-3" /> Schema Ready
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              {dbStatus.isConnected
                ? "Live connection established. Querying genuine database records for students, courses, batches, and counselling sessions."
                : "The relational database schema is created in `supabase/migrations/20261025_phase1_initial_schema.sql` with Row Level Security (RLS) enabled. To connect live data, add your `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`."}
            </p>
          </div>
        </div>

        <Link
          href="/AB/BC/CD/admin/settings"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-300 text-[#173F7A] text-xs font-bold hover:bg-slate-50 transition-colors shadow-xs flex-shrink-0 self-start md:self-auto"
        >
          <span>View Database Config</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Overview Stat Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={idx}
              href={card.link}
              className={`p-5 rounded-2xl border shadow-xs bg-white flex flex-col justify-between hover:shadow-md hover:border-[#173F7A]/40 transition-all relative overflow-hidden group`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 group-hover:text-[#173F7A] transition-colors">
                    {card.title}
                  </span>
                  <div className="text-3xl font-extrabold text-[#202124] tracking-tight">
                    {loading ? "..." : card.value}
                  </div>
                </div>

                <div className={`p-3 rounded-xl ${card.iconBg} group-hover:scale-105 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">{card.subtext}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {card.status}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Phase Roadmap & Readiness Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Phase 1 Status Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              Active Foundation
            </span>
            <span className="text-xs text-slate-400 font-semibold">Phase 1</span>
          </div>

          <h3 className="text-base font-bold text-[#173F7A]">
            Admin Security & Database Foundation
          </h3>

          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Password-only server-side authentication</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Cryptographic HMAC HTTP-only sessions</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Brute-force protection & rate limiting</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Supabase relational schema with RLS</span>
            </li>
          </ul>
        </div>

        {/* Phase 2 Complete Card */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              Active & Deployed
            </span>
            <span className="text-xs text-slate-400 font-semibold">Phase 2</span>
          </div>

          <h3 className="text-base font-bold text-[#173F7A]">
            Academic & Management Suite
          </h3>

          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Student ID & scrypt password generator</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Manual payment verification & batch assignments</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>CBT test folders, MCQs & Numerical questions</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Google Drive mind map links & Calendly routing</span>
            </li>
          </ul>
        </div>

        {/* Phase 3 Student Portal & CBT */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-700 uppercase tracking-wider bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
              Future Release
            </span>
            <span className="text-xs text-slate-400 font-semibold">Phase 3</span>
          </div>

          <h3 className="text-base font-bold text-[#173F7A]">
            Student CBT Portal & Exam Engine
          </h3>

          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span>Student login portal at `/student`</span>
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span>Timed CBT exam simulation with negative marking</span>
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span>Performance analytics, percentiles & solutions</span>
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-purple-600 flex-shrink-0" />
              <span>Batch-specific 1-on-1 IITian Calendly access</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
