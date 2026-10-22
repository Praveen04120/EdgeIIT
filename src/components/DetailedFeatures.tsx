"use client";

import React from "react";
import Image from "next/image";
import { ArrowUpRight, CheckCircle2, Monitor, Users, Layers, FileText } from "lucide-react";

interface DetailedFeaturesProps {
  onEnquire: (programName?: string) => void;
}

export default function DetailedFeatures({ onEnquire }: DetailedFeaturesProps) {
  return (
    <section id="detailed-features" className="py-16 sm:py-20 md:py-24 bg-[#FFFDF9] space-y-16 sm:space-y-24 border-b border-[#315C96]/20 overflow-hidden">
      
      {/* ----------------- FEATURE 01: COMPUTER-BASED MOCK TEST SERIES ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Text Left (6 cols) */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6 reveal-on-scroll">
            <div className="inline-flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">01</span>
              <div className="h-0.5 w-12 bg-[#315C96] rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              REAL TEST CONDITIONS
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Exam-Pattern Mock Tests That Build Accuracy & Speed
            </h2>

            <p className="text-sm sm:text-base text-[#202124] leading-relaxed font-normal">
              ScoreGrade mock tests simulate authentic CBT exam conditions. Scheduled test windows train your pacing, decision-making, and negative-marking control before the actual exam day.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">Scheduled 24-Hour Test Windows</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Available during a designated 24-hour window per test to enforce discipline while accommodating your daily study rhythm.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">Full-Syllabus Exam-Pattern Tests</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Simulates full exam patterns for JEE (Physics, Chemistry, Maths) and NEET (Physics, Chemistry, Biology).
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("JEE — Class 12")}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#173F7A] hover:text-[#315C96] hover:underline min-h-[44px]"
              >
                <span>Enquire about mock test programs</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/student-exam-focus.jpg"
                  alt="Student taking ScoreGrade computer-based test interface"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                <span className="font-semibold text-[#173F7A]">Computer-based assessment environment</span>
                <span className="text-[#315C96] font-bold">CBT Exam Rigor</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ----------------- FEATURE 02: GUIDANCE FROM IIT DELHI MENTORS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Image Left (6 cols) */}
          <div className="lg:col-span-6 order-2 lg:order-1 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/concept-discussion.jpg"
                  alt="ScoreGrade IIT Delhi mentor discussing concepts and strategy with student"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                <span className="font-semibold text-[#173F7A]">1-on-1 IIT Delhi mentorship framework</span>
                <span className="text-[#315C96] font-bold">Firsthand Experience</span>
              </div>
            </div>
          </div>

          {/* Text Right (6 cols) */}
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-4 sm:space-y-6 reveal-on-scroll">
            <div className="inline-flex items-center gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">02</span>
              <div className="h-0.5 w-12 bg-[#315C96] rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              FIRSTHAND EXAM PERSPECTIVE
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Guidance From IIT Delhi Mentors Who Know the Journey
            </h2>

            <p className="text-sm sm:text-base text-[#202124] leading-relaxed font-normal">
              Competitive exam preparation is rarely a straight line. Mentors from IIT Delhi who cracked JEE help you overcome hurdles, work systematically through backlogs, and plan your daily study steps.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">Personalized Mentoring Sessions</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Interactive strategy and guidance sessions conducted by IIT Delhi mentors focused on your target areas.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">Continuous Mentorship Access</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Enrolled students can submit questions regarding preparation strategy and topic prioritization anytime.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Mentorship Guidance")}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#173F7A] hover:text-[#315C96] hover:underline min-h-[44px]"
              >
                <span>Learn about our IIT Delhi mentorship model</span>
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
              <span className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">03</span>
              <div className="h-0.5 w-12 bg-[#315C96] rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              RAPID VISUAL REVISION
            </span>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Chapter-Wise Mind Maps for Visual Retention
            </h2>

            <p className="text-sm sm:text-base text-[#202124] leading-relaxed font-normal">
              High-density subjects like Organic Chemistry and Electrodynamics require quick visual recall. Our mind maps condense multi-step derivations, fundamental equations, and high-yield relationships into interconnected diagrams.
            </p>

            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">Relational Concept Mapping</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Connects foundational theories with direct exam applications, helping you retain complex pathways.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-[#F1E4D2] text-[#173F7A] mt-1 flex-shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#173F7A]">High-Speed Pre-Exam Review</h4>
                  <p className="text-xs text-[#202124]/80 leading-relaxed">
                    Designed to refresh an entire chapter in under 15 minutes before practice tests and main exams.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Chapter Mind Maps")}
                className="inline-flex items-center gap-2 text-sm font-bold text-[#173F7A] hover:text-[#315C96] hover:underline min-h-[44px]"
              >
                <span>Explore visual mind map resources</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6 reveal-on-scroll stagger-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30">
              <div className="relative h-[260px] sm:h-[360px] md:h-[400px] w-full">
                <Image
                  src="/images/visual-study-notes.jpg"
                  alt="Structured visual chapter revision notes and chemistry mind map"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                <span className="font-semibold text-[#173F7A]">Visual chapter concept diagrams</span>
                <span className="text-[#315C96] font-bold">Speed Revision</span>
              </div>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
