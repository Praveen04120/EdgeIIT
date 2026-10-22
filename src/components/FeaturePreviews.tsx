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
      title: "IIT Delhi Mentorship",
      shortDesc: "Get personalised guidance from IIT Delhi mentors on backlogs, study plans, and exam mindset.",
      fullDetails:
        "Most students know what to study. The harder question is what to study first, and why. ScoreGrade's IIT Delhi mentors have navigated the exact pressures of JEE and NEET prep and provide direct, no-fluff guidance: which chapters to clear first, how to structure study time around daily classes and routines, and how to approach exam day with composure.",
      bullets: [
        "Backlog prioritization from someone who cracked the exam",
        "Personalized study plans, not generic timetables",
        "Exam-day mindset coaching from IIT Delhi mentors",
      ],
      image: "/images/mentors/mentor-2.jpg",
      alt: "IIT Delhi Mentor guiding student",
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
    <section className="relative py-20 md:py-24 bg-[#F1E4D2]/40 border-b border-[#315C96]/20 overflow-hidden">
      {/* Decorative pastel interlocking rings */}
      <div className="absolute top-12 right-6 sm:right-12 pointer-events-none opacity-40">
        <svg width="140" height="90" viewBox="0 0 140 90" fill="none">
          <circle cx="50" cy="45" r="35" stroke="#315C96" strokeWidth="2.5" />
          <circle cx="90" cy="45" r="35" stroke="#C49E72" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="absolute bottom-10 left-6 pointer-events-none opacity-30 hidden md:block">
        <svg width="100" height="80" viewBox="0 0 100 80" fill="none">
          <circle cx="35" cy="40" r="30" stroke="#315C96" strokeWidth="2" />
          <circle cx="65" cy="40" r="30" stroke="#C49E72" strokeWidth="2" />
        </svg>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            Core Learning Components
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            Mentorship, Tests, and Visual Resources — All Together
          </h2>
          <p className="text-sm sm:text-base text-[#202124] leading-relaxed">
            ScoreGrade combines IIT Delhi mentorship, structured exam-pattern practice, and visual
            revision resources so you can build clarity and confidence for JEE & NEET.
          </p>
        </div>

        {/* Feature Accordion Cards */}
        <div className="space-y-4">
          {features.map((feat, index) => {
            const isOpen = activeFeature === index;
            return (
              <div
                key={feat.id}
                className={`bg-[#FFFDF9] rounded-2xl border transition-all duration-300 overflow-hidden shadow-xs reveal-on-scroll stagger-${index + 1} ${
                  isOpen
                    ? "border-[#315C96] shadow-md ring-2 ring-[#315C96]/20"
                    : "border-[#315C96]/20 hover:border-[#315C96]/50 hover:shadow"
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
                    <div className="relative w-20 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden flex-shrink-0 bg-[#E5CBA9]/30 border border-[#315C96]/20">
                      <Image
                        src={feat.image}
                        alt={feat.alt}
                        fill
                        className="object-cover object-top"
                        sizes="(max-width: 640px) 80px, 112px"
                      />
                    </div>

                    {/* Text Details */}
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#315C96] block mb-0.5">
                        {feat.tag}
                      </span>
                      <h3 className="text-base sm:text-lg font-bold text-[#173F7A] truncate">
                        {feat.title}
                      </h3>
                      <p className="text-xs text-[#202124]/75 mt-1 line-clamp-1 sm:line-clamp-2">
                        {feat.shortDesc}
                      </p>
                    </div>
                  </div>

                  {/* Expand / Collapse Icon */}
                  <div
                    className={`p-2 rounded-full transition-transform duration-300 flex-shrink-0 ${
                      isOpen
                        ? "rotate-180 bg-[#173F7A] text-[#FFFDF9]"
                        : "bg-[#F1E4D2] text-[#173F7A] hover:bg-[#E5CBA9]"
                    }`}
                  >
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </button>

                {/* Accordion Expandable Content */}
                {isOpen && (
                  <div
                    className="px-5 pb-6 pt-1 border-t border-[#315C96]/15 bg-[#F1E4D2]/25 animate-fadeIn"
                    role="region"
                    aria-labelledby={`feature-header-${feat.id}`}
                  >
                    <div className="mt-3 space-y-4">
                      <p className="text-sm text-[#202124] leading-relaxed">
                        {feat.fullDetails}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                        {feat.bullets.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            className="bg-[#FFFDF9] p-3 rounded-xl border border-[#315C96]/20 flex items-start gap-2 shadow-xs"
                          >
                            <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span className="text-xs font-medium text-[#202124] leading-snug">
                              {b}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex justify-end">
                        <a
                          href="#detailed-features"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F7A] hover:text-[#315C96] hover:underline"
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
