"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";

interface CounsellingData {
  hasEnrolment: boolean;
  batchName?: string;
  courseName?: string;
  calendlyLink?: string | null;
  counsellorName?: string | null;
  counsellorRole?: string | null;
}

export default function StudentCounsellingView() {
  const [data, setData] = useState<CounsellingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCounselling = async () => {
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
  };

  useEffect(() => {
    fetchCounselling();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-[#173F7A] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-500">Retrieving batch-specific mentorship schedule...</p>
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
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dedicated Mentorship</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            IITian 1-on-1 Counselling
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Book strategic preparation reviews and exam strategy discussions directly with IITian mentors.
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

      {/* 2. Main Booking Card */}
      <div className="bg-gradient-to-br from-[#173F7A] via-[#1E4D8F] to-[#315C96] rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#E5CBA9] text-xs font-bold border border-white/10">
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>{data.batchName || "Enrolled Batch"} Exclusive Session</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold font-display leading-tight text-white !text-white">
            Schedule Your Personalized Mentorship Session
          </h2>

          <p className="text-white/80 text-xs sm:text-sm leading-relaxed">
            Discuss your mock test diagnostics, error analysis, subject time allocation, and problem-solving techniques one-on-one with an IITian mentor allocated specifically to your batch.
          </p>

          {data.calendlyLink ? (
            <div className="pt-3">
              <a
                href={data.calendlyLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#E5CBA9] hover:bg-[#d8bc98] text-[#173F7A] font-extrabold text-sm shadow-lg hover:shadow-xl transition-all"
              >
                <span>Book 1-on-1 Session via Calendly</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <p className="text-[11px] text-white/60 mt-2">
                *Session availability is subject to your mentor&apos;s active Calendly calendar slots.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 text-xs text-white/90">
              <p className="font-bold flex items-center gap-2 text-[#E5CBA9]">
                <Clock className="w-4 h-4" />
                Mentorship Slots Update in Progress
              </p>
              <p className="mt-1 text-white/80">
                The dedicated counselling schedule for batch <strong>{data.batchName || "your batch"}</strong> is currently being synchronized by the faculty. Please check back shortly or contact your academic coordinator.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. What to Expect in 1-on-1 Counselling */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
