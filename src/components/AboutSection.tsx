"use client";

import React from "react";
import { ShieldCheck, HeartHandshake, Sparkles, BookOpen } from "lucide-react";

export default function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-20 md:py-28 bg-[#F8FAFD] border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Left Column: Brand Story & Mission (7 cols) */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6 reveal-on-scroll">
            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              OUR MISSION & PURPOSE
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Built on Empathy for the Preparation Journey.
            </h2>
            <div className="w-16 h-1 bg-score-royal-600 rounded-full" />
            
            <p className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed font-normal">
              ScoreGrade was created to help students navigate competitive-exam preparation
              through structured practice, visual revision resources, and grounded 1-on-1 mentor guidance.
            </p>

            <p className="text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
              We understand that the hardest part of competitive exam preparation isn&apos;t a lack of
              materials—it is the overwhelming feeling of backlogs, difficult topics, irregular
              routine, and the uncertainty of what to study next.
            </p>

            <p className="text-xs sm:text-sm md:text-base text-slate-600 leading-relaxed">
              ScoreGrade connects these needs through full-syllabus mock assessments, curated
              chapter-wise mind maps, and a student-centered support model led by experienced IITians.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-score-royal-600 flex items-center justify-center mb-2">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-sm text-score-navy-900">Honest & Grounded</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  No artificial rank guarantees or unrealistic score promises. Just structured, measurable progress.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                  <HeartHandshake className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-sm text-score-navy-900">Student-Centered Mentorship</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  1-on-1 guidance from mentors who have cracked JEE & NEET and understand the real challenges.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Key Commitments Card (5 cols) */}
          <div className="lg:col-span-5 reveal-on-scroll stagger-1">
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-score-ice-100 text-score-royal-700 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Our Guiding Principles</span>
              </div>

              <div className="space-y-4">
                <div className="border-l-2 border-score-royal-600 pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-score-navy-950">Structure Over Chaos</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Clear 24-hour test windows and chapter-wise visual maps bring order to an otherwise chaotic preparation schedule.
                  </p>
                </div>

                <div className="border-l-2 border-score-cyan-500 pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-score-navy-950">Human Mentorship</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Mentors who listen to specific backlog struggles and help students plan practical, actionable next steps.
                  </p>
                </div>

                <div className="border-l-2 border-slate-300 pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-score-navy-950">Accessible Excellence</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Planned around an affordable initial pricing model (~₹750) so high-quality mentorship and test series remain accessible to every student.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-600 leading-relaxed">
                ScoreGrade is actively expanding its mentorship network and mock test series for JEE and NEET aspirants across India.
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
