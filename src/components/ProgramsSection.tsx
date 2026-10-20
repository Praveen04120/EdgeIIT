"use client";

import React, { useState } from "react";
import { Check, ArrowRight } from "lucide-react";

interface ProgramsSectionProps {
  onEnquire: (programName: string) => void;
}

export default function ProgramsSection({ onEnquire }: ProgramsSectionProps) {
  const [activeTab, setActiveTab] = useState<"JEE" | "NEET">("JEE");

  // Configurable base price
  const plannedPrice = "₹750";

  const jeePrograms = [
    {
      id: "jee-11",
      name: "JEE — Class 11 Batch",
      audience: "For Class 11 Engineering Aspirants",
      badge: "Foundation & Rigor",
      description:
        "Built for Class 11 students who want to start JEE prep the right way — with IITian guidance on study discipline, strong concept foundations, and regular exam-pattern practice.",
      features: [
        "Structured Mock Test Series aligned to Class 11 syllabus",
        "Unlimited IITian mentorship & academic guidance",
        "Chapter-wise mind maps for Physics, Chemistry & Math",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-blue-200 bg-blue-50/50 text-blue-700",
    },
    {
      id: "jee-12",
      name: "JEE — Class 12 Batch",
      audience: "For Class 12 Board & JEE Aspirants",
      badge: "Boards & JEE Synergy",
      description:
        "Designed for Class 12 students juggling board exams and JEE prep. IITian mentors help you prioritize intelligently and test your readiness across the full syllabus.",
      features: [
        "Structured Mock Test Series covering the complete syllabus",
        "Unlimited IITian mentorship & academic guidance",
        "Chapter-wise mind maps for high-speed revision",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-score-royal-300 bg-score-royal-50 text-score-royal-700 ring-2 ring-score-royal-100",
      isPopular: true,
    },
    {
      id: "jee-dropper",
      name: "JEE — Dropper Batch",
      audience: "For Dedicated Repeat Aspirants",
      badge: "Focused Revision",
      description:
        "Made for droppers who need to eliminate backlogs and sharpen accuracy. Your IITian mentor helps you build a realistic, structured plan to make this attempt count.",
      features: [
        "Structured Mock Test Series with authentic exam rigor",
        "Unlimited IITian mentorship & academic guidance",
        "Complete chapter mind-map visual library",
        "Strategic backlog prioritization with your IITian mentor",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-slate-200 bg-slate-50 text-slate-700",
    },
  ];

  const neetPrograms = [
    {
      id: "neet-11",
      name: "NEET — Class 11 Batch",
      audience: "For Class 11 Medical Aspirants",
      badge: "Concept Retention",
      description:
        "Ideal for Class 11 medical aspirants building a strong NEET foundation. IITian mentors guide you on retention strategies and structured study habits from the very start.",
      features: [
        "Structured Mock Test Series aligned to medical pattern",
        "Unlimited IITian mentorship & academic guidance",
        "Chapter-wise visual mind maps for Biology & Chemistry",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-emerald-200 bg-emerald-50/50 text-emerald-700",
    },
    {
      id: "neet-12",
      name: "NEET — Class 12 Batch",
      audience: "For Class 12 Board & NEET Aspirants",
      badge: "Comprehensive Coverage",
      description:
        "For Class 12 students who need to ace both board exams and NEET. Your IITian mentor ensures you cover high-yield topics and build the accuracy the exam demands.",
      features: [
        "Structured Mock Test Series covering full NCERT syllabus",
        "Unlimited IITian mentorship & academic guidance",
        "Chapter-wise mind maps for high-yield biology & physics",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-teal-300 bg-teal-50 text-teal-800 ring-2 ring-teal-100",
      isPopular: true,
    },
    {
      id: "neet-dropper",
      name: "NEET — Dropper Batch",
      audience: "For Focused Repeat Aspirants",
      badge: "Targeted Mastery",
      description:
        "For repeat medical aspirants who need to eliminate weak areas and practice NCERT-strict full-length tests with expert guidance on time allocation.",
      features: [
        "Structured Mock Test Series with high-yield focus",
        "Unlimited IITian mentorship & academic guidance",
        "Speed revision visual mind maps for NCERT bio & chem",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-slate-200 bg-slate-50 text-slate-700",
    },
  ];

  const currentPrograms = activeTab === "JEE" ? jeePrograms : neetPrograms;

  return (
    <section id="programs" className="py-16 sm:py-20 md:py-28 bg-[#F8FAFD] border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
            SCOREGRADE BATCH PROGRAMS
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-score-navy-950">
            Structured Practice & Mentorship
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed font-normal">
            Select your target exam and category. Every program includes unlimited IITian mentorship,
            structured mock test series, and chapter-wise mind maps.
          </p>

          {/* Exam Switcher Tabs */}
          <div className="pt-4 flex justify-center">
            <div className="bg-slate-200/80 p-1 rounded-full inline-flex items-center shadow-inner">
              <button
                onClick={() => setActiveTab("JEE")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "JEE"
                    ? "bg-score-navy-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                JEE (Engineering)
              </button>
              <button
                onClick={() => setActiveTab("NEET")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "NEET"
                    ? "bg-score-navy-900 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                NEET (Medical)
              </button>
            </div>
          </div>
        </div>

        {/* 3 Cards per Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {currentPrograms.map((prog, index) => (
            <div
              key={prog.id}
              className={`bg-white rounded-3xl p-6 sm:p-8 border transition-all duration-300 flex flex-col justify-between relative shadow-card hover:shadow-xl reveal-on-scroll stagger-${index + 1} ${
                prog.isPopular
                  ? "border-score-royal-400 ring-2 ring-score-royal-100"
                  : "border-slate-200/90 hover:border-slate-300"
              }`}
            >
              {prog.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-score-royal-600 text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
                  Most Popular Choice
                </div>
              )}

              <div>
                {/* Badge */}
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${prog.tagColor}`}
                  >
                    {prog.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Full Program
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 mb-1">
                  {prog.name}
                </h3>
                <p className="text-xs text-score-royal-600 font-semibold mb-3">
                  {prog.audience}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5">
                  {prog.description}
                </p>

                {/* Price tag note */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 mb-6 flex items-baseline justify-between">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Initial Offering</span>
                    <span className="text-lg font-bold text-score-navy-900">{plannedPrice}</span>
                    <span className="text-[11px] text-slate-500 font-normal"> / batch program</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-medium text-right">
                    Direct Enrollment
                  </span>
                </div>

                {/* Feature checklist */}
                <div className="space-y-2 mb-6">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    Included with Enrollment:
                  </span>
                  {prog.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className="text-xs text-slate-700 leading-snug">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Inquiry Action Button */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  onClick={() => onEnquire(prog.name)}
                  className={`w-full py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 min-h-[44px] ${
                    prog.isPopular
                      ? "bg-score-royal-600 hover:bg-score-royal-700 text-white shadow-sm"
                      : "bg-score-navy-900 hover:bg-score-royal-700 text-white"
                  }`}
                >
                  <span>Enquire About This Program</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
