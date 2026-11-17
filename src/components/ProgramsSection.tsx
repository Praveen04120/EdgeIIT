"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, Check, ShieldCheck } from "lucide-react";
import { ALL_BATCHES, BatchDetail } from "@/lib/batchData";

interface ProgramsSectionProps {
  onBuyNow?: (programId: string, programName: string, pricing?: CoursePricingCardInfo) => void;
  purchasingProgramId?: string | null;
  activeExam?: "JEE" | "NEET";
  onTabChange?: (tab: "JEE" | "NEET") => void;
  initialPosters?: Record<string, { posterUrl: string; fit: "cover" | "contain"; position?: string; updatedAt?: string }>;
}

interface CoursePricingCardInfo {
  actualPrice: number;
  discountedPrice: number;
  hasDiscount: boolean;
  courseDiscount: number;
  sellingPrice: number;
}

export default function ProgramsSection({
  activeExam,
  onTabChange,
  initialPosters,
}: ProgramsSectionProps) {
  const [internalTab, setInternalTab] = useState<"JEE" | "NEET">("JEE");
  const activeTab = activeExam || internalTab;
  const [highlightedBatch, setHighlightedBatch] = useState<string | null>(null);
  const [pricingMap, setPricingMap] = useState<Record<string, CoursePricingCardInfo>>({});
  const [postersMap, setPostersMap] = useState<Record<string, { posterUrl: string; fit: "cover" | "contain"; position?: string; updatedAt?: string }>>(
    initialPosters || {}
  );

  const handleTabSwitch = (tab: "JEE" | "NEET") => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  useEffect(() => {
    // Only fetch dynamic posters on client if not already provided via SSR
    if (!initialPosters || Object.keys(initialPosters).length === 0) {
      fetch("/api/batches/posters")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.posters) {
            setPostersMap(data.posters);
          }
        })
        .catch((err) => {
          console.warn("[ProgramsSection Posters Fetch Error]:", err);
        });
    }

    // Passive pricing check
    fetch("/api/courses/pricing")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricing) {
          setPricingMap(data.pricing);
        }
      })
      .catch((err) => {
        console.warn("[ProgramsSection Pricing Fetch Error]:", err);
      });
  }, [initialPosters]);

  const getPricingForProgram = (courseKey: string): CoursePricingCardInfo => {
    const key = courseKey.toUpperCase().replace(/-/g, "_");
    return (
      pricingMap[key] || {
        actualPrice: 1499,
        discountedPrice: 999,
        hasDiscount: true,
        courseDiscount: 500,
        sellingPrice: 999,
      }
    );
  };

  useEffect(() => {
    const handleUrlOrEvent = (targetExam?: "JEE" | "NEET", targetBatch?: string) => {
      let exam = targetExam;
      let batch = targetBatch;

      if (!exam && typeof window !== "undefined") {
        const hash = window.location.hash.toLowerCase();
        const search = window.location.search.toLowerCase();

        if (hash.includes("neet") || search.includes("neet")) {
          exam = "NEET";
        } else if (hash.includes("jee") || search.includes("jee")) {
          exam = "JEE";
        }

        if (hash.includes("dropper")) {
          batch = exam === "NEET" ? "neet-dropper" : "jee-dropper";
        } else if (hash.includes("11")) {
          batch = exam === "NEET" ? "neet-11" : "jee-11";
        } else if (hash.includes("12")) {
          batch = exam === "NEET" ? "neet-12" : "jee-12";
        }
      }

      if (exam) {
        handleTabSwitch(exam);
      }

      if (batch) {
        setHighlightedBatch(batch);
        setTimeout(() => {
          const el = document.getElementById(batch);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 150);
      }
    };

    handleUrlOrEvent();

    const onHashChange = () => handleUrlOrEvent();
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);

    const onSelectProgram = (e: Event) => {
      const customEvent = e as CustomEvent<{ exam?: "JEE" | "NEET"; batchId?: string }>;
      if (customEvent.detail) {
        handleUrlOrEvent(customEvent.detail.exam, customEvent.detail.batchId);
      }
    };
    window.addEventListener("scoregrade:select-program", onSelectProgram);
    window.addEventListener("edgeiit:select-program", onSelectProgram);

    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
      window.removeEventListener("scoregrade:select-program", onSelectProgram);
      window.removeEventListener("edgeiit:select-program", onSelectProgram);
    };
  }, []);

  const currentBatches = ALL_BATCHES.filter((b) => b.stream === activeTab);

  return (
    <section id="programs" className="py-16 sm:py-20 md:py-28 bg-[#F1E4D2] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block">
            EDGEIIT BATCH PROGRAMS
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
            Structured Practice &amp; Mentorship Batches
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            Select your target exam and class. Every batch includes 100+ hours with an IITian every month,
            6 official CBT mock tests, chapter-wise mind maps, and a 100% money-back guarantee.
          </p>

          {/* Exam Switcher Tabs */}
          <div className="pt-4 flex justify-center">
            <div className="bg-[#FFFDF9] p-1.5 rounded-full inline-flex items-center border border-[#315C96]/30 shadow-xs">
              <button
                onClick={() => handleTabSwitch("JEE")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "JEE"
                    ? "bg-[#173F7A] text-[#FFFDF9] shadow-sm"
                    : "text-[#202124]/75 hover:text-[#173F7A]"
                }`}
              >
                JEE (Engineering)
              </button>
              <button
                onClick={() => handleTabSwitch("NEET")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "NEET"
                    ? "bg-[#173F7A] text-[#FFFDF9] shadow-sm"
                    : "text-[#202124]/75 hover:text-[#173F7A]"
                }`}
              >
                NEET (Medical)
              </button>
            </div>
          </div>
        </div>

        {/* 3 Cards per Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {currentBatches.map((batch: BatchDetail, index: number) => {
            const pricing = getPricingForProgram(batch.courseKey);
            const discountPercent =
              pricing.actualPrice > pricing.sellingPrice
                ? Math.round(((pricing.actualPrice - pricing.sellingPrice) / pricing.actualPrice) * 100)
                : 0;

            return (
              <div
                id={batch.id}
                key={batch.id}
                className={`bg-[#FFFDF9] rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col justify-between relative shadow-card hover:shadow-xl reveal-on-scroll stagger-${
                  index + 1
                } scroll-mt-32 ${
                  highlightedBatch === batch.id
                    ? "border-[#173F7A] ring-4 ring-[#173F7A]/30 scale-[1.01]"
                    : batch.isPopular
                    ? "border-[#315C96] ring-2 ring-[#315C96]/20"
                    : "border-[#315C96]/25 hover:border-[#315C96]/60"
                }`}
              >
                {batch.isPopular && (
                  <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-[#173F7A] text-[#FFFDF9] text-[10px] font-bold uppercase tracking-wider shadow-md border border-[#315C96]/40">
                    Most Popular Choice
                  </div>
                )}

                <div>
                  {/* Batch Poster Image Header */}
                  {(() => {
                    const customPoster = postersMap[batch.id] || postersMap[batch.courseKey] || postersMap[batch.batchUuid];
                    const versionToken = customPoster?.updatedAt ? new Date(customPoster.updatedAt).getTime() : "";
                    const activePosterUrl = customPoster?.posterUrl
                      ? (versionToken ? `${customPoster.posterUrl}?v=${versionToken}` : customPoster.posterUrl)
                      : batch.posterUrl;
                    const activePosterFit = customPoster?.fit === "contain" ? "object-contain" : "object-cover";

                    return (
                      <Link
                        href={`/batches/${batch.id}`}
                        className="block relative aspect-video w-full bg-[#070D18] overflow-hidden group cursor-pointer"
                      >
                        <Image
                          src={activePosterUrl}
                          alt={batch.name}
                          width={640}
                          height={360}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                          priority={index < 2}
                          className={`w-full h-full ${activePosterFit} transition-transform duration-500 group-hover:scale-105`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            View Detailed Curriculum &amp; Schedule <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    );
                  })()}

                  <div className="p-5 sm:p-6 pb-2">
                    {/* Badges Header with batch-specific "Optimized for..." line */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#315C96]/25 bg-[#F1E4D2] text-[#173F7A]">
                        {batch.badge}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20 shadow-2xs">
                        <Sparkles className="w-3 h-3 text-[#315C96]" />
                        <span>{batch.optimizedFor}</span>
                      </span>
                    </div>

                    <Link href={`/batches/${batch.id}`} className="block group">
                      <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mb-1 group-hover:text-[#315C96] transition-colors">
                        {batch.shortName}
                      </h3>
                    </Link>
                    <p className="text-xs text-[#315C96] font-semibold mb-2">
                      {batch.audience}
                    </p>

                    {/* Additional Exams Pill */}
                    <div className="px-3 py-1.5 rounded-lg bg-slate-100/90 border border-slate-200 text-[11px] font-medium text-slate-700 mb-4">
                      <span className="font-bold text-[#173F7A]">Also covers: </span>
                      {batch.otherExams}
                    </div>

                    {/* Price Section */}
                    <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-4 flex items-center justify-between">
                      <div className="flex items-baseline gap-2.5">
                        {pricing.hasDiscount ? (
                          <>
                            <span className="text-2xl sm:text-3xl font-extrabold text-[#173F7A] leading-none">
                              ₹{pricing.discountedPrice}
                            </span>
                            <span className="text-sm text-[#202124]/50 line-through font-semibold">
                              ₹{pricing.actualPrice}
                            </span>
                          </>
                        ) : (
                          <span className="text-2xl sm:text-3xl font-extrabold text-[#173F7A] leading-none">
                            ₹{pricing.actualPrice}
                          </span>
                        )}
                      </div>
                      {discountPercent > 0 && (
                        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-600 text-white uppercase tracking-wider shadow-xs">
                          {discountPercent}% OFF
                        </span>
                      )}
                    </div>

                    {/* Feature checklist */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <span className="text-xs text-[#202124] font-medium">
                          <strong>100+ Hours</strong> 1:1 IITian Mentorship every month
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <span className="text-xs text-[#202124] font-medium">
                          <strong>6 Full CBT Mock Tests</strong> (Official NTA interface)
                        </span>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <span className="text-xs text-[#202124] font-medium">
                          <strong>Chapter-Wise Mind Maps</strong> with Google Drive sync
                        </span>
                      </div>
                    </div>

                    {/* Guarantee banner */}
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center gap-2 mb-4">
                      <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-amber-900 leading-snug">
                        {batch.guarantee.headline}
                      </span>
                    </div>

                    {/* Expiry info */}
                    <div className="pt-2 border-t border-[#315C96]/15 flex items-center justify-between text-xs text-slate-600 mb-4">
                      <span className="text-slate-500 font-medium">Validity:</span>
                      <span className="text-[#173F7A] font-bold">{batch.expiryLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Explore Program CTA Button (Links to /batches/[batchId]) */}
                <div className="p-5 sm:p-6 pt-0">
                  <Link
                    id={`explore-${batch.id}`}
                    href={`/batches/${batch.id}`}
                    prefetch={true}
                    className="w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 min-h-[44px] bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] shadow-sm hover:shadow group text-center"
                  >
                    <span>Explore Program</span>
                    <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1.5 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom catalogue link */}
        <div className="mt-12 text-center">
          <Link
            href="/batches"
            prefetch={true}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#173F7A] hover:text-[#315C96] underline underline-offset-4"
          >
            <span>View Complete Batch Directory &amp; Course Syllabus</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </div>
    </section>
  );
}
