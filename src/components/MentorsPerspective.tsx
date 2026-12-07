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

      {/* Staggered Review Cards — Alternating compact rectangular cards on mobile; exact approved desktop layout preserved */}
      <div className="space-y-4 sm:space-y-8 max-w-4xl mx-auto">
        {IITIANS_MENTORS.map((mentor, index) => {
          const offsetClass = [
            "md:ml-auto md:mr-6",
            "md:mr-auto md:ml-6",
            "md:mx-auto",
          ][index % 3];

          // Alternating mobile layout: even indices (0, 2) photo on left; odd index (1) photo on right
          const isEven = index % 2 === 0;
          // Neha (1024x1024) & Arun (1024x1024) use natural 1:1 square containers so object-cover fills cleanly with zero empty bands or cropping
          const isSquarePortrait =
            mentor.id === "mentor-neha" ||
            mentor.id === "mentor-arun" ||
            index > 0;

          return (
            <div
              key={mentor.id}
              className={`bg-[#FFFDF9] rounded-2xl sm:rounded-3xl p-3.5 sm:p-7 border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 max-w-2xl ${offsetClass} reveal-on-scroll stagger-${index + 1}`}
            >
              <div
                className={`flex ${
                  isEven ? "flex-row" : "flex-row-reverse"
                } sm:flex-row items-center sm:items-start gap-3 sm:gap-6`}
              >
                {/* Mentor Photo Container + Name Badge */}
                <div className="flex flex-col items-center flex-shrink-0 text-center">
                  <div
                    className={
                      isSquarePortrait
                        ? "relative w-24 h-24 xs:w-28 xs:h-28 sm:w-24 sm:h-24 aspect-square rounded-xl overflow-hidden border-2 border-[#173F7A] shadow-md bg-[#F1E4D2]/30"
                        : "relative w-20 h-24 xs:w-24 xs:h-28 sm:w-20 sm:h-20 rounded-xl sm:rounded-full overflow-hidden border-2 border-[#173F7A] shadow-md bg-[#E5CBA9]/30"
                    }
                  >
                    <Image
                      src={mentor.image}
                      alt={`${mentor.name} — ${mentor.affiliation}`}
                      fill
                      style={{
                        objectPosition:
                          mentor.objectPosition || (isSquarePortrait ? "center center" : "center top"),
                      }}
                      className={isSquarePortrait ? "object-cover" : "object-cover object-top"}
                      sizes="(max-width: 640px) 112px, 96px"
                    />
                  </div>
                  <span className="mt-1.5 sm:mt-2 text-[11px] sm:text-sm font-bold text-[#173F7A] leading-tight">
                    By {mentor.name}
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-semibold text-[#315C96]">
                    {mentor.affiliation}
                  </span>
                </div>

                {/* Mentor Content */}
                <div className="flex-1 min-w-0 text-left">
                  {/* Specialization tag on mobile */}
                  <div className="text-[10px] sm:hidden font-bold uppercase tracking-wider text-[#315C96] mb-1">
                    {mentor.specialization}
                  </div>

                  <p className="text-[11px] xs:text-xs sm:text-sm text-[#202124]/90 leading-relaxed font-normal">
                    &ldquo;{mentor.quote}&rdquo;
                  </p>

                  <div className="mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-[#315C96]/15 flex items-center justify-between text-[10px] sm:text-[11px] text-[#202124]/70">
                    <span className="font-semibold text-[#173F7A] hidden sm:inline">
                      {mentor.specialization}
                    </span>
                    <span className="font-medium text-[#315C96]">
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
          100+ hours with an IITian every month. EdgeIIT provides personalised 1-on-1 mentorship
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
