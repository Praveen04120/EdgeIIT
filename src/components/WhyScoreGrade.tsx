"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Target, Layers, Compass, BarChart3 } from "lucide-react";

export default function WhyScoreGrade() {
  const [selectedPillar, setSelectedPillar] = useState(0);

  const pillars = [
    {
      id: "01",
      title: "Mentorship from an IITian",
      subtitle: "Personalised academic guidance from IITian mentors who conquered JEE themselves.",
      detail:
        "This is EdgeIIT's strongest differentiator. Our IITian mentors have experienced the exact emotional and cognitive pressures of JEE/NEET. They help students diagnose study bottlenecks, clear syllabus backlogs with a plan, and walk into exam day with clarity instead of panic.",
      image: "/images/concept-discussion.jpg",
      icon: Compass,
      highlight: "100+ Hours with an IITian / Month",
    },
    {
      id: "02",
      title: "Structured Test Series",
      subtitle: "Exam-pattern mock tests that build accuracy, speed, and real test-day discipline.",
      detail:
        "Rather than endless uncurated question banks, EdgeIIT focuses on high-fidelity full-syllabus tests. Each exam enforces disciplined timing conditions, teaching students time-allocation and negative-marking control under realistic exam constraints.",
      image: "/images/student-exam-focus.jpg",
      icon: Target,
      highlight: "Authentic Exam-Pattern Practice",
    },
    {
      id: "03",
      title: "Visual Revision Resources",
      subtitle: "Chapter-wise mind maps that make high-density JEE/NEET chapters easier to retain.",
      detail:
        "Retaining hundreds of chemical equations, physics laws, and biological pathways requires spatial memory. Our chapter-wise mind maps visually connect core principles to applications, drastically reducing pre-exam revision fatigue.",
      image: "/images/visual-study-notes.jpg",
      icon: Layers,
      highlight: "High-Retention Visual Hierarchies",
    },
    {
      id: "04",
      title: "Continuous Progress Tracking",
      subtitle: "A holistic preparation system that tracks accuracy, weak zones, and study pacing.",
      detail:
        "EdgeIIT tracks performance chapter by chapter across your mock tests. Your IITian mentor uses this diagnostic data to refine your revision strategy, focus on high-yield improvement areas, and ensure steady progress every week.",
      image: "/images/student-study.jpg",
      icon: BarChart3,
      highlight: "Data-Driven Preparation",
    },
  ];

  return (
    <section id="why-edgeiit" className="py-16 sm:py-20 md:py-28 bg-[#F1E4D2]/40 border-b border-[#315C96]/20 overflow-hidden scroll-mt-24">
      <span id="why-scoregrade" className="sr-only" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            THE EDGEIIT DIFFERENCE
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
            Why EdgeIIT?
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            Mentorship from an IITian at the core, backed by structured test practice, visual resources, and continuous progress tracking.
          </p>
        </div>

        {/* Interactive Pillar Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: 4 Numbered Differentiator Selectors (6 cols) */}
          <div className="lg:col-span-6 space-y-3 sm:space-y-4 reveal-on-scroll">
            {pillars.map((item, idx) => {
              const isSelected = selectedPillar === idx;
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedPillar(idx)}
                  className={`p-4 sm:p-5 rounded-2xl cursor-pointer transition-all duration-300 border ${
                    isSelected
                      ? "bg-[#FFFDF9] border-[#315C96] shadow-md ring-2 ring-[#315C96]/20"
                      : "bg-[#FFFDF9]/80 hover:bg-[#FFFDF9] border-[#315C96]/20 hover:border-[#315C96]/50"
                  }`}
                >
                  <div className="flex items-start gap-3.5 sm:gap-4">
                    {/* Number with underline indicator */}
                    <div className="flex-shrink-0">
                      <span
                        className={`text-xl sm:text-2xl font-extrabold font-display block leading-none ${
                          isSelected ? "text-[#173F7A]" : "text-[#202124]/40"
                        }`}
                      >
                        {item.id}
                      </span>
                      <div
                        className={`h-0.5 w-5 sm:w-6 rounded-full mt-1.5 transition-all ${
                          isSelected ? "bg-[#173F7A] w-7 sm:w-8" : "bg-[#315C96]/20"
                        }`}
                      />
                    </div>

                    {/* Text content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base sm:text-lg font-bold text-[#173F7A]">
                          {item.title}
                        </h3>
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 ${
                            isSelected ? "text-[#315C96]" : "text-[#202124]/40"
                          }`}
                        />
                      </div>
                      <p className="text-xs sm:text-sm text-[#202124]/80 mt-1 leading-relaxed">
                        {item.subtitle}
                      </p>

                      {isSelected && (
                        <div className="mt-3 pt-3 border-t border-[#315C96]/15 text-xs text-[#202124]/85 leading-relaxed animate-fadeIn">
                          {item.detail}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Dynamic Preview Card (6 cols) */}
          <div className="lg:col-span-6 reveal-on-scroll stagger-1">
            <div className="bg-[#FFFDF9] rounded-3xl p-5 sm:p-8 shadow-card border border-[#315C96]/25 relative">
              <div className="relative aspect-[4/3] sm:h-[300px] md:h-[340px] w-full rounded-2xl overflow-hidden mb-5 sm:mb-6 bg-[#E5CBA9]/30 border border-[#315C96]/15">
                <Image
                  src={pillars[selectedPillar].image}
                  alt={pillars[selectedPillar].title}
                  fill
                  className="object-cover object-top transition-all duration-500"
                  sizes="(max-width: 1024px) 100vw, 550px"
                />
              </div>

              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#315C96]">
                    Pillar {pillars[selectedPillar].id}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-full bg-[#F1E4D2] text-[#173F7A] border border-[#315C96]/20">
                    {pillars[selectedPillar].highlight}
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A]">
                  {pillars[selectedPillar].title}
                </h3>

                <p className="text-xs sm:text-sm text-[#202124] leading-relaxed">
                  {pillars[selectedPillar].detail}
                </p>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
