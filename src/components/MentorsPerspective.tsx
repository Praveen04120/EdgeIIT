"use client";

import React from "react";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import { IITIANS_MENTORS } from "@/data/mentors";

export default function MentorsPerspective() {
  return (
    <div className="pt-8 border-t border-[#315C96]/15">
      <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3 reveal-on-scroll">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F1E4D2] border border-[#315C96]/20">
          <Sparkles className="w-3.5 h-3.5 text-[#173F7A]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#173F7A]">
            Mentor Reflections
          </span>
        </div>
        <h3 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight">
          Mentor Perspectives: Why Guidance Matters
        </h3>
        <p className="text-xs sm:text-sm md:text-base text-[#202124]/85 leading-relaxed">
          Real reflections from our mentors on what personal coaching and firsthand experience bring to a student&apos;s preparation.
        </p>
      </div>

      {/* Staggered Review Cards — Preserving exact layout, styling, and animations */}
      <div className="space-y-6 sm:space-y-8 max-w-4xl mx-auto">
        {IITIANS_MENTORS.map((mentor, index) => {
          const offsetClass = [
            "md:ml-auto md:mr-6",
            "md:mr-auto md:ml-6",
            "md:mx-auto",
          ][index % 3];

          return (
            <div
              key={mentor.id}
              className={`bg-[#FFFDF9] rounded-3xl p-5 sm:p-7 border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 max-w-2xl ${offsetClass} reveal-on-scroll stagger-${index + 1}`}
            >
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
                {/* Mentor Avatar + Name */}
                <div className="flex flex-col items-center flex-shrink-0 text-center">
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#173F7A] shadow-md bg-[#E5CBA9]/30">
                    <Image
                      src={mentor.image}
                      alt={`${mentor.name} — ${mentor.affiliation}`}
                      fill
                      className="object-cover object-top"
                      sizes="80px"
                    />
                  </div>
                  <span className="mt-2 text-xs sm:text-sm font-bold text-[#173F7A]">
                    By {mentor.name}
                  </span>
                  <span className="text-[10px] font-semibold text-[#315C96]">
                    {mentor.affiliation}
                  </span>
                </div>

                {/* Mentor Quote Content */}
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-xs sm:text-sm text-[#202124]/90 leading-relaxed font-normal">
                    {mentor.quote}
                  </p>
                  <div className="mt-3 pt-3 border-t border-[#315C96]/15 flex items-center justify-center sm:justify-between text-[11px] text-[#202124]/70">
                    <span className="font-semibold text-[#173F7A]">
                      {mentor.specialization}
                    </span>
                    <span className="hidden sm:inline font-medium text-[#315C96]">
                      100+ Hours with an IITian Every Month
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Supporting Clarification with Primary Navigation Link */}
      <div className="mt-8 sm:mt-10 text-center space-y-2 max-w-2xl mx-auto reveal-on-scroll">
        <p className="text-xs text-[#202124]/80">
          100+ hours with an IITian every month. ScoreGrade provides personalised 1-on-1 mentorship
          and strategy guidance, focused entirely on your individual syllabus progress.
        </p>
        <div>
          <a
            href="#programs"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#173F7A] hover:text-[#315C96] underline underline-offset-4 decoration-[#315C96]/40 transition-colors"
          >
            <span>Interested? Explore the Program &rarr;</span>
          </a>
        </div>
      </div>
    </div>
  );
}
