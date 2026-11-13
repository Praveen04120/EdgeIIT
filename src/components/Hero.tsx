"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, Calendar, GraduationCap, Send, BookOpen, Wifi } from "lucide-react";
import { BOOKING_URL } from "@/data/config";

interface HeroProps {
  onExplorePrograms: () => void;
}

export default function Hero({ onExplorePrograms }: HeroProps) {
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
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs max-w-full">
              <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse flex-shrink-0" />
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#173F7A]">
                LEARN WITH AN IITIAN, EXCEL LIKE AN IITIAN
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
              With EdgeIIT, get personalised guidance from IITian mentors who conquered the exam. Clear backlogs,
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

          {/* Right Column: Visual Composition with Authentic IITian Mentor, Student & CBT Exam (5 cols) */}
          <div className="lg:col-span-5 relative flex justify-center items-center pt-4 lg:pt-0">
            
            {/* Paper Airplane Motif with dashed path */}
            <div className="absolute -top-8 sm:-top-12 left-2 sm:left-8 pointer-events-none hidden sm:block z-0">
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

            {/* Main Composition Canvas: Canva-Style Academic Promotional Composite */}
            <div className="relative w-full max-w-[340px] sm:max-w-[420px] lg:max-w-[440px] aspect-[4/5] flex items-center justify-center">
              
              {/* Outer decorative ambient glows */}
              <div className="absolute -inset-3 rounded-[2.5rem] bg-gradient-to-tr from-[#173F7A]/10 via-[#E5CBA9]/30 to-[#315C96]/10 blur-xl pointer-events-none" />
              <div className="absolute inset-0 rounded-[2rem] border-2 border-[#315C96]/20 pointer-events-none" />

              {/* 1. PRIMARY CENTRAL VISUAL: Authentic IITian Counsellor */}
              <div className="relative w-[78%] h-[82%] rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-[#173F7A]/5 z-10">
                <Image
                  src="/images/hero-counsellor-authentic.jpg"
                  alt="Authentic EdgeIIT IITian Mentor in institutional black polo shirt"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 640px) 260px, (max-width: 1024px) 330px, 350px"
                  priority
                />
                
                {/* Counsellor Identity Pill Badge */}
                <div className="absolute bottom-2.5 inset-x-2.5 sm:bottom-3 sm:inset-x-3 bg-[#173F7A]/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 shadow-lg text-center flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
                  <span className="text-[11px] sm:text-xs font-bold text-white tracking-wide truncate">
                    IITian Counsellor & Mentor
                  </span>
                </div>
              </div>

              {/* 2. SECONDARY VISUAL (Top-Left): Authentic Student Preparing */}
              <div className="absolute -top-3 -left-3 sm:-top-5 sm:-left-5 w-[42%] aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border-3 border-white bg-white z-20 group transition-transform duration-300 hover:scale-105">
                <Image
                  src="/images/hero-student-authentic.jpg"
                  alt="Authentic student preparing for competitive examinations with books"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 640px) 130px, 170px"
                  priority
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent py-0.5 px-1.5 text-center">
                  <span className="text-[8px] sm:text-[9px] font-bold text-white tracking-wider block">
                    Real JEE/NEET Aspirant
                  </span>
                </div>
              </div>

              {/* 3. SUPPORTING VISUAL (Bottom-Right): Actual EdgeIIT CBT Examination Screen */}
              <div className="absolute -bottom-3 -right-3 sm:-bottom-5 sm:-right-5 w-[58%] aspect-[16/10] rounded-2xl overflow-hidden shadow-2xl border-3 border-white bg-white z-20 group transition-transform duration-300 hover:scale-105">
                <Image
                  src="/images/cbt-exam-interface-preview.png"
                  alt="Actual EdgeIIT Computer Based Test examination interface showing live question palette and timer"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 640px) 180px, 240px"
                  priority
                />
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#173F7A]/95 via-[#173F7A]/80 to-transparent py-1 px-2 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    <span className="text-[8px] sm:text-[9px] font-bold text-white uppercase tracking-wider">
                      Live CBT Test Interface
                    </span>
                  </div>
                  <span className="text-[8px] text-[#E5CBA9] font-mono font-bold">NTA-Style</span>
                </div>
              </div>

              {/* 4. FLOATING BADGE (Top-Right): 100+ Hours Mentorship */}
              <div className="absolute top-4 -right-2 sm:top-6 sm:-right-4 bg-white/95 backdrop-blur-md border border-[#315C96]/30 px-3 py-1.5 rounded-xl shadow-lg z-20 flex items-center gap-1.5 text-[#173F7A] animate-float-slow">
                <GraduationCap className="w-3.5 h-3.5 text-[#315C96] flex-shrink-0" />
                <span className="text-[10px] sm:text-xs font-bold whitespace-nowrap">
                  100+ Hrs / Month
                </span>
              </div>

              {/* 5. FLOATING BADGE (Bottom-Left): Chapter-wise Mind Maps */}
              <div className="absolute bottom-12 -left-2 sm:bottom-14 sm:-left-4 bg-[#FFFDF9]/95 backdrop-blur-md border border-[#315C96]/30 p-2 sm:p-2.5 rounded-xl shadow-lg z-20 flex items-center gap-1.5 text-[#173F7A]">
                <BookOpen className="w-3.5 h-3.5 text-[#315C96] flex-shrink-0" />
                <span className="text-[9px] sm:text-[10px] font-bold hidden sm:inline">Chapter Mind Maps</span>
              </div>

            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
