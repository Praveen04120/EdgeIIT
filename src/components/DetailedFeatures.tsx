"use client";

import React from "react";
import Image from "next/image";
import { Clock, CheckCircle2, Users, FileText, ArrowUpRight } from "lucide-react";

interface DetailedFeaturesProps {
  onEnquire: (programName: string) => void;
}

export default function DetailedFeatures({ onEnquire }: DetailedFeaturesProps) {
  return (
    <section id="detailed-features" className="py-20 md:py-28 bg-white space-y-24 md:space-y-32">
      
      {/* ----------------- FEATURE 01: STRUCTURED MOCK TESTS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Text Left (6 cols) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2">
              <span className="text-3xl font-extrabold font-display text-score-royal-600">01</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              AUTHENTIC ASSESSMENT ENVIRONMENT
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Structured Mock Tests Organized Around Your Program
            </h2>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              ScoreGrade's programs are structured around each batch — Class 11, Class 12, or
              Dropper — for both JEE and NEET. Rather than arbitrary question sets, tests are
              designed to assess syllabus milestones with realistic examination conditions.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">24-Hour Availability Window</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Each full-syllabus test opens for a disciplined 24-hour window, instilling time commitment without schedule rigidity.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Full-Syllabus Exam-Pattern Tests</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Designed to simulate complete exam patterns for JEE (Physics, Chemistry, Maths) and NEET (Physics, Chemistry, Biology).
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("JEE — Class 12")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline"
              >
                <span>Enquire about mock test programs</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[320px] sm:h-[400px] w-full">
                <Image
                  src="/images/mock-test-preview.jpg"
                  alt="ScoreGrade computer-based test interface preview"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">Illustrative test interface preview</span>
                <span className="text-score-royal-600 font-semibold">24-Hour Scheduled Window</span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ----------------- FEATURE 02: GUIDANCE FROM IITIAN MENTORS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Image Left (6 cols) */}
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[320px] sm:h-[400px] w-full">
                <Image
                  src="/images/mentor-session.jpg"
                  alt="Mentor guiding student on preparation plan and backlog management"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">School & portal mentorship framework</span>
                <span className="text-score-royal-600 font-semibold">Firsthand Experience</span>
              </div>
            </div>
          </div>

          {/* Text Right (6 cols) */}
          <div className="lg:col-span-6 order-1 lg:order-2 space-y-6">
            <div className="inline-flex items-center gap-2">
              <span className="text-3xl font-extrabold font-display text-score-royal-600">02</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              PERSPECTIVE THAT UNDERSTANDS THE CHALLENGE
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Guidance From Mentors Who Know the Journey
            </h2>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              Competitive exam preparation is rarely a straight line. Mentors with firsthand JEE preparation
              experience help students understand preparation hurdles, work systematically through backlogs,
              maintain study consistency, and plan their next academic steps.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Scheduled School Mentoring Sessions</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Interactive strategy and guidance workshops conducted in coordination with affiliated partner schools.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-1 rounded bg-score-royal-50 text-score-royal-600 mt-1">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-score-navy-900">Student Portal Mentorship Requests</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Enrolled students can submit questions regarding preparation strategy and topic prioritization through the portal.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Mentorship Guidance")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline"
              >
                <span>Learn about our school mentorship model</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* ----------------- FEATURE 03: VISUAL REVISION WITH MIND MAPS ----------------- */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Text Left (6 cols) */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2">
              <span className="text-3xl font-extrabold font-display text-score-royal-600">03</span>
              <div className="h-0.5 w-12 bg-score-royal-600 rounded-full" />
            </div>

            <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
              HIGH-RETENTION VISUAL ARCHITECTURE
            </span>

            <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950 tracking-tight leading-tight">
              Visual Revision With Chapter-Wise Mind Maps
            </h2>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              When revisitation time is limited, reading through hundreds of textbook pages causes cognitive fatigue.
              Chapter-wise visual mind maps organize core concepts, formula interrelationships, and reaction pathways
              so students can revise more systematically.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <h5 className="font-bold text-xs uppercase tracking-wider text-score-navy-900">Structured Nodes</h5>
                <p className="text-xs text-slate-500 mt-1">Hierarchical concept mapping from fundamentals to complex applications.</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <h5 className="font-bold text-xs uppercase tracking-wider text-score-navy-900">Rapid Recall</h5>
                <p className="text-xs text-slate-500 mt-1">Ideal for pre-test 15-minute concept refreshes and formula retention.</p>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => onEnquire("Chapter-Wise Mind Maps")}
                className="inline-flex items-center gap-2 text-sm font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline"
              >
                <span>Request sample mind map preview</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Image Right (6 cols) */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-slate-200/80 bg-slate-50">
              <div className="relative h-[320px] sm:h-[400px] w-full">
                <Image
                  src="/images/mind-map-preview.jpg"
                  alt="Visual revision mind map for science topics"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 600px"
                />
              </div>
              <div className="p-4 bg-white/95 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium text-slate-700">Organized chapter concepts</span>
                <span className="text-score-royal-600 font-semibold">Included in All Batches</span>
              </div>
            </div>
          </div>

        </div>
      </div>

    </section>
  );
}
