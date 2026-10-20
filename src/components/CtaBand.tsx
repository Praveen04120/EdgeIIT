"use client";

import React from "react";
import { ArrowRight, Sparkles, BookOpen } from "lucide-react";

interface CtaBandProps {
  onExplorePrograms: () => void;
}

export default function CtaBand({ onExplorePrograms }: CtaBandProps) {
  return (
    <section className="relative py-16 md:py-20 bg-gradient-to-r from-score-navy-950 via-score-royal-800 to-score-cyan-700 text-white overflow-hidden">
      {/* Decorative background glow & shapes */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-score-cyan-400/10 rounded-full blur-2xl pointer-events-none" />

      {/* Decorative outline circles */}
      <div className="absolute right-12 top-1/2 -translate-y-1/2 hidden lg:block pointer-events-none opacity-20">
        <svg width="180" height="120" viewBox="0 0 180 120" fill="none">
          <circle cx="60" cy="60" r="50" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="120" cy="60" r="50" stroke="#67E8F9" strokeWidth="2" />
        </svg>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold uppercase tracking-wider text-score-cyan-200">
          <Sparkles className="w-3.5 h-3.5 text-score-cyan-300" />
          <span>Structured Path to Success</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display tracking-tight text-white max-w-3xl mx-auto leading-tight">
          Make Your Next Step Count.
        </h2>

        <p className="text-base sm:text-lg text-blue-100 max-w-2xl mx-auto font-normal leading-relaxed">
          Discover a more structured approach to your JEE or NEET preparation with IITian mentorship,
          exam-pattern mock tests, and chapter-wise mind maps.
        </p>

        <div className="pt-2 flex justify-center">
          <button
            onClick={onExplorePrograms}
            className="px-8 py-4 rounded-full bg-white text-score-navy-950 hover:bg-score-cyan-50 font-bold text-base transition-all shadow-xl hover:shadow-2xl flex items-center gap-2.5 group"
          >
            <span>Explore Our Programs</span>
            <ArrowRight className="w-4 h-4 text-score-royal-600 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </section>
  );
}
