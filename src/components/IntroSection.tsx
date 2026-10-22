"use client";

import React from "react";
import { Check, Target, Compass, Layers } from "lucide-react";

export default function IntroSection() {
  return (
    <section className="relative py-20 md:py-28 bg-[#FFFDF9] overflow-hidden border-b border-[#315C96]/20">
      {/* Subtle background decoration */}
      <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#E5CBA9]/30 rounded-full blur-3xl pointer-events-none" />

      {/* Interlocking Rings (Reference Motif) */}
      <div className="absolute bottom-6 left-8 hidden lg:block pointer-events-none opacity-30">
        <svg width="100" height="70" viewBox="0 0 100 70" fill="none">
          <circle cx="35" cy="35" r="28" stroke="#315C96" strokeWidth="2.5" />
          <circle cx="65" cy="35" r="28" stroke="#C49E72" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Main Editorial Statement (7 cols) */}
          <div className="lg:col-span-7 space-y-6 reveal-on-scroll reveal-from-left">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              The Preparation Perspective
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Your IITian Mentor Is Your Biggest Advantage.
            </h2>
            <div className="w-16 h-1 bg-[#173F7A] rounded-full" />
            <p className="text-lg sm:text-xl text-[#202124] leading-relaxed font-normal">
              Coaching alone cannot tell you which backlog to tackle first or how to rebuild a
              failing study schedule. ScoreGrade pairs you with IITian mentors who have been
              exactly where you are — and combines that guidance with structured test series and
              visual revision resources to keep your preparation on track.
            </p>
          </div>

          {/* Side Pillar Cards (5 cols) */}
          <div className="lg:col-span-5 space-y-4 reveal-on-scroll reveal-from-right">
            <div className="p-5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 hover:border-[#315C96] transition-all shadow-xs reveal-on-scroll stagger-1">
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-[#173F7A] text-[#FFFDF9] flex-shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#173F7A] text-base">Structured Test Series</h3>
                  <p className="text-xs text-[#202124]/80 mt-1 leading-relaxed">
                    Exam-oriented practice tests with authentic timing discipline and detailed performance analytics.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 hover:border-[#315C96] transition-all shadow-xs reveal-on-scroll stagger-2">
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-[#315C96] text-[#FFFDF9] flex-shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#173F7A] text-base">Visual Learning Resources</h3>
                  <p className="text-xs text-[#202124]/80 mt-1 leading-relaxed">
                    Chapter-wise mind maps organizing complex formulas and multi-step derivations.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 hover:border-[#315C96] transition-all shadow-xs reveal-on-scroll stagger-3">
              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl bg-[#173F7A] text-[#FFFDF9] flex-shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-[#173F7A] text-base">Mentorship from an IITian</h3>
                  <p className="text-xs text-[#202124]/80 mt-1 leading-relaxed">
                    100+ hours with an IITian every month — for backlog prioritization, study planning, and exam mindset.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
