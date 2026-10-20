"use client";

import React from "react";
import Image from "next/image";
import { ArrowUpRight, CheckCircle2, Monitor, Users, Layers, FileText } from "lucide-react";

interface DetailedFeaturesProps {
  onEnquire: (programName?: string) => void;
}

export default function DetailedFeatures({ onEnquire }: DetailedFeaturesProps) {
  return (
    <section id="detailed-features" className="py-16 sm:py-20 md:py-24 bg-white space-y-16 sm:space-y-24 border-b border-slate-100 overflow-hidden">
      
      {/* ----------------- FEATURE 01: COMPUTER-BASED MOCK TEST SERIES ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Text Left (6 cols) */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6 reveal-on-scroll">
            <div className="inline-flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-score-royal-600">01</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              REAL TEST CONDITIONS
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Exam-Pattern Mock Tests That Build Accuracy & Speed
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              ScoreGrade mock tests simulate authentic CBT exam conditions. Scheduled test windows train your pacing, decision-making, and negative-marking control before the actual exam day.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Scheduled 24-Hour Test Windows</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Available during a designated 24-hour window per test to enforce discipline while accommodating your daily study rhythm.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Full-Syllabus Exam-Pattern Tests</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Simulates full exam patterns for JEE (Physics, Chemistry, Maths) and NEET (Physics, Chemistry, Biology).
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("JEE — Class 12")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline min-h-[44px]"
              >
                <span>Enquire about mock test programs</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/student-exam-focus.jpg"
                  alt="Student taking ScoreGrade computer-based test interface"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">Computer-based assessment environment</span>
                <span className="text-score-royal-600 font-semibold">CBT Exam Rigor</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ----------------- FEATURE 02: GUIDANCE FROM IITIANS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Image Left (6 cols) */}
          <div className="lg:col-span-6 order-2 lg:order-1 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/concept-discussion.jpg"
                  alt="ScoreGrade IITian mentor discussing concepts and strategy with student"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">1-on-1 IITian mentorship framework</span>
                <span className="text-score-royal-600 font-semibold">Firsthand Experience</span>
              </div>
            </div>
          </div>

          {/* Text Right (6 cols) */}
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 sm:space-y-6 reveal-on-scroll">
            <div className="inline-flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-score-royal-600">02</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              FIRSTHAND EXAM PERSPECTIVE
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Guidance From Mentors Who Know the Journey
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              Competitive exam preparation is rarely a straight line. Mentors who cracked JEE and NEET help you overcome hurdles, work systematically through backlogs, and plan your daily study steps.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Personalized Mentoring Sessions</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Interactive strategy and guidance sessions conducted by IITian mentors focused on your target areas.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Continuous Mentorship Access</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Enrolled students can submit questions regarding preparation strategy and topic prioritization anytime.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Mentorship Guidance")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline min-h-[44px]"
              >
                <span>Learn about our IITian mentorship model</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ----------------- FEATURE 03: VISUAL REVISION WITH MIND MAPS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Text Left (6 cols) */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6 reveal-on-scroll">
            <div className="inline-flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-score-royal-600">03</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              RAPID VISUAL REVISION
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Chapter-Wise Mind Maps for Visual Retention
            </h2>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
              High-density subjects like Organic Chemistry and Electrodynamics require quick visual recall. Our mind maps condense multi-step derivations, fundamental equations, and high-yield relationships into interconnected diagrams.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Relational Concept Mapping</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Connects foundational theories with direct exam applications, helping you retain complex pathways.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">High-Speed Pre-Exam Review</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Designed to refresh an entire chapter in under 15 minutes before practice tests and main exams.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Chapter Mind Maps")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline min-h-[44px]"
              >
                <span>Explore visual mind map resources</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/visual-study-notes.jpg"
                  alt="Structured visual chapter revision notes and chemistry mind map"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">Visual chapter concept diagrams</span>
                <span className="text-score-royal-600 font-semibold">Speed Revision</span>
              </div>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
