"use client";

import React from "react";
import Image from "next/image";
import { CheckCircle2, Users, Layers, ShieldCheck } from "lucide-react";

export default function DetailedFeatures() {
  return (
    <section id="detailed-features" className="py-16 sm:py-20 md:py-24 bg-[#FFFDF9] space-y-20 sm:space-y-28 border-b border-[#315C96]/20 overflow-hidden scroll-mt-24">
      
      {/* ----------------- FEATURE 01: EXAM-PATTERN MOCK TESTS (LEFT ALIGNED) ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Subtle decorative rings in negative space to the right */}
        <div className="absolute top-1/2 right-4 -translate-y-1/2 pointer-events-none opacity-25 hidden xl:block">
          <svg width="140" height="90" viewBox="0 0 140 90" fill="none">
            <circle cx="50" cy="45" r="35" stroke="#315C96" strokeWidth="2" />
            <circle cx="90" cy="45" r="35" stroke="#C49E72" strokeWidth="2" />
          </svg>
        </div>

        {/* Module container shifted toward the left with intentional negative space on the right */}
        <div className="max-w-5xl mr-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            
            {/* Text Left (7 cols) */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5 reveal-on-scroll reveal-from-left">
              <div className="inline-flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">FEATURE 01</span>
                <div className="h-0.5 w-10 bg-[#315C96] rounded-full" />
              </div>

              <span className="text-[11px] font-bold uppercase tracking-widest text-[#315C96] block">
                REAL CBT EXAM CONDITIONS
              </span>

              <h2 className="text-2xl sm:text-3xl lg:text-3.5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-snug">
                Exam-Pattern Mock Tests That Build Accuracy & Speed
              </h2>

              <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed font-normal">
                ScoreGrade mock tests simulate authentic CBT exam conditions. Scheduled test windows train your pacing, decision-making, and negative-marking control before the actual exam day.
              </p>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">Scheduled 24-Hour Test Windows</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Available during a designated 24-hour window per test to enforce discipline while accommodating your daily study rhythm.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">Full-Syllabus Exam-Pattern Tests</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Simulates full exam patterns for JEE (Physics, Chemistry, Maths) and NEET (Physics, Chemistry, Biology).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Image Right (5 cols) */}
            <div className="lg:col-span-5 reveal-on-scroll reveal-from-right stagger-1">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30 max-w-md mx-auto lg:max-w-none">
                <div className="relative h-[220px] sm:h-[280px] md:h-[320px] w-full">
                  <Image
                    src="/images/student-exam-focus.jpg"
                    alt="Student taking ScoreGrade computer-based test interface"
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 450px"
                  />
                </div>
                <div className="p-3 sm:p-3.5 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                  <span className="font-semibold text-[#173F7A]">CBT Assessment Interface</span>
                  <span className="text-[#315C96] font-bold">Exam Rigor</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ----------------- FEATURE 02: MENTORSHIP FROM AN IITIAN (RIGHT ALIGNED) ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Subtle decorative rings in negative space to the left */}
        <div className="absolute top-1/2 left-4 -translate-y-1/2 pointer-events-none opacity-25 hidden xl:block">
          <svg width="140" height="90" viewBox="0 0 140 90" fill="none">
            <circle cx="50" cy="45" r="35" stroke="#C49E72" strokeWidth="2" />
            <circle cx="90" cy="45" r="35" stroke="#315C96" strokeWidth="2" />
          </svg>
        </div>

        {/* Module container shifted toward the right with intentional negative space on the left */}
        <div className="max-w-5xl ml-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            
            {/* Image Left (5 cols on desktop, order-2 on mobile) */}
            <div className="lg:col-span-5 order-2 lg:order-1 reveal-on-scroll reveal-from-left stagger-1">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30 max-w-md mx-auto lg:max-w-none">
                <div className="relative h-[220px] sm:h-[280px] md:h-[320px] w-full">
                  <Image
                    src="/images/concept-discussion.jpg"
                    alt="ScoreGrade IITian mentor discussing concepts and strategy with student"
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 450px"
                  />
                </div>
                <div className="p-3 sm:p-3.5 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                  <span className="font-semibold text-[#173F7A]">100+ Hours with an IITian</span>
                  <span className="text-[#315C96] font-bold">Every Month</span>
                </div>
              </div>
            </div>

            {/* Text Right (7 cols on desktop, order-1 on mobile) */}
            <div className="lg:col-span-7 order-1 lg:order-2 space-y-4 sm:space-y-5 reveal-on-scroll reveal-from-right">
              <div className="inline-flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">FEATURE 02</span>
                <div className="h-0.5 w-10 bg-[#315C96] rounded-full" />
              </div>

              <span className="text-[11px] font-bold uppercase tracking-widest text-[#315C96] block">
                FIRSTHAND EXAM PERSPECTIVE
              </span>

              <h2 className="text-2xl sm:text-3xl lg:text-3.5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-snug">
                Mentorship from an IITian
              </h2>

              <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed font-normal">
                Get access to 100+ hours of mentorship from an IITian every month, helping you understand concepts, improve your preparation strategy, and identify areas for improvement.
              </p>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">Personalized Mentoring Sessions</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Interactive strategy and guidance sessions conducted by IITian mentors focused on your target improvement areas.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">Continuous Mentorship Access</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Enrolled students can submit questions regarding backlog clearing, subject prioritization, and test analysis anytime.
                    </p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ----------------- FEATURE 03: CHAPTER-WISE MIND MAPS (LEFT ALIGNED) ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Subtle decorative rings in negative space to the right */}
        <div className="absolute top-1/2 right-4 -translate-y-1/2 pointer-events-none opacity-25 hidden xl:block">
          <svg width="140" height="90" viewBox="0 0 140 90" fill="none">
            <circle cx="50" cy="45" r="35" stroke="#315C96" strokeWidth="2" />
            <circle cx="90" cy="45" r="35" stroke="#C49E72" strokeWidth="2" />
          </svg>
        </div>

        {/* Module container shifted toward the left matching Feature 1 scale */}
        <div className="max-w-5xl mr-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            
            {/* Text Left (7 cols) */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-5 reveal-on-scroll reveal-from-left">
              <div className="inline-flex items-center gap-2">
                <span className="text-xl sm:text-2xl font-extrabold font-display text-[#173F7A]">FEATURE 03</span>
                <div className="h-0.5 w-10 bg-[#315C96] rounded-full" />
              </div>

              <span className="text-[11px] font-bold uppercase tracking-widest text-[#315C96] block">
                RAPID VISUAL REVISION
              </span>

              <h2 className="text-2xl sm:text-3xl lg:text-3.5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-snug">
                Chapter-Wise Mind Maps for Visual Retention
              </h2>

              <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed font-normal">
                High-density subjects like Organic Chemistry and Electrodynamics require quick visual recall. Our mind maps condense multi-step derivations, fundamental equations, and high-yield relationships into interconnected diagrams.
              </p>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">Relational Concept Mapping</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Connects foundational theories with direct exam applications, helping you retain complex pathways.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <div className="p-1 rounded-md bg-[#F1E4D2] text-[#173F7A] mt-0.5 flex-shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[#173F7A]">High-Speed Pre-Exam Review</h4>
                    <p className="text-xs text-[#202124]/80 leading-relaxed mt-0.5">
                      Designed to refresh an entire chapter in under 15 minutes before practice tests and main exams.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Image Right (5 cols) */}
            <div className="lg:col-span-5 reveal-on-scroll reveal-from-right stagger-1">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-card border border-[#315C96]/20 bg-[#F1E4D2]/30 max-w-md mx-auto lg:max-w-none">
                <div className="relative h-[220px] sm:h-[280px] md:h-[320px] w-full">
                  <Image
                    src="/images/visual-study-notes.jpg"
                    alt="Structured visual chapter revision notes and chemistry mind map"
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 450px"
                  />
                </div>
                <div className="p-3 sm:p-3.5 bg-[#FFFDF9] border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/80">
                  <span className="font-semibold text-[#173F7A]">Visual Concept Diagrams</span>
                  <span className="text-[#315C96] font-bold">Speed Revision</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>

    </section>
  );
}
