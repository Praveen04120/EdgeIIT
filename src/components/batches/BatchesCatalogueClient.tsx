"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, Check, ShieldCheck, Search, Filter } from "lucide-react";
import { ALL_BATCHES, BatchDetail } from "@/lib/batchData";
import { useLiveCoursePricing, CoursePricingCardInfo } from "@/lib/livePricingSync";
import ScrollObserver from "@/components/ScrollObserver";

interface BatchesCatalogueClientProps {
  initialPosters?: Record<string, { posterUrl: string; fit: "cover" | "contain"; position?: string; updatedAt?: string }>;
  initialPricing?: Record<string, CoursePricingCardInfo>;
}

export default function BatchesCatalogueClient({ initialPosters, initialPricing }: BatchesCatalogueClientProps = {}) {
  const [streamFilter, setStreamFilter] = useState<"ALL" | "JEE" | "NEET">("ALL");
  const [classFilter, setClassFilter] = useState<"ALL" | "Class 11" | "Class 12" | "Dropper">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const { getPricingForProgram } = useLiveCoursePricing(initialPricing);
  const [postersMap, setPostersMap] = useState<Record<string, { posterUrl: string; fit: "cover" | "contain"; position?: string; updatedAt?: string }>>(
    initialPosters || {}
  );

  useEffect(() => {
    // Only fetch posters on client if not already provided via SSR
    if (!initialPosters || Object.keys(initialPosters).length === 0) {
      fetch("/api/batches/posters")
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.posters) {
            setPostersMap(data.posters);
          }
        })
        .catch((err) => {
          console.warn("[BatchesCatalogue Posters Fetch Error]:", err);
        });
    }
  }, [initialPosters]);

  const filteredBatches = ALL_BATCHES.filter((b) => {
    if (streamFilter !== "ALL" && b.stream !== streamFilter) return false;
    if (classFilter !== "ALL" && !b.classLevel.includes(classFilter)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match =
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.otherExams.toLowerCase().includes(q) ||
        b.targetYear.includes(q) ||
        b.stream.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <ScrollObserver />
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 reveal-on-scroll">
        <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block mb-2">
          OFFICIAL EDGEIIT BATCH DIRECTORY
        </span>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] mb-4">
          All Target JEE &amp; NEET Batches
        </h1>
        <p className="text-sm sm:text-base text-[#202124]/80 leading-relaxed">
          Select your target milestone below. Every batch includes 100+ hours with an IITian every month,
          9 Fixed Mock Tests + 20 AITS Weekly Mock Tests (29 total NTA-pattern CBT tests), high-yield chapter mind maps, and a 100% money-back guarantee.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#F1E4D2]/60 border border-[#315C96]/20 rounded-2xl p-4 sm:p-6 mb-10 shadow-xs">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Stream tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#173F7A] flex items-center gap-1.5 mr-2">
              <Filter className="w-3.5 h-3.5" /> Exam:
            </span>
            {(["ALL", "JEE", "NEET"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStreamFilter(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  streamFilter === tab
                    ? "bg-[#173F7A] text-white shadow-xs"
                    : "bg-[#FFFDF9] text-[#202124] border border-[#315C96]/20 hover:border-[#173F7A]"
                }`}
              >
                {tab === "ALL" ? "All Exams" : tab === "JEE" ? "JEE (Engineering)" : "NEET (Medical)"}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-auto md:min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search batches, 2027, 2028..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#FFFDF9] border border-[#315C96]/25 text-xs text-[#202124] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
            />
          </div>
        </div>

        {/* Class level sub-filters */}
        <div className="flex items-center gap-2 flex-wrap mt-3 pt-3 border-t border-[#315C96]/15">
          <span className="text-xs font-semibold text-slate-600 mr-2">Class Level:</span>
          {(["ALL", "Class 11", "Class 12", "Dropper"] as const).map((c) => (
            <button
              key={c}
              onClick={() => setClassFilter(c)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                classFilter === c
                  ? "bg-[#315C96] text-white"
                  : "bg-white/80 text-slate-700 border border-slate-200 hover:bg-white"
              }`}
            >
              {c === "ALL" ? "All Classes" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Batches Grid */}
      {filteredBatches.length === 0 ? (
        <div className="text-center py-16 bg-[#FFFDF9] rounded-2xl border border-slate-200">
          <p className="text-slate-500 text-sm font-medium">
            No batches match your selected criteria. Try adjusting your filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {filteredBatches.map((batch, index) => {
            const pricing = getPricingForProgram(batch.courseKey);
            const discountPercent =
              pricing && pricing.actualPrice > pricing.sellingPrice
                ? Math.round(((pricing.actualPrice - pricing.sellingPrice) / pricing.actualPrice) * 100)
                : 0;

            return (
              <div
                key={batch.id}
                className={`bg-[#FFFDF9] rounded-3xl overflow-hidden border border-[#315C96]/25 hover:border-[#315C96]/60 transition-all duration-300 flex flex-col justify-between shadow-card hover:shadow-xl relative reveal-on-scroll stagger-${(index % 3) + 1}`}
              >
                {batch.isPopular && (
                  <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-[#173F7A] text-[#FFFDF9] text-[10px] font-bold uppercase tracking-wider shadow-md border border-[#315C96]/40">
                    Most Popular Choice
                  </div>
                )}

                <div>
                  {/* Poster */}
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
                            View Curriculum &amp; Schedule <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </Link>
                    );
                  })()}

                  <div className="p-5 sm:p-6 pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#315C96]/25 bg-[#F1E4D2] text-[#173F7A]">
                        {batch.badge}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
                        <Sparkles className="w-3 h-3 text-[#315C96]" />
                        <span>{batch.optimizedFor}</span>
                      </span>
                    </div>

                    <Link href={`/batches/${batch.id}`} prefetch={true} className="block group">
                      <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mb-1 group-hover:text-[#315C96] transition-colors">
                        {batch.shortName}
                      </h2>
                    </Link>
                    <p className="text-xs text-[#315C96] font-semibold mb-2">
                      {batch.audience}
                    </p>

                    <div className="px-3 py-1.5 rounded-lg bg-slate-100/90 border border-slate-200 text-[11px] font-medium text-slate-700 mb-4">
                      <span className="font-bold text-[#173F7A]">Also covers: </span>
                      {batch.otherExams}
                    </div>

                    {/* Price Section */}
                    <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-4 flex items-center justify-between min-h-[54px]">
                      {pricing ? (
                        <>
                          <div className="flex items-baseline gap-2.5">
                            {pricing.hasDiscount ? (
                              <>
                                <span className="text-2xl sm:text-3xl font-extrabold text-[#173F7A] leading-none">
                                  ₹{pricing.discountedPrice}
                                </span>
                                <span className="text-sm text-slate-600 line-through font-semibold">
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
                            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-700 text-white uppercase tracking-wider">
                              {discountPercent}% OFF
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="flex items-center justify-between w-full">
                          <div className="h-7 w-28 rounded-lg bg-[#315C96]/15 animate-pulse" />
                          <div className="h-5 w-16 rounded-full bg-[#315C96]/15 animate-pulse" />
                        </div>
                      )}
                    </div>

                    {/* Feature list */}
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
                          <strong>9 Fixed + 20 AITS Mock Tests</strong> (29 Total NTA Tests)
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

                    {/* Guarantee */}
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-center gap-2 mb-4">
                      <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
                      <span className="text-[11px] font-bold text-amber-900 leading-snug">
                        {batch.guarantee.headline}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#315C96]/15 flex items-center justify-between text-xs text-slate-600 mb-4">
                      <span className="text-slate-500 font-medium">Validity:</span>
                      <span className="text-[#173F7A] font-bold">{batch.expiryLabel}</span>
                    </div>
                  </div>
                </div>

                {/* Explore Program CTA */}
                <div className="p-5 sm:p-6 pt-0">
                  <Link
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
      )}
    </div>
  );
}

