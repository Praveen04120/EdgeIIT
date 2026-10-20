"use client";

import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";

interface CtaBandProps {
  onExplorePrograms: () => void;
}

export default function CtaBand({ onExplorePrograms }: CtaBandProps) {
  return (
    <section className="relative py-16 md:py-20 bg-gradient-to-br from-slate-50 via-score-royal-50/70 to-score-cyan-50/50 border-y border-slate-200/80 text-slate-800 overflow-hidden">
      {/* Decorative background glow & shapes */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-score-royal-200/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-score-cyan-200/20 rounded-full blur-2xl pointer-events-none" />

      {/* Decorative outline circles */}
      <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden lg:block pointer-events-none opacity-30">
        <svg width="180" height="120" viewBox="0 0 180 120" fill="none">
          <circle cx="60" cy="60" r="50" stroke="#0284C7" strokeWidth="2" strokeDasharray="6 6" />
          <circle cx="120" cy="60" r="50" stroke="#0369A1" strokeWidth="2" />
        </svg>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-score-royal-200 shadow-xs text-xs font-bold uppercase tracking-wider text-score-royal-700">
          <Sparkles className="w-3.5 h-3.5 text-score-royal-600" />
          <span>Structured Path to Success</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display tracking-tight text-score-navy-950 max-w-3xl mx-auto leading-tight">
          Make Your Next Step Count.
        </h2>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
          Discover a more structured approach to your JEE or NEET preparation with IITian mentorship,
          exam-pattern mock tests, and chapter-wise mind maps.
        </p>

        <div className="pt-2 flex justify-center">
          <button
            onClick={onExplorePrograms}
            className="px-8 py-4 rounded-full bg-score-royal-600 text-white hover:bg-score-royal-700 font-bold text-base transition-all shadow-md hover:shadow-lg flex items-center gap-2.5 group"
          >
            <span>Explore Our Programs</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </section>
  );
}
