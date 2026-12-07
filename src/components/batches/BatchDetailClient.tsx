"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Check,
  ShieldCheck,
  Download,
  Calendar,
  Clock,
  BookOpen,
  Lock,
  Layers,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  GraduationCap,
  Award,
  ExternalLink,
} from "lucide-react";
import { BatchDetail } from "@/lib/batchData";
import CheckoutCouponModal from "@/components/CheckoutCouponModal";
import PaymentSuccessModal from "@/components/PaymentSuccessModal";
import PaymentProcessingOverlay from "@/components/PaymentProcessingOverlay";
import { useLiveCoursePricing, CoursePricingCardInfo } from "@/lib/livePricingSync";
import { useRazorpayCheckout, preloadRazorpayScript } from "@/lib/useRazorpayCheckout";
import ScrollObserver from "@/components/ScrollObserver";
import type { BatchAitsScheduleRecord } from "@/lib/aitsSchedules";

interface BatchDetailClientProps {
  batch: BatchDetail;
  initialPosters?: Record<string, { posterUrl: string; fit: "cover" | "contain"; position?: string; updatedAt?: string }>;
  initialPricing?: Record<string, CoursePricingCardInfo>;
  initialAitsSchedules?: Record<string, BatchAitsScheduleRecord>;
}

export default function BatchDetailClient({
  batch,
  initialPosters,
  initialPricing,
  initialAitsSchedules,
}: BatchDetailClientProps) {
  const { getPricingForProgram } = useLiveCoursePricing(initialPricing);
  const pricing = getPricingForProgram(batch.courseKey);

  const batchAitsSchedule =
    initialAitsSchedules?.[batch.id] ||
    initialAitsSchedules?.[batch.batchUuid] ||
    initialAitsSchedules?.[batch.courseKey] ||
    null;
  const hasAitsSchedule = Boolean(batchAitsSchedule?.fileUrl);

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  const [successPayment, setSuccessPayment] = useState<{
    orderId: string;
    paymentId: string;
    programName: string;
    amount: number;
    redirectUrl?: string;
  } | null>(null);

  const closeCheckoutModal = useCallback(() => {
    setCheckoutModalOpen(false);
  }, []);

  const {
    isProcessingPayment,
    toastNotice,
    setToastNotice,
    processingState,
    initiatePayment,
    retryPendingVerification,
    dismissProcessingOverlay,
  } = useRazorpayCheckout({
    scopeProgramId: batch.id,
    onCheckoutModalClose: closeCheckoutModal,
  });

  const [activeTab, setActiveTab] = useState<
    "overview" | "included" | "schedule" | "aits" | "guarantee" | "howItWorks" | "about"
  >("overview");

  const initialCustomPoster =
    initialPosters?.[batch.id] ||
    initialPosters?.[batch.courseKey] ||
    initialPosters?.[batch.batchUuid] ||
    null;

  const [customPoster, setCustomPoster] = useState<{ posterUrl: string; fit: "cover" | "contain"; updatedAt?: string } | null>(
    initialCustomPoster
  );

  // Fetch live posters only if not provided by SSR
  useEffect(() => {
    if (!initialCustomPoster) {
      fetch("/api/batches/posters")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.posters) {
            const found = data.posters[batch.id] || data.posters[batch.courseKey] || data.posters[batch.batchUuid];
            if (found) setCustomPoster(found);
          }
        })
        .catch((err) => {
          console.warn("[BatchDetailClient Poster Fetch Error]:", err);
        });
    }
  }, [batch.id, batch.courseKey, batch.batchUuid, initialCustomPoster]);

  const discountPercent =
    pricing && pricing.actualPrice > pricing.sellingPrice
      ? Math.round(((pricing.actualPrice - pricing.sellingPrice) / pricing.actualPrice) * 100)
      : 0;

  const handleProceedWithPayment = async (
    couponCode?: string,
    expectedSellingPrice?: number,
    idempotencyKey?: string
  ) => {
    await initiatePayment({
      programId: batch.id,
      programName: batch.name,
      couponCode,
      expectedSellingPrice,
      idempotencyKey,
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <ScrollObserver />
      {/* Toast Notice */}
      {toastNotice && (
        <div
          className={`mb-6 p-4 rounded-xl flex items-center justify-between text-xs sm:text-sm font-semibold shadow-md ${
            toastNotice.type === "error"
              ? "bg-rose-50 text-rose-800 border border-rose-200"
              : "bg-blue-50 text-[#173F7A] border border-[#315C96]/30"
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{toastNotice.message}</span>
          </div>
          <button
            onClick={() => setToastNotice(null)}
            className="text-xs uppercase font-bold underline ml-4 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <Link
          href="/batches"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#173F7A] hover:text-[#315C96] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Batches</span>
        </Link>
        <div className="text-xs text-slate-500 hidden sm:flex items-center gap-1.5 font-medium">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link href="/batches" className="hover:underline">
            Batches
          </Link>
          <span>/</span>
          <span className="text-[#173F7A] font-bold">{batch.shortName}</span>
        </div>
      </div>

      {/* High-Contrast Top Banner (Fixed dark navy background with crisp white typography) */}
      <div className="rounded-3xl bg-[#0B1528] border border-blue-900/40 p-6 sm:p-10 text-white mb-8 shadow-2xl relative overflow-hidden reveal-on-scroll">
        <div className="max-w-3xl relative z-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-900/60 text-sky-200 border border-blue-400/40">
              {batch.badge}
            </span>
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-400/40 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{batch.optimizedFor}</span>
            </span>
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-amber-950/70 text-amber-200 border border-amber-400/40">
              {batch.duration}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-display leading-tight mb-3 text-white tracking-tight drop-shadow-sm">
            {batch.name}
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed mb-5">
            {batch.tagline}
          </p>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-semibold text-slate-100">
            <span className="text-amber-400 font-bold">🎯 Also Covers:</span>
            <span>{batch.otherExams}</span>
          </div>
        </div>

        {/* Subtle decorative glow */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Strictly 6 Concise Sections */}
        <div className="lg:col-span-8 space-y-8">

          {/* Sleek Sub-Navigation Pills */}
          <div className="sticky top-20 z-20 bg-[#FFFDF9]/95 backdrop-blur-md p-1.5 rounded-2xl border border-[#315C96]/20 shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
            {[
              { id: "overview", label: "Overview", target: "section-overview" },
              { id: "included", label: "What's Included", target: "section-included" },
              { id: "schedule", label: "Weekly Schedule", target: "section-schedule" },
              ...(hasAitsSchedule
                ? [{ id: "aits", label: "All India Test Series (AITS)", target: "section-aits" }]
                : []),
              { id: "guarantee", label: "Money-Back Offer", target: "section-guarantee" },
              { id: "howItWorks", label: "How It Works", target: "section-how-it-works" },
              { id: "about", label: "About EdgeIIT", target: "section-about" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  scrollToSection(tab.target);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? "bg-[#173F7A] text-white shadow-xs"
                    : "text-slate-600 hover:text-[#173F7A] hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* SECTION 1: Batch Overview */}
          <div
            id="section-overview"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-5 flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-[#315C96]" />
              <span>1. Batch Overview</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/15 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#173F7A] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Target Examination
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#173F7A]">
                    {batch.optimizedFor}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/15 flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#173F7A] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Access Validity
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#173F7A]">
                    Valid till {batch.validity}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#202124] leading-relaxed">
              {batch.tagline} This program provides rigorous individual guidance designed specifically for {batch.audience.toLowerCase()}, ensuring active accountability, high-frequency revision, and zero syllabus backlog.
            </p>
          </div>

          {/* SECTION 2: What's Included (3 Clean, Balanced Cards) */}
          <div
            id="section-included"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-1">
                COURSE BENEFITS
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">
                2. What&apos;s Included
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Every enrolled student receives access to these three core pillars:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Card 1 — IITian Mentorship */}
              <div className="p-6 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between transition-all hover:border-[#173F7A] hover:shadow-xs">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-4 shadow-xs">
                    <GraduationCap className="w-5 h-5 text-[#E5CBA9]" />
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#173F7A] mb-2 leading-snug">
                    100+ Hours with an IITian Every Month
                  </h3>
                  <p className="text-xs sm:text-sm text-[#202124]/80 leading-relaxed">
                    Structured mentorship and academic guidance from IITians.
                  </p>
                </div>
              </div>

              {/* Card 2 — Full-Syllabus Mock Tests */}
              <div className="p-6 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between transition-all hover:border-[#173F7A] hover:shadow-xs">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-4 shadow-xs">
                    <CheckCircle2 className="w-5 h-5 text-[#E5CBA9]" />
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#173F7A] mb-2 leading-snug">
                    9 Fixed + 20 AITS Weekly Mock Tests (29 Total)
                  </h3>
                  <p className="text-xs sm:text-sm text-[#202124]/80 leading-relaxed">
                    Complete NTA-interface exam practice on the {batch.stream} syllabus with 9 fixed full tests and 20 Sunday AITS papers.
                  </p>
                </div>
              </div>

              {/* Card 3 — Chapter-wise Mind Maps */}
              <div className="p-6 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between transition-all hover:border-[#173F7A] hover:shadow-xs">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-4 shadow-xs">
                    <BookOpen className="w-5 h-5 text-[#E5CBA9]" />
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#173F7A] mb-2 leading-snug">
                    Mind Maps for Every Chapter
                  </h3>
                  <p className="text-xs sm:text-sm text-[#202124]/80 leading-relaxed">
                    Chapter-wise visual resources to support revision and concept clarity.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 3: Weekly IITian Schedule Download Card */}
          <div
            id="section-schedule"
            className="p-6 sm:p-8 rounded-3xl bg-emerald-50 border-2 border-emerald-300 shadow-card scroll-mt-36"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-800 block">
                  OFFICIAL STUDY TEMPLATE
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-emerald-950 flex items-center gap-2">
                  <Download className="w-6 h-6 text-emerald-700 flex-shrink-0" />
                  <span>3. Weekly IITian Schedule</span>
                </h2>
                <p className="text-xs sm:text-sm text-emerald-900 leading-relaxed max-w-xl">
                  Download the official weekly slot planner and 6–8 hour daily study timetable used by IITian mentors to structure self-study, active mock practice, and habit tracking.
                </p>
              </div>

              <a
                href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
                download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
                className="px-6 py-3.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center gap-2 flex-shrink-0 self-stretch sm:self-auto justify-center"
              >
                <Download className="w-4 h-4" />
                <span>Download Schedule (PDF)</span>
              </a>
            </div>
          </div>

          {/* SECTION 4 (Conditional): All India Test Series (AITS) — Rendered ONLY when batch schedule is uploaded */}
          {hasAitsSchedule && batchAitsSchedule && (
            <div
              id="section-aits"
              className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-blue-50 to-indigo-50/70 border-2 border-[#173F7A]/30 shadow-card scroll-mt-36"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="space-y-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#173F7A] block">
                    NATIONAL BENCHMARK SERIES • 20 WEEKLY SUNDAYS
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] flex items-center gap-2">
                    <Award className="w-6 h-6 text-[#173F7A] flex-shrink-0" />
                    <span>4. All India Test Series (AITS)</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-[#202124]/85 leading-relaxed max-w-xl">
                    Along with 9 fixed mock tests, {batch.shortName} includes 20 weekly Sunday AITS national-level CBT mock tests starting Sunday, 13 December 2026 (9:00 AM – 3:00 PM IST attempt window, full 180-minute exam duration).
                  </p>
                  <p className="text-[11px] font-semibold text-[#173F7A]/80">
                    Schedule File: {batchAitsSchedule.fileName}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-shrink-0 w-full sm:w-auto">
                  <a
                    href={batchAitsSchedule.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-2xl border-2 border-[#173F7A] text-[#173F7A] hover:bg-[#173F7A]/5 font-bold text-xs sm:text-sm transition-all flex items-center gap-2 justify-center"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>View Schedule</span>
                  </a>
                  <a
                    href={`/api/batches/${encodeURIComponent(batch.id)}/aits-schedule?download=1`}
                    className="px-5 py-3.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs sm:text-sm transition-all shadow-md flex items-center gap-2 justify-center"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download AITS Schedule</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4 / 5: 100% Money-Back Offer */}
          <div
            id="section-guarantee"
            className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl p-6 sm:p-8 border-2 border-amber-300 shadow-card scroll-mt-36"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-800 block">
                  {batch.guarantee.badge}
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold font-display text-amber-950">
                  {hasAitsSchedule ? "5" : "4"}. Money-Back Offer: {batch.guarantee.headline}
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium mb-5">
              {batch.guarantee.condition}
            </p>

            <div className="p-4 rounded-2xl bg-white/80 border border-amber-200">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider block mb-2">
                Transparent Claim Criteria:
              </span>
              <ul className="space-y-2 text-xs text-amber-950">
                {batch.guarantee.terms.map((t, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* SECTION 5: How It Works (Simple 3-Step Enrollment) */}
          <div
            id="section-how-it-works"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-1">
                INSTANT ACTIVATION
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">
                {hasAitsSchedule ? "6" : "5"}. How It Works
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Get started in three seamless steps:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Step 1 */}
              <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-3 shadow-xs">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Step 1
                  </span>
                  <h3 className="text-sm font-bold text-[#173F7A] mb-1.5">
                    Complete Payment
                  </h3>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Fast and convenient online enrollment using UPI, Credit/Debit cards, or NetBanking.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-3 shadow-xs">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Step 2
                  </span>
                  <h3 className="text-sm font-bold text-[#173F7A] mb-1.5">
                    Receive Student ID &amp; Password
                  </h3>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Your unique Student ID and secure login password are generated immediately on screen and sent via SMS/Email.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 flex flex-col justify-between">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-[#173F7A] text-white flex items-center justify-center font-bold mb-3 shadow-xs">
                    <LayoutDashboard className="w-4 h-4" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    Step 3
                  </span>
                  <h3 className="text-sm font-bold text-[#173F7A] mb-1.5">
                    Access Student Portal
                  </h3>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Log in at <strong className="text-[#173F7A]">edgeiit.in/student</strong> to launch CBT mock tests, access mind maps, and schedule 1:1 calls.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: About EdgeIIT */}
          <div
            id="section-about"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-3">
              {hasAitsSchedule ? "7" : "6"}. About EdgeIIT
            </h2>
            <p className="text-xs sm:text-sm text-[#202124] leading-relaxed mb-4">
              EdgeIIT is an online education platform founded by IIT graduates to bring authentic IITian mentorship, exact NTA-pattern CBT mock testing, and high-yield visual mind maps to JEE and NEET aspirants across India. We focus on structured guidance, consistent study discipline, and real test-taking mastery.
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Every course is backed by live database verification, authentic CBT testing infrastructure, and our transparent money-back guarantee.
            </p>
          </div>

        </div>

        {/* RIGHT COLUMN: Sticky Purchase Card (Physics Wallah style) (4 cols on lg) */}
        <div className="lg:col-span-4 sticky top-24 z-10 space-y-4">
          <div className="bg-[#FFFDF9] rounded-3xl overflow-hidden border-2 border-[#173F7A] shadow-2xl p-5 sm:p-6">
            
            {/* Poster Thumbnail */}
            {(() => {
              const versionToken = customPoster?.updatedAt ? new Date(customPoster.updatedAt).getTime() : "";
              const activePosterUrl = customPoster?.posterUrl
                ? (versionToken ? `${customPoster.posterUrl}?v=${versionToken}` : customPoster.posterUrl)
                : batch.posterUrl;
              const activePosterFit = customPoster?.fit === "contain" ? "object-contain" : "object-cover";

              return (
                <div className="relative aspect-video rounded-2xl overflow-hidden mb-5 bg-[#070D18] shadow-sm">
                  <Image
                    src={activePosterUrl}
                    alt={batch.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 420px"
                    className={activePosterFit}
                    priority
                  />
                </div>
              );
            })()}

            {/* Title & Audience */}
            <h3 className="text-lg font-bold font-display text-[#173F7A] mb-1 leading-snug">
              {batch.shortName}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {batch.optimizedFor}
            </p>

            {/* Pricing Box */}
            <div className="p-4 rounded-2xl bg-[#F1E4D2]/70 border border-[#315C96]/25 mb-5">
              {pricing ? (
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-[#173F7A]">
                      ₹{pricing.discountedPrice}
                    </span>
                    {pricing.hasDiscount && (
                      <span className="text-sm text-slate-400 line-through font-semibold">
                        ₹{pricing.actualPrice}
                      </span>
                    )}
                  </div>
                  {discountPercent > 0 && (
                    <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-600 text-white uppercase">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>
              ) : (
                <div className="h-9 w-36 rounded-lg bg-[#315C96]/15 animate-pulse mb-1" />
              )}
              <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Coupon discount applicable at checkout
              </span>
            </div>

            {/* Primary Action Button: "Buy Now" */}
            <button
              id={`buy-now-sticky-${batch.id}`}
              disabled={!pricing}
              onMouseEnter={() => preloadRazorpayScript()}
              onFocus={() => preloadRazorpayScript()}
              onClick={() => {
                setToastNotice(null);
                preloadRazorpayScript();
                setCheckoutModalOpen(true);
              }}
              className="w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base transition-all flex items-center justify-center gap-2.5 bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] shadow-lg hover:shadow-xl group disabled:opacity-60 cursor-pointer"
            >
              <span>{pricing ? `Buy Now — ₹${pricing.sellingPrice}` : "Loading Price..."}</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Guarantee Tag */}
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
              <span className="text-[11px] font-bold text-amber-900 block leading-tight">
                🛡️ {batch.stream === "JEE" ? "Score above 97 percentile and get a 100% fee refund." : "Secure a rank under 50,000 and get a 100% fee refund."}
              </span>
            </div>

            {/* Trust Badges */}
            <div className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Instant Student Portal Activation</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Valid till {batch.validity}</span>
              </div>
            </div>

          </div>

          {/* Quick Help Card */}
          <div className="bg-[#FFFDF9] rounded-2xl p-4 border border-[#315C96]/20 text-center">
            <span className="text-xs font-bold text-[#173F7A] block mb-1">
              Need Help Choosing?
            </span>
            <p className="text-[11px] text-slate-600 mb-2">
              Speak directly with an IITian student counsellor before enrolling.
            </p>
            <a
              href="mailto:contact@edgeiit.in"
              className="text-xs font-bold text-[#173F7A] hover:underline"
            >
              contact@edgeiit.in
            </a>
          </div>

        </div>

      </div>

      {/* Checkout Coupon Modal */}
      <CheckoutCouponModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        programId={batch.id}
        programName={batch.name}
        initialPricing={pricing}
        onProceedToPay={handleProceedWithPayment}
        isProcessingPayment={isProcessingPayment}
      />

      {/* Full-Screen Dedicated Payment Processing & Recovery Overlay */}
      <PaymentProcessingOverlay
        isOpen={processingState.isOpen}
        stage={processingState.stage}
        programName={processingState.programName || batch.name}
        orderId={processingState.orderId}
        paymentId={processingState.paymentId}
        amountInr={processingState.amountInr}
        statusMessage={processingState.statusMessage}
        errorMessage={processingState.errorMessage}
        isRetrying={processingState.isRetrying}
        onRetryVerification={retryPendingVerification}
        onDismissError={dismissProcessingOverlay}
        redirectUrl={processingState.redirectUrl}
      />

      {/* Payment Success Modal */}
      <PaymentSuccessModal
        isOpen={!!successPayment}
        onClose={() => {
          setSuccessPayment(null);
          window.location.href = "/student";
        }}
        data={successPayment}
      />
    </div>
  );
}
