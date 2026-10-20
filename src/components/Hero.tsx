"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, MessageSquare, BookOpen, Wifi, Send, GraduationCap } from "lucide-react";

interface HeroProps {
  onExplorePrograms: () => void;
  onTalkToTeam: () => void;
}

export default function Hero({ onExplorePrograms, onTalkToTeam }: HeroProps) {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24 bg-gradient-to-b from-[#EDF5FD] via-[#F4F9FD] to-white">
      {/* Decorative background elements inspired by reference site */}
      <div className="absolute top-16 right-10 w-96 h-96 bg-score-royal-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-40 left-10 w-72 h-72 bg-score-cyan-500/5 rounded-full blur-2xl pointer-events-none" />

      {/* Decorative Interlocking Pastel Rings (Reference Motif) */}
      <div className="absolute top-28 right-[42%] hidden xl:block pointer-events-none opacity-40">
        <svg width="120" height="80" viewBox="0 0 120 80" fill="none">
          <circle cx="45" cy="40" r="30" stroke="#F472B6" strokeWidth="3" />
          <circle cx="75" cy="40" r="30" stroke="#38BDF8" strokeWidth="3" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Typography & CTAs (6 cols) */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Eyebrow badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-score-royal-200/60 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-score-royal-600 animate-pulse" />
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-score-navy-900">
                JEE & NEET — MENTORED BY IITians
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold font-display text-score-navy-950 tracking-tight leading-[1.12]">
              Crack JEE & NEET with{" "}
              <span className="block mt-1 text-score-royal-600">
                IITian Mentors in Your Corner.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed font-normal">
              Get unlimited guidance from IITian mentors who have been through the same journey.
              Tackle backlogs, build study discipline, and sharpen exam readiness with structured
              test series and chapter-wise mind maps — all in one program.
            </p>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 sm:gap-4">
              <button
                onClick={onExplorePrograms}
                className="px-7 py-3.5 rounded-full bg-score-navy-900 hover:bg-score-royal-700 text-white font-semibold text-sm sm:text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group"
              >
                <span>Explore Our Programs</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={onTalkToTeam}
                className="px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-score-navy-900 font-semibold text-sm sm:text-base transition-all shadow-xs hover:border-score-royal-500 flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4 text-score-royal-600" />
                <span>Talk to Our Team</span>
              </button>
            </div>

            {/* Understated supporting line */}
            <div className="pt-2 flex items-center gap-2 text-xs sm:text-sm text-slate-500">
              <GraduationCap className="w-4 h-4 text-score-royal-600 flex-shrink-0" />
              <span>Mentored by IITians who understand every stage of this preparation.</span>
            </div>
          </div>

          {/* Right Column: Visual Composition with Student & Mentor (5 cols) */}
          <div className="lg:col-span-5 relative flex justify-center items-center">
            
            {/* Paper Airplane Motif with dashed path (Reference Inspired) */}
            <div className="absolute -top-10 left-6 sm:left-12 pointer-events-none">
              <svg width="180" height="100" viewBox="0 0 180 100" fill="none" className="overflow-visible">
                <path
                  d="M10,80 Q90,30 150,15"
                  stroke="#2563EB"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  strokeOpacity="0.4"
                />
              </svg>
              <div className="absolute right-0 top-0 text-score-royal-600 animate-float-slow">
                <Send className="w-6 h-6 rotate-12 fill-score-royal-500/20 text-score-royal-600" />
              </div>
            </div>

            {/* Main Center Composition */}
            <div className="relative w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] md:w-[420px] md:h-[420px]">
              
              {/* Outer decorative ring */}
              <div className="absolute inset-0 rounded-full border-2 border-score-royal-200/50 scale-105 pointer-events-none" />
              
              {/* Main Student Circle Image */}
              <div className="relative w-full h-full rounded-full overflow-hidden shadow-2xl border-4 border-white">
                <Image
                  src="/images/hero-student.jpg"
                  alt="Student preparing for JEE and NEET with ScoreGrade"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 300px, (max-width: 1200px) 420px, 450px"
                  priority
                />
              </div>

              {/* Speech Bubble / Circular Accent: Mentor Portrait (Reference Inspired) */}
              <div className="absolute -top-4 -left-4 sm:-top-6 sm:-left-8 w-28 h-28 sm:w-36 sm:h-36 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white z-20 group">
                <Image
                  src="/images/hero-mentor.jpg"
                  alt="IITian Mentor guiding student"
                  fill
                  className="object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  sizes="150px"
                />
                <div className="absolute bottom-0 inset-x-0 bg-score-navy-950/75 backdrop-blur-xs py-0.5 text-center">
                  <span className="text-[9px] sm:text-[10px] font-bold text-white tracking-wide">
                    IITian Mentor
                  </span>
                </div>
              </div>

              {/* Floating Decorative Badge 1: Book icon in soft lavender box (Reference Motif) */}
              <div className="absolute -bottom-3 -left-3 sm:bottom-4 sm:-left-6 bg-indigo-50 border border-indigo-100 p-3 sm:p-3.5 rounded-2xl shadow-lg z-20 flex items-center justify-center text-indigo-600 animate-float-slow">
                <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              {/* Floating Decorative Badge 2: Wi-Fi signal icon in soft pink box (Reference Motif) */}
              <div className="absolute top-1/2 -right-3 sm:-right-6 -translate-y-1/2 bg-pink-50 border border-pink-100 p-3 rounded-2xl shadow-lg z-20 text-pink-500 animate-pulse-subtle">
                <Wifi className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>

              {/* Subtle Pill Badge: IITian Mentorship */}
              <div className="absolute -bottom-5 right-4 sm:right-10 bg-white/95 backdrop-blur-sm border border-slate-200/80 px-4 py-2 rounded-xl shadow-lg z-20 flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-score-royal-500" />
                <span className="text-xs font-bold text-score-navy-900">
                  Unlimited IITian Mentorship
                </span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
