"use client";

import React, { useState, useEffect } from "react";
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
  Award,
  AlertCircle,
  HelpCircle,
  FileText,
  Lock,
  Layers,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";
import { BatchDetail } from "@/lib/batchData";
import CheckoutCouponModal from "@/components/CheckoutCouponModal";
import PaymentSuccessModal from "@/components/PaymentSuccessModal";

interface BatchDetailClientProps {
  batch: BatchDetail;
}

interface CoursePricingCardInfo {
  actualPrice: number;
  discountedPrice: number;
  hasDiscount: boolean;
  courseDiscount: number;
  sellingPrice: number;
}

export default function BatchDetailClient({ batch }: BatchDetailClientProps) {
  const [pricing, setPricing] = useState<CoursePricingCardInfo>({
    actualPrice: 1499,
    discountedPrice: 999,
    hasDiscount: true,
    courseDiscount: 500,
    sellingPrice: 999,
  });

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [toastNotice, setToastNotice] = useState<{
    type: "info" | "error";
    message: string;
  } | null>(null);

  const [successPayment, setSuccessPayment] = useState<{
    orderId: string;
    paymentId: string;
    programName: string;
    amount: number;
  } | null>(null);

  const [activeTab, setActiveTab] = useState<
    "overview" | "mentorship" | "mockTests" | "mindMaps" | "guarantee" | "faq"
  >("overview");

  // Fetch live pricing from Supabase
  useEffect(() => {
    fetch("/api/courses/pricing")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricing) {
          const key = batch.courseKey.toUpperCase().replace(/-/g, "_");
          if (data.pricing[key]) {
            setPricing(data.pricing[key]);
          }
        }
      })
      .catch((err) => {
        console.warn("[BatchDetailClient Pricing Fetch Error]:", err);
      });
  }, [batch.courseKey]);

  const discountPercent =
    pricing.actualPrice > pricing.sellingPrice
      ? Math.round(((pricing.actualPrice - pricing.sellingPrice) / pricing.actualPrice) * 100)
      : 0;

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window !== "undefined" && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleProceedWithPayment = async (couponCode?: string) => {
    if (isProcessingPayment) return;
    setIsProcessingPayment(true);
    setToastNotice(null);

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setToastNotice({
          type: "error",
          message: "Unable to load Razorpay payment gateway. Please check your internet connection.",
        });
        setIsProcessingPayment(false);
        return;
      }

      // 1. Create order on backend
      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: batch.id,
          couponCode: couponCode || undefined,
        }),
      });

      const orderData = await orderRes.json().catch(() => null);

      if (!orderRes.ok || !orderData?.success) {
        setToastNotice({
          type: "error",
          message: orderData?.error || "Failed to initialize payment order. Please try again.",
        });
        setIsProcessingPayment(false);
        return;
      }

      // Handle 100% Free Coupon directly
      if (orderData.isFree) {
        setCheckoutModalOpen(false);
        setIsProcessingPayment(false);
        setToastNotice({
          type: "info",
          message: orderData.message || "Enrollment activated! Redirecting to student dashboard...",
        });
        setTimeout(() => {
          window.location.href = orderData.redirectUrl || "/student";
        }, 800);
        return;
      }

      if (!orderData.orderId) {
        setToastNotice({
          type: "error",
          message: "Failed to initialize payment order with Razorpay.",
        });
        setIsProcessingPayment(false);
        return;
      }

      const finalAmountInr = orderData.amount / 100;

      // 2. Open official Razorpay modal
      const options = {
        key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "EdgeIIT",
        description: `${batch.name} (₹${finalAmountInr})`,
        image: "/icon.png",
        order_id: orderData.orderId,
        theme: {
          color: "#173F7A",
        },
        modal: {
          ondismiss: () => {
            setIsProcessingPayment(false);
            setToastNotice({
              type: "info",
              message: "Checkout was cancelled. Your card or UPI was not charged.",
            });
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setIsProcessingPayment(false);
          setCheckoutModalOpen(false);

          try {
            const verifyRes = await fetch("/api/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderCreationId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpayOrderId: response.razorpay_order_id,
                razorpaySignature: response.razorpay_signature,
                programId: batch.id,
                programName: batch.name,
                couponCode: couponCode || undefined,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyData.success) {
              setSuccessPayment({
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                programName: batch.name,
                amount: finalAmountInr,
              });
            } else {
              setToastNotice({
                type: "error",
                message:
                  verifyData.error ||
                  "Payment verification pending. Our team will verify and activate your access.",
              });
            }
          } catch (vErr) {
            console.error("Payment verification network error:", vErr);
            setToastNotice({
              type: "error",
              message: "Network error verifying payment. Please contact support@edgeiit.in",
            });
          }
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error("Payment flow error:", err);
      setToastNotice({
        type: "error",
        message: "Payment flow encountered an unexpected error. Please try again.",
      });
      setIsProcessingPayment(false);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

      {/* Physics Wallah Style Top Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#070D18] via-[#0E1F38] to-[#173F7A] p-6 sm:p-10 text-white mb-8 shadow-xl relative overflow-hidden">
        <div className="max-w-3xl relative z-10">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/10 text-emerald-300 border border-emerald-400/30">
              {batch.badge}
            </span>
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-white/10 text-sky-200 border border-sky-400/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{batch.optimizedFor}</span>
            </span>
            <span className="px-3.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40">
              {batch.duration}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-display leading-tight mb-3">
            {batch.name}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-5">
            {batch.tagline}
          </p>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-xs sm:text-sm font-semibold text-slate-200">
            <span className="text-amber-400 font-bold">🎯 Also Covers:</span>
            <span>{batch.otherExams}</span>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Main 2-Column Physics Wallah Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: Scrollable Batch Content (8 cols on lg) */}
        <div className="lg:col-span-8 space-y-10">

          {/* Sub-Navigation Tabs */}
          <div className="sticky top-20 z-20 bg-[#FFFDF9]/95 backdrop-blur-md p-1.5 rounded-2xl border border-[#315C96]/20 shadow-xs flex items-center gap-1 overflow-x-auto scrollbar-none">
            {[
              { id: "overview", label: "Overview", target: "section-overview" },
              { id: "mentorship", label: "1:1 Mentorship", target: "section-mentorship" },
              { id: "mockTests", label: "6 CBT Mock Tests", target: "section-mocktests" },
              { id: "mindMaps", label: "Mind Maps", target: "section-mindmaps" },
              { id: "guarantee", label: "Money-Back Guarantee", target: "section-guarantee" },
              { id: "about", label: "About & Outcomes", target: "section-about" },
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

          {/* SECTION 1: This Batch Includes (Physics Wallah format) */}
          <div
            id="section-overview"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-6 flex items-center gap-2.5">
              <Layers className="w-6 h-6 text-[#315C96]" />
              <span>This Batch Includes</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              <div className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/15 flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#173F7A] mt-0.5 flex-shrink-0" />
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Course Duration
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#173F7A]">
                    {batch.duration}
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
                    {batch.validity}
                  </span>
                </div>
              </div>
            </div>

            {/* Checklist */}
            <div className="space-y-3.5">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold">★</span>
                </div>
                <div className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">100+ Hours 1:1 IITian Mentorship every month:</strong> Personal guidance from top IIT Kharagpur graduates covering study routines, habit audits, and question-selection strategies.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold">★</span>
                </div>
                <div className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">6 Full CBT Mock Tests:</strong> Official EdgeIIT Online Testing Service interface replicating the exact NTA exam screen, marking scheme, question palette, and autosave.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold">★</span>
                </div>
                <div className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">Chapter-Wise High-Yield Mind Maps:</strong> Instant formula retrieval and visual concept maps synchronized with Google Drive in the student portal.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold">★</span>
                </div>
                <div className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">Official IITian Weekly Slot Planner:</strong> Downloadable PDF schedule for 6-8 daily study hours with active habit tracking.
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold">★</span>
                </div>
                <div className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">100% Unconditional Fee Refund Guarantee:</strong> {batch.guarantee.headline}.
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: 1:1 IITian Mentorship & Weekly Schedule */}
          <div
            id="section-mentorship"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-1">
                  1-ON-1 GUIDANCE &amp; ACCOUNTABILITY
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">
                  100+ Hours With An IITian Every Month
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-[#173F7A] border border-blue-200">
                Top IIT Kharagpur Mentors
              </span>
            </div>

            {/* Counsellor Profile Spotlight */}
            <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-r from-[#070D18] to-[#12243F] text-white flex flex-col sm:flex-row items-center gap-6 mb-6">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-sky-400 flex-shrink-0 shadow-lg">
                <Image
                  src="/images/hero-counsellor-authentic.jpg"
                  alt="IIT Kharagpur Student Counsellor"
                  fill
                  className="object-cover object-top"
                />
              </div>
              <div>
                <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wider block mb-1">
                  Academic Mentorship Lead
                </span>
                <h3 className="text-lg sm:text-xl font-bold font-display text-white mb-1">
                  IIT Kharagpur Alumnus &amp; Official Mentor
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3">
                  Wearing authentic IIT Kharagpur polo emblem. You receive direct 1:1 strategy calls, question-selection analysis, and custom study timelines rather than generic recorded lectures.
                </p>
                <div className="flex items-center gap-2 text-xs text-amber-300 font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Personalized 1:1 Weekly Feedback Sessions</span>
                </div>
              </div>
            </div>

            {/* Mentorship Features */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {batch.mentorship.features.map((feat, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/15 flex items-start gap-3"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span className="text-xs sm:text-sm text-[#202124] font-medium leading-snug">
                    {feat}
                  </span>
                </div>
              ))}
            </div>

            {/* Download Weekly Schedule Banner */}
            <div className="p-5 sm:p-6 rounded-2xl bg-emerald-50 border border-emerald-300 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-sm sm:text-base font-extrabold text-emerald-950 flex items-center gap-2">
                  <Download className="w-5 h-5 text-emerald-700" />
                  <span>Download Official IITian Weekly Schedule (PDF)</span>
                </h4>
                <p className="text-xs text-emerald-800 mt-1">
                  Authentic weekly slot planner used by our mentors to structure self-study, mocks, and revision.
                </p>
              </div>
              <a
                href={batch.weeklyPlannerPdf}
                download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
                className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm transition-all shadow-sm flex items-center gap-2 flex-shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </a>
            </div>
          </div>

          {/* SECTION 3: 6 Full CBT Mock Tests & Syllabus Breakdown */}
          <div
            id="section-mocktests"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-1">
                EXACT NTA EXAM ENGINE
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-2">
                6 Full CBT Mock Tests &amp; Syllabus Breakdown
              </h2>
              <p className="text-xs sm:text-sm text-[#202124]/80 leading-relaxed">
                Replicates the exact National Testing Agency CBT exam software. Experience the official question palette, timer, section switching, and instant response autosave.
              </p>
            </div>

            {/* Exam Preview Showcase */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-300 shadow-sm">
                <Image
                  src="/images/cbt-exam-interface-preview.png"
                  alt="EdgeIIT CBT Exam Interface Preview"
                  fill
                  className="object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-black/75 text-[10px] font-bold text-white">
                  Live CBT Question Interface
                </div>
              </div>
              <div className="relative aspect-video rounded-2xl overflow-hidden border border-slate-300 shadow-sm">
                <Image
                  src="/images/cbt-exam-instructions-modal.jpg"
                  alt="EdgeIIT CBT Exam Instructions Modal Preview"
                  fill
                  className="object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded bg-black/75 text-[10px] font-bold text-white">
                  Official NTA Instructions Modal
                </div>
              </div>
            </div>

            {/* 6 Mock Tests Cards */}
            <div className="space-y-4">
              {batch.mockTests.map((t) => (
                <div
                  key={t.testNumber}
                  className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 transition-all hover:border-[#173F7A]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#173F7A] text-white text-xs font-extrabold flex items-center justify-center">
                        #{t.testNumber}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold text-[#173F7A]">
                        {t.title}
                      </h4>
                    </div>
                    <span className="text-[11px] font-extrabold px-3 py-1 rounded-full bg-blue-100 text-[#173F7A] border border-blue-200 w-fit">
                      {t.pattern}
                    </span>
                  </div>

                  <p className="text-xs text-[#202124] font-medium leading-relaxed mb-2">
                    <span className="font-bold text-[#173F7A]">Syllabus Covered: </span>
                    {t.syllabus}
                  </p>

                  <p className="text-xs text-slate-600 italic">
                    Diagnostic Objective: {t.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 4: Chapter-Wise Mind Maps */}
          <div
            id="section-mindmaps"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <div className="mb-6">
              <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-1">
                HIGH-YIELD REVISION
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-2">
                Chapter-Wise High-Yield Mind Maps
              </h2>
              <p className="text-xs sm:text-sm text-[#202124]/80 leading-relaxed">
                Compress 50-page chapters into 1-page visual flowcharts. Instant Google Drive integration with subject filters (Physics, Chemistry, Mathematics, Botany, Zoology) inside your student portal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {batch.mindMaps.subjects.map((sub, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 text-center"
                >
                  <BookOpen className="w-6 h-6 text-[#173F7A] mx-auto mb-2" />
                  <span className="text-xs sm:text-sm font-bold text-[#173F7A] block">
                    {sub}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    All Chapters Included
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              {batch.mindMaps.highlights.map((h, idx) => (
                <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#202124]">
                  <Check className="w-4 h-4 text-emerald-700 mt-0.5 flex-shrink-0" />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 5: 100% Unconditional Money-Back Guarantee */}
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
                  {batch.guarantee.headline}
                </h2>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-amber-900 leading-relaxed font-medium mb-6">
              {batch.guarantee.condition}
            </p>

            <div className="p-4 rounded-2xl bg-white/80 border border-amber-200">
              <span className="text-xs font-bold text-amber-950 uppercase tracking-wider block mb-2">
                Simple &amp; Transparent Claim Criteria:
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

          {/* SECTION 6: About the Program & Learning Outcomes */}
          <div
            id="section-about"
            className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/20 shadow-card scroll-mt-36"
          >
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A] mb-4">
              About the {batch.shortName}
            </h2>
            <div className="space-y-3.5 text-xs sm:text-sm text-[#202124] leading-relaxed mb-8">
              {batch.aboutProgram.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <h3 className="text-base sm:text-lg font-bold font-display text-[#173F7A] mb-3">
              Expected Learning Outcomes:
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {batch.learningOutcomes.map((o, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/15 flex items-start gap-2.5"
                >
                  <Award className="w-4 h-4 text-[#173F7A] mt-0.5 flex-shrink-0" />
                  <span className="text-xs text-[#202124] font-medium leading-snug">
                    {o}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: Sticky Purchase Card (Physics Wallah style) (4 cols on lg) */}
        <div className="lg:col-span-4 sticky top-24 z-10 space-y-4">
          <div className="bg-[#FFFDF9] rounded-3xl overflow-hidden border-2 border-[#173F7A] shadow-2xl p-5 sm:p-6">
            
            {/* Poster Thumbnail */}
            <div className="relative aspect-video rounded-2xl overflow-hidden mb-5 bg-[#070D18] shadow-sm">
              <Image
                src={batch.posterUrl}
                alt={batch.name}
                fill
                className="object-cover"
                priority
              />
            </div>

            {/* Title & Audience */}
            <h3 className="text-lg font-bold font-display text-[#173F7A] mb-1 leading-snug">
              {batch.shortName}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {batch.optimizedFor}
            </p>

            {/* Pricing Box */}
            <div className="p-4 rounded-2xl bg-[#F1E4D2]/70 border border-[#315C96]/25 mb-5">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-[#173F7A]">
                    ₹{pricing.discountedPrice}
                  </span>
                  <span className="text-sm text-slate-400 line-through font-semibold">
                    ₹{pricing.actualPrice}
                  </span>
                </div>
                {discountPercent > 0 && (
                  <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-600 text-white uppercase">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
              <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Coupon discount applicable at checkout
              </span>
            </div>

            {/* Primary Action Button: "Buy Now" */}
            <button
              id={`buy-now-sticky-${batch.id}`}
              onClick={() => {
                setToastNotice(null);
                setCheckoutModalOpen(true);
              }}
              className="w-full py-4 px-6 rounded-2xl font-extrabold text-sm sm:text-base transition-all flex items-center justify-center gap-2.5 bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] shadow-lg hover:shadow-xl group"
            >
              <span>Buy Now — ₹{pricing.sellingPrice}</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1 transition-transform" />
            </button>

            {/* Guarantee Tag */}
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-center">
              <span className="text-[11px] font-bold text-amber-900 block leading-tight">
                🛡️ 100% Refund: {batch.stream === "JEE" ? "Score >97%ile" : "AIR <50,000"} Guarantee
              </span>
            </div>

            {/* Trust Badges */}
            <div className="mt-5 pt-4 border-t border-slate-200 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted Razorpay Live Checkout</span>
              </div>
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
              href="mailto:support@edgeiit.in"
              className="text-xs font-bold text-[#173F7A] hover:underline"
            >
              support@edgeiit.in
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
