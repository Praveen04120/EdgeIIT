"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ChevronDown, Check, ArrowRight } from "lucide-react";

export default function FeaturePreviews() {
  const [activeFeature, setActiveFeature] = useState<number | null>(0); // First item open by default

  const features = [
    {
      id: "01",
      tag: "FEATURE 01",
      title: "IITian Mentorship",
      shortDesc: "Get guidance from IITian mentors who have cracked the same exam — on backlogs, study plans, and exam mindset.",
      fullDetails:
        "Most students know what to study. The harder question is what to study first, and why. ScoreGrade's IITian mentors have navigated the exact pressures of JEE and NEET prep and provide direct, no-fluff guidance: which chapters to clear first, how to structure study time around daily classes and routines, and how to approach exam day with composure.",
      bullets: [
        "Backlog prioritization from someone who cracked the exam",
        "Personalized study plans, not generic timetables",
        "Exam-day mindset coaching from IITian mentors",
      ],
      image: "/images/mentor-session.jpg",
      alt: "IITian Mentor guiding student",
    },
    {
      id: "02",
      tag: "FEATURE 02",
      title: "Structured Test Series",
      shortDesc: "Practice with exam-pattern mock tests designed to build accuracy, speed, and real test-day discipline.",
      fullDetails:
        "Regular, full-syllabus mock tests are the most effective way to measure where you actually stand. ScoreGrade's practice tests replicate authentic exam timing discipline and provide detailed section-wise analytics to show exactly where to improve.",
      bullets: [
        "Exam-oriented full-syllabus mock tests",
        "Authentic timing discipline and test conditions",
        "Detailed chapter & time-allocation performance review",
      ],
      image: "/images/mock-test-preview.jpg",
      alt: "Structured Mock Test interface preview",
    },
    {
      id: "03",
      tag: "FEATURE 03",
      title: "Chapter-Wise Mind Maps",
      shortDesc: "Revise faster and retain more with visual resources built for high-density JEE and NEET chapters.",
      fullDetails:
        "High-density subjects like Organic Chemistry and Electrodynamics require quick visual recall. Our curated chapter-wise mind maps condense multi-step derivations, fundamental equations, and high-yield relationships into clear, interconnected diagrams.",
      bullets: [
        "Visual concept hierarchies for Physics, Chemistry & Biology/Maths",
        "Built for high-speed pre-exam revision",
        "Core formulas and key relationships clearly demarcated",
      ],
      image: "/images/mind-map-preview.jpg",
      alt: "Chapter-wise revision mind map graphic",
    },
  ];

  const toggleFeature = (index: number) => {
    setActiveFeature(activeFeature === index ? null : index);
  };

  return (
    <section className="relative py-20 md:py-24 bg-[#F8FAFD] border-b border-slate-200/80 overflow-hidden">
      {/* Decorative pastel interlocking rings (Reference motif from screenshot 3) */}
      <div className="absolute top-12 right-6 sm:right-12 pointer-events-none opacity-40">
        <svg width="140" height="90" viewBox="0 0 140 90" fill="none">
          <circle cx="50" cy="45" r="35" stroke="#F472B6" strokeWidth="3" />
          <circle cx="90" cy="45" r="35" stroke="#38BDF8" strokeWidth="3" />
        </svg>
      </div>

      <div className="absolute bottom-10 left-6 pointer-events-none opacity-30 hidden md:block">
        <svg width="100" height="80" viewBox="0 0 100 80" fill="none">
          <circle cx="35" cy="40" r="30" stroke="#38BDF8" strokeWidth="2.5" />
          <circle cx="65" cy="40" r="30" stroke="#F472B6" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header (Inspired by screenshot 3 intro text) */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
            Core Learning Components
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-score-navy-950">
            Mentorship, Tests, and Visual Resources — All Together
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            ScoreGrade combines IITian mentorship, structured exam-pattern practice, and visual
            revision resources so you can build clarity and confidence for JEE & NEET.
          </p>
        </div>

        {/* Feature Accordion Cards (Faithful to Screenshot 3 layout) */}
        <div className="space-y-4">
          {features.map((feat, index) => {
            const isOpen = activeFeature === index;
            return (
              <div
                key={feat.id}
                className={`bg-white rounded-2xl border transition-all duration-300 overflow-hidden shadow-xs reveal-on-scroll stagger-${index + 1} ${
                  isOpen
                    ? "border-score-royal-300 shadow-md ring-2 ring-score-royal-100"
                    : "border-slate-200/80 hover:border-slate-300 hover:shadow"
                }`}
              >
                {/* Accordion Header Button */}
                <button
                  type="button"
                  onClick={() => toggleFeature(index)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between text-left gap-4 focus:outline-none"
                  aria-expanded={isOpen}
                  id={`feature-header-${feat.id}`}
                >
                  <div className="flex items-center gap-4 sm:gap-6 flex-1 min-w-0">
                    {/* Thumbnail Image */}
                    <div className="relative w-20 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100 border border-slate-100">
                      <Image
                        src={feat.image}
                        alt={feat.alt}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 80px, 112px"
                      />
                    </div>

                    {/* Text Details */}
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-score-royal-600 block mb-0.5">
                        {feat.tag}
                      </span>
                      <h3 className="text-base sm:text-lg font-bold text-score-navy-950 truncate">
                        {feat.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-1 sm:line-clamp-2">
                        {feat.shortDesc}
                      </p>
                    </div>
                  </div>

                  {/* Expand / Collapse Icon */}
                  <div
                    className={`p-2 rounded-full transition-transform duration-300 flex-shrink-0 ${
                      isOpen
                        ? "rotate-180 bg-score-royal-50 text-score-royal-600"
                        : "bg-slate-50 text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </button>

                {/* Accordion Expandable Content */}
                {isOpen && (
                  <div
                    className="px-5 pb-6 pt-1 border-t border-slate-100 bg-[#FAFCFF] animate-fadeIn"
                    role="region"
                    aria-labelledby={`feature-header-${feat.id}`}
                  >
                    <div className="mt-3 space-y-4">
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {feat.fullDetails}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                        {feat.bullets.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-start gap-2 shadow-xs"
                          >
                            <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span className="text-xs font-medium text-slate-800 leading-snug">
                              {b}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex justify-end">
                        <a
                          href="#detailed-features"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-score-royal-600 hover:text-score-royal-700 hover:underline"
                        >
                          <span>Explore detailed overview below</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
