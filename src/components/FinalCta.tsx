"use client";

import React from "react";
import { ArrowRight, MessageSquare, Sparkles } from "lucide-react";

interface FinalCtaProps {
  onExplorePrograms: () => void;
  onContactTeam: () => void;
}

export default function FinalCta({ onExplorePrograms, onContactTeam }: FinalCtaProps) {
  return (
    <section className="relative py-24 md:py-32 bg-gradient-to-b from-[#EDF5FD] via-[#F4F9FD] to-white overflow-hidden text-center">
      {/* Decorative background radial glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-score-royal-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Interlocking rings motif (Reference inspired) */}
      <div className="absolute top-8 right-12 hidden lg:block pointer-events-none opacity-30">
        <svg width="120" height="80" viewBox="0 0 120 80" fill="none">
          <circle cx="45" cy="40" r="32" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="75" cy="40" r="32" stroke="#F472B6" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-score-royal-200/60 shadow-xs text-xs font-bold uppercase tracking-wider text-score-navy-900">
          <Sparkles className="w-3.5 h-3.5 text-score-royal-600" />
          <span>START WITH CERTAINTY</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
          Your Preparation Deserves a Clear Plan.
        </h2>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
          Get an IITian mentor in your corner, sharpen your exam readiness with structured test
          series, and organize your revision with chapter-wise mind maps.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={onExplorePrograms}
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-score-navy-900 hover:bg-score-royal-700 text-white font-semibold text-sm sm:text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group"
          >
            <span>Explore Programs</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onContactTeam}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-score-navy-900 font-semibold text-sm sm:text-base transition-all shadow-xs hover:border-score-royal-500 flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4 text-score-royal-600" />
            <span>Contact Our Team</span>
          </button>
        </div>

        <p className="text-xs text-slate-400 pt-3">
          School-coordinated enrollment &middot; Planned at ~₹750 &middot; IITian mentorship included
        </p>
      </div>
    </section>
  );
}
