"use client";

import React from "react";
import Image from "next/image";
import { Lightbulb, Compass, Award, Target, Sparkles } from "lucide-react";
import { MENTOR_PHILOSOPHY } from "@/data/mentors";

export default function MentorExperienceSection() {
  return (
    <section className="py-16 sm:py-20 md:py-24 bg-[#E5CBA9]/40 border-b border-[#315C96]/20 relative overflow-hidden">
      {/* Decorative concentric background aura */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-[#F1E4D2] rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#173F7A]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#173F7A]">
              Mentorship Philosophy
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Why We Believe in IITian Mentorship
          </h2>

          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            Preparing for JEE and NEET requires more than syllabus coverage — it demands tactical
            judgment, backlog triage, and mental resilience. Our mentorship approach is anchored in
            the authentic experience of those who have navigated the same competitive exam journey.
          </p>
        </div>

        {/* Staggered Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 items-start">
          {MENTOR_PHILOSOPHY.map((item, index) => {
            // Apply staggered desktop vertical offset for an authentic, dynamic layout
            const staggerClasses = [
              "lg:translate-y-0",
              "lg:translate-y-6",
              "lg:translate-y-2",
            ][index % 3];

            return (
              <div
                key={item.id}
                className={`bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 flex flex-col justify-between space-y-6 ${staggerClasses} reveal-on-scroll stagger-${
                  index + 1
                }`}
              >
                {/* Header: Circular Mentor Portrait & Category Badge */}
                <div className="flex items-center gap-4">
                  <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden border-2 border-[#315C96] shadow-sm flex-shrink-0 bg-[#E5CBA9]/40">
                    <Image
                      src={item.mentorImage}
                      alt="IIT Delhi Mentor portrait"
                      fill
                      className="object-cover object-top"
                      sizes="64px"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="inline-block text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#173F7A] bg-[#F1E4D2] px-2.5 py-0.5 rounded-full border border-[#315C96]/20">
                      {item.badge}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold font-display text-[#173F7A] leading-snug">
                      {item.title}
                    </h3>
                  </div>
                </div>

                {/* Body Text with Blue-Highlighted Key Phrase */}
                <div className="space-y-3 text-xs sm:text-sm text-[#202124] leading-relaxed">
                  <p className="text-[#202124]/80">
                    {item.principle}
                  </p>
                  <p className="p-3.5 rounded-2xl bg-[#F1E4D2]/70 border border-[#315C96]/15 text-[#202124]">
                    <span className="text-[#173F7A] font-bold block mb-1">
                      {item.highlightText}
                    </span>
                    <span>{item.postText}</span>
                  </p>
                </div>

                {/* Footer Attribution / Label */}
                <div className="pt-2 border-t border-[#315C96]/15 flex items-center justify-between text-xs text-[#202124]/70">
                  <span className="font-semibold text-[#173F7A]">
                    ScoreGrade Mentor Guidance Principle
                  </span>
                  <span className="text-[11px] font-medium text-[#315C96]">
                    IIT Delhi Mentors
                  </span>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
