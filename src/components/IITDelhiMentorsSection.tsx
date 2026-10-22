"use client";

import React from "react";
import Image from "next/image";
import { GraduationCap, ArrowRight, ShieldCheck, CheckCircle2, Calendar } from "lucide-react";
import { IIT_DELHI_MENTORS } from "@/data/mentors";
import { BOOKING_URL } from "@/data/config";

interface IITDelhiMentorsSectionProps {
  onOpenInquiry?: (program?: string) => void;
}

export default function IITDelhiMentorsSection({ onOpenInquiry }: IITDelhiMentorsSectionProps) {
  const handleBookCounselling = () => {
    if (typeof window !== "undefined") {
      window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section
      id="iit-mentors"
      className="py-16 sm:py-20 md:py-24 bg-[#F1E4D2] border-b border-[#315C96]/20 relative overflow-hidden"
    >
      {/* Decorative background subtle tint */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#173F7A]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#E5CBA9]/50 rounded-full blur-2xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <GraduationCap className="w-4 h-4 text-[#173F7A]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#173F7A]">
              IIT Delhi Mentorship
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Learn from IIT Delhi Mentors
          </h2>

          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            Get personalised academic guidance, preparation strategies and mentorship from IIT Delhi
            mentors as you work towards your JEE or NEET goals.
          </p>

          {/* Critical business model distinction badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFDF9]/90 border border-[#315C96]/25 text-xs text-[#202124] shadow-xs mt-1">
            <ShieldCheck className="w-4 h-4 text-[#315C96] flex-shrink-0" />
            <span className="font-medium text-left sm:text-center">
              <strong>Personalised 1-on-1 Mentorship:</strong> ScoreGrade provides individual academic
              mentorship and study strategy, not mass classroom coaching or conventional institute lectures.
            </span>
          </div>
        </div>

        {/* Mentor Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {IIT_DELHI_MENTORS.map((mentor, index) => (
            <div
              key={mentor.id}
              className={`bg-[#FFFDF9] rounded-3xl border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group reveal-on-scroll stagger-${
                index + 1
              }`}
            >
              {/* Mentor Image Container - Responsive, NO cropping of faces */}
              <div className="relative w-full aspect-[4/4.5] sm:aspect-[4/4.2] bg-[#E5CBA9]/30 overflow-hidden border-b border-[#315C96]/15">
                <Image
                  src={mentor.image}
                  alt={`${mentor.name} — ${mentor.affiliation}`}
                  fill
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-102"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                />

                {/* Verified Affiliation Badge */}
                <div className="absolute top-3 left-3 bg-[#173F7A]/95 backdrop-blur-xs text-[#FFFDF9] px-3 py-1 rounded-full text-xs font-bold tracking-wide flex items-center gap-1.5 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>{mentor.affiliation}</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#315C96]">
                      {mentor.specialization}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A]">
                    {mentor.name}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#202124]/90 leading-relaxed">
                    {mentor.description}
                  </p>
                </div>

                {/* Key Guidance Areas */}
                <div className="space-y-2 pt-2 border-t border-[#315C96]/15">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]/80 block">
                    Core Guidance Focus
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {mentor.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="inline-flex items-center gap-1 text-[11px] font-medium bg-[#F1E4D2] text-[#173F7A] px-2.5 py-1 rounded-lg border border-[#315C96]/20"
                      >
                        <CheckCircle2 className="w-3 h-3 text-[#315C96]" />
                        <span>{area}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* CTA Button */}
                <div className="pt-2">
                  <button
                    onClick={handleBookCounselling}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-xs sm:text-sm transition-all shadow-sm hover:shadow flex items-center justify-center gap-2 group/btn min-h-[42px]"
                  >
                    <Calendar className="w-4 h-4 text-[#E5CBA9]" />
                    <span>Book Free Counselling</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Supporting Note */}
        <div className="mt-10 sm:mt-12 text-center text-xs text-[#202124]/80 max-w-2xl mx-auto">
          Every enrolled student is paired with a dedicated IIT Delhi mentor who reviews their chapter-level
          mock test diagnostics, resolves study planning bottlenecks, and conducts regular guidance sessions.
        </div>
      </div>
    </section>
  );
}
