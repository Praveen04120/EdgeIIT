"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, Calendar, GraduationCap, Send, Mic, Video, PhoneOff } from "lucide-react";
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-14 items-center">
          
          {/* Left Column: Typography & CTAs (6 cols on lg) */}
          <div className="lg:col-span-6 space-y-4 sm:space-y-6 text-left">
            {/* Eyebrow badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs max-w-full">
              <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse flex-shrink-0" />
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#173F7A]">
                LEARN WITH AN IITIAN, EXCEL LIKE AN IITIAN
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl xl:text-6xl font-extrabold font-display text-[#173F7A] tracking-tight leading-[1.14]">
              EdgeIIT — Crack JEE &amp; NEET with{" "}
              <span className="block mt-0.5 sm:mt-1 text-[#173F7A]">
                IITian Mentors in Your Corner.
              </span>
            </h1>

            {/* Supporting Text */}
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

          {/* Right Column: 3-Panel Visual Composition (Shifted right on laptop viewports to prevent headline overlap) */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end xl:justify-center items-center pt-6 lg:pt-0 lg:translate-x-4 xl:translate-x-6 2xl:translate-x-0">
            
            {/* Paper Airplane Motif with dashed path */}
            <div className="absolute -top-8 sm:-top-12 left-2 sm:left-6 pointer-events-none hidden sm:block z-0">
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

            {/* Main 3-Panel Composition Container - Enlarge for Desktop & Tablet with laptop clearance */}
            <div className="relative w-full max-w-[360px] sm:max-w-[460px] md:max-w-[500px] lg:max-w-[540px] xl:max-w-[600px] 2xl:max-w-[640px] h-[280px] sm:h-[340px] md:h-[370px] lg:h-[400px] xl:h-[430px] flex items-center justify-center">
              
              {/* Soft ambient lighting backdrop */}
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#173F7A]/10 via-[#E5CBA9]/25 to-[#315C96]/10 blur-2xl pointer-events-none" />

              {/* 1. LEFT PANEL: Actual Examination Instructions Modal (Revealed & Enlarged, with laptop clearance) */}
              <div className="absolute -left-4 sm:-left-6 md:-left-8 lg:-left-8 xl:-left-12 2xl:-left-16 top-2 sm:top-4 lg:top-6 w-[52%] sm:w-[54%] lg:w-[55%] aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border-2 sm:border-3 border-white bg-white -rotate-6 sm:-rotate-8 origin-bottom-right z-10 transition-transform duration-300 hover:rotate-0 hover:scale-105 hover:z-30">
                <Image
                  src="/images/cbt-exam-instructions-modal.jpg"
                  alt="EdgeIIT CBT Examination Instructions Modal"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 640px) 180px, (max-width: 1024px) 280px, 350px"
                  priority
                />
              </div>

              {/* 2. RIGHT PANEL: Authentic IITian Counselling Video-Call Interface */}
              <div className="absolute -right-4 sm:-right-6 md:-right-8 lg:-right-8 xl:-right-10 2xl:-right-14 top-1 sm:top-3 lg:top-5 w-[52%] sm:w-[55%] lg:w-[56%] aspect-[16/11] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border-2 sm:border-3 border-white bg-[#0F172A] rotate-6 sm:rotate-8 origin-bottom-left z-10 transition-transform duration-300 hover:rotate-0 hover:scale-105 hover:z-30 flex flex-col">
                
                {/* Top Video-Call Header */}
                <div className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#1E293B]/95 backdrop-blur-xs flex items-center justify-between border-b border-slate-700/60 flex-shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[8px] sm:text-[10px] font-bold text-white tracking-wide truncate">
                      1:1 IITian Mentorship Call
                    </span>
                  </div>
                  <span className="text-[7px] sm:text-[8px] font-bold uppercase tracking-wider text-emerald-300 px-1.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/30 flex-shrink-0">
                    LIVE
                  </span>
                </div>

                {/* Split-Screen Video Tiles: Left: IITian Counsellor, Right: Student Preparing */}
                <div className="flex-1 grid grid-cols-2 gap-1 p-1 sm:p-1.5 bg-[#090D16] min-h-0">
                  {/* Left Tile: IITian Mentor */}
                  <div className="relative rounded-lg sm:rounded-xl overflow-hidden bg-slate-900 border border-slate-700/60 shadow-inner">
                    <Image
                      src="/images/hero-counsellor-authentic.jpg"
                      alt="IITian Mentor in black IIT polo shirt"
                      fill
                      className="object-cover object-top"
                      sizes="(max-width: 640px) 120px, 200px"
                      priority
                    />
                    <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[7px] sm:text-[9px] font-bold text-white flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400 flex-shrink-0" />
                      <span className="truncate">IITian Mentor</span>
                    </div>
                  </div>

                  {/* Right Tile: Student Preparing */}
                  <div className="relative rounded-lg sm:rounded-xl overflow-hidden bg-slate-900 border border-slate-700/60 shadow-inner">
                    <Image
                      src="/images/hero-student-authentic.jpg"
                      alt="Student preparing for exam writing notes"
                      fill
                      className="object-cover object-center"
                      sizes="(max-width: 640px) 120px, 200px"
                      priority
                    />
                    <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/80 backdrop-blur-xs text-[7px] sm:text-[9px] font-bold text-white flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                      <span className="truncate">Student</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Video-Call Decorative Controls */}
                <div className="px-2 py-1 sm:py-1.5 bg-[#0F172A] border-t border-slate-800 flex items-center justify-center gap-2 sm:gap-2.5 flex-shrink-0">
                  <div
                    aria-label="Microphone"
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 shadow-xs"
                  >
                    <Mic className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </div>
                  <div
                    aria-label="Camera"
                    className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 shadow-xs"
                  >
                    <Video className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </div>
                  <div
                    aria-label="End Call"
                    className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-rose-600 border border-rose-500 flex items-center gap-1 text-white shadow-xs"
                  >
                    <PhoneOff className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                    <span className="text-[7px] sm:text-[8px] font-bold tracking-wide">End Call</span>
                  </div>
                </div>

              </div>

              {/* 3. CENTRE PANEL: Large Actual EdgeIIT Examination Interface (Main Focal Point) */}
              <div className="relative w-[76%] sm:w-[78%] lg:w-[80%] aspect-[16/10] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border-3 sm:border-4 border-white bg-[#070D18] z-20 transition-transform duration-300 hover:scale-[1.02]">
                <Image
                  src="/images/cbt-exam-interface-preview.png"
                  alt="Actual EdgeIIT Online Testing Service CBT Examination Interface"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 640px) 300px, (max-width: 1024px) 460px, 540px"
                  priority
                />
              </div>

            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
