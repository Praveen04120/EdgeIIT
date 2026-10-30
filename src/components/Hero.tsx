"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, Calendar, GraduationCap, Send, BookOpen, Wifi } from "lucide-react";
import { BOOKING_URL } from "@/data/config";

interface HeroProps {
  onExplorePrograms: () => void;
  onTalkToTeam: () => void;
}

export default function Hero({ onExplorePrograms, onTalkToTeam }: HeroProps) {
  const handleBookCounselling = () => {
    if (typeof window !== "undefined") {
      window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section className="relative overflow-hidden pt-20 sm:pt-28 md:pt-36 pb-12 sm:pb-16 md:pb-24 bg-gradient-to-b from-[#E5CBA9]/70 via-[#F1E4D2]/80 to-[#FFFDF9]">
      {/* Decorative background elements matching Sand Beige & Deep Blue */}
      <div className="absolute top-16 right-10 w-80 sm:w-96 h-80 sm:h-96 bg-[#173F7A]/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-40 left-10 w-60 sm:w-72 h-60 sm:h-72 bg-[#E5CBA9]/40 rounded-full blur-2xl pointer-events-none" />

      {/* Decorative Interlocking Pastel Rings (Reference Motif) */}
      <div className="absolute top-24 right-[42%] hidden xl:block pointer-events-none opacity-40">
        <svg width="120" height="80" viewBox="0 0 120 80" fill="none">
          <circle cx="45" cy="40" r="30" stroke="#315C96" strokeWidth="2.5" />
          <circle cx="75" cy="40" r="30" stroke="#C49E72" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
          
          {/* Left Column: Typography & CTAs (7 cols) */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6 text-left">
            {/* Eyebrow badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse" />
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#173F7A]">
                EDGEIIT — JEE & NEET PREPARATION & IITIAN MENTORSHIP
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display text-[#173F7A] tracking-tight leading-[1.14]">
              EdgeIIT — Crack JEE & NEET with{" "}
              <span className="block mt-0.5 sm:mt-1 text-[#173F7A]">
                IITian Mentors in Your Corner.
              </span>
            </h1>

            {/* Supporting Text - Concise & Punchy for Mobile */}
            <p className="text-sm sm:text-base md:text-lg text-[#202124] max-w-2xl leading-relaxed font-normal">
              With EdgeIIT (Edge IIT), get personalised guidance from IITian mentors who conquered the exam. Clear backlogs,
              build steady daily study discipline, and sharpen exam accuracy with structured test series and chapter mind maps.
            </p>

            {/* CTAs - Free Counselling + Explore Programs */}
            <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-4">
              <button
                onClick={handleBookCounselling}
                className="px-6 py-3.5 sm:px-7 sm:py-3.5 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-sm sm:text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group min-h-[46px] border border-[#315C96]"
              >
                <Calendar className="w-4 h-4 text-[#E5CBA9]" />
                <span>Book Free Counselling</span>
                <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onExplorePrograms}
                className="px-5 py-3 sm:px-6 sm:py-3.5 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2]/50 border-2 border-[#315C96]/40 text-[#173F7A] font-bold text-sm sm:text-base transition-all shadow-xs flex items-center justify-center gap-2 min-h-[46px]"
              >
                <span>Explore Our Programs</span>
              </button>
            </div>

            {/* Supporting line */}
            <div className="pt-1 flex items-center gap-2 text-xs sm:text-sm text-[#202124]/75">
              <GraduationCap className="w-4 h-4 text-[#315C96] flex-shrink-0" />
              <span>Personalised 1-on-1 mentorship — not generic coaching lectures.</span>
            </div>
          </div>

          {/* Right Column: Visual Composition with Student & Real Mentor (5 cols) */}
          <div className="lg:col-span-5 relative flex justify-center items-center pt-2 lg:pt-0">
            
            {/* Paper Airplane Motif with dashed path */}
            <div className="absolute -top-6 sm:-top-10 left-4 sm:left-12 pointer-events-none hidden sm:block">
              <svg width="180" height="100" viewBox="0 0 180 100" fill="none" className="overflow-visible">
                <path
                  d="M10,80 Q90,30 150,15"
                  stroke="#315C96"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  strokeOpacity="0.4"
                />
              </svg>
              <div className="absolute right-0 top-0 text-[#173F7A] animate-float-slow">
                <Send className="w-5 h-5 sm:w-6 sm:h-6 rotate-12 fill-[#315C96]/20 text-[#173F7A]" />
              </div>
            </div>

            {/* Main Center Composition - Compact on mobile to keep first screen balanced */}
            <div className="relative w-[240px] h-[240px] sm:w-[340px] sm:h-[340px] md:w-[400px] md:h-[400px]">
              
              {/* Outer decorative ring */}
              <div className="absolute inset-0 rounded-full border-2 border-[#315C96]/30 scale-105 pointer-events-none" />
              
              {/* Main Student Circle Image */}
              <div className="relative w-full h-full rounded-full overflow-hidden shadow-2xl border-4 border-[#FFFDF9] bg-[#E5CBA9]/30">
                <Image
                  src="/images/hero-student.jpg"
                  alt="Student preparing for JEE and NEET with EdgeIIT"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 640px) 240px, (max-width: 1024px) 340px, 400px"
                  priority
                />
              </div>

              {/* Accent Circular Badge: Original Approved Illustrative Portrait */}
              <div className="absolute -top-3 -left-3 sm:-top-5 sm:-left-6 w-24 h-24 sm:w-32 sm:h-32 rounded-full border-4 border-[#FFFDF9] shadow-xl overflow-hidden bg-[#FFFDF9] z-20 group">
                <Image
                  src="/images/hero-mentor.jpg"
                  alt="IITian Mentor guiding student"
                  fill
                  className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  sizes="(max-width: 640px) 96px, 128px"
                />
                <div className="absolute bottom-0 inset-x-0 bg-[#173F7A]/90 backdrop-blur-xs py-0.5 text-center">
                  <span className="text-[8px] sm:text-[10px] font-bold text-[#FFFDF9] tracking-wide block">
                    IITian Mentor
                  </span>
                </div>
              </div>

              {/* Floating Decorative Badge 1: Book icon */}
              <div className="absolute -bottom-2 -left-2 sm:bottom-4 sm:-left-4 bg-[#F1E4D2] border border-[#315C96]/30 p-2 sm:p-3 rounded-2xl shadow-lg z-20 flex items-center justify-center text-[#173F7A] animate-float-slow">
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              {/* Floating Decorative Badge 2: Wi-Fi signal icon */}
              <div className="absolute top-1/2 -right-2 sm:-right-4 -translate-y-1/2 bg-[#FFFDF9] border border-[#315C96]/30 p-2 sm:p-2.5 rounded-2xl shadow-lg z-20 text-[#315C96] animate-pulse-subtle">
                <Wifi className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>

              {/* Subtle Pill Badge: 100+ Hours with an IITian Every Month */}
              <div className="absolute -bottom-3 sm:-bottom-4 right-2 sm:right-6 bg-[#FFFDF9]/95 backdrop-blur-sm border border-[#315C96]/30 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl shadow-lg z-20 flex items-center gap-1.5 sm:gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-[10px] sm:text-xs font-bold text-[#173F7A]">
                  100+ Hours with an IITian / Month
                </span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
