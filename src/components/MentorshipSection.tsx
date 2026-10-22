"use client";

import React from "react";
import Image from "next/image";
import { Compass, CalendarCheck, HelpCircle, CheckCircle2, Calendar, ArrowRight, ShieldCheck } from "lucide-react";
import { IITIANS_MENTORS } from "@/data/mentors";
import { BOOKING_URL } from "@/data/config";

export default function MentorshipSection() {
  const handleBookCounselling = () => {
    if (typeof window !== "undefined") {
      window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section id="mentorship" className="py-12 sm:py-16 md:py-20 lg:py-20 bg-[#FFFDF9] overflow-hidden border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        
        {/* ================= PART 1: APPROVED MENTORSHIP INTRODUCTION ================= */}
        <div>
          {/* Section Heading */}
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-2.5 sm:space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              MENTORSHIP FROM AN IITIAN
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4.5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Your Mentor Has Walked This Path Before You.
            </h2>
            <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed font-normal">
              When preparation stalls, it is rarely about effort — it is about direction. Mentorship from an IITian
              gives you honest, experienced guidance on what to prioritize, how to tackle
              backlogs, and how to stay consistent through the toughest months of prep.
            </p>
          </div>

          {/* 2-Column Presentation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
            
            {/* Left Column: Authentic Illustration with Floating Badge (5 cols) */}
            <div className="lg:col-span-5 relative reveal-on-scroll">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-card border border-[#315C96]/25 bg-[#F1E4D2]/40">
                <div className="relative h-[240px] sm:h-[300px] md:h-[350px] w-full">
                  <Image
                    src="/images/mentor-study-plan.jpg"
                    alt="ScoreGrade mentor helping student with study plan and prioritization"
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 1024px) 100vw, 500px"
                  />
                </div>
              </div>

              {/* Floating highlight badge */}
              <div className="absolute -bottom-3 -right-2 sm:-bottom-5 sm:right-5 bg-[#FFFDF9] rounded-2xl p-2.5 sm:p-3.5 shadow-xl border border-[#315C96]/25 max-w-xs z-10 hidden sm:block">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center flex-shrink-0">
                    <Compass className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#173F7A]">Grounded Perspective</h4>
                    <p className="text-[11px] text-[#202124]/75 mt-0.5">
                      Insights from mentors who navigated the same competitive exam challenges.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: 100+ Hours Offering & Mentorship Pillars (7 cols) */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6 reveal-on-scroll stagger-1">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1E4D2] border border-[#315C96]/20 text-xs font-bold text-[#173F7A]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#315C96]" />
                  <span>Personal Guidance from Someone Who Has Experienced the Journey</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold font-display text-[#173F7A]">
                  100+ Hours with an IITian Every Month
                </h3>
                <p className="text-xs sm:text-sm text-[#202124] leading-relaxed">
                  Get access to 100+ hours of mentorship from an IITian every month, helping you understand concepts,
                  improve your preparation strategy, and identify areas for improvement. ScoreGrade mentors provide
                  personalised 1-on-1 guidance to help you figure out exactly what to do next.
                </p>
              </div>

              {/* Mentorship benefit cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#173F7A]">
                    <CalendarCheck className="w-4.5 h-4.5" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Backlog Clearing
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#173F7A]">
                    Know Exactly What to Study Next
                  </h4>
                  <p className="text-[11px] sm:text-xs text-[#202124]/80 leading-relaxed">
                    Your mentor maps your weak chapters and tells you which to prioritize first — so you stop wasting time on the wrong things.
                  </p>
                </div>

                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#315C96]">
                    <HelpCircle className="w-4.5 h-4.5" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      Study Discipline
                    </span>
                  </div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#173F7A]">
                    Build a Schedule That Actually Works
                  </h4>
                  <p className="text-[11px] sm:text-xs text-[#202124]/80 leading-relaxed">
                    Get a realistic, personalized study plan from someone who cracked the same exam — not a generic timetable.
                  </p>
                </div>
              </div>

              {/* Mentorship Highlights */}
              <div className="space-y-2 pt-0.5">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-xs text-[#202124]">
                    <strong className="text-[#173F7A]">Backlog prioritization:</strong> Mentor-led chapter attacks that stop score leaks.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-xs text-[#202124]">
                    <strong className="text-[#173F7A]">Study schedule building:</strong> Realistic plans tailored to your school and coaching routines.
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span className="text-xs text-[#202124]">
                    <strong className="text-[#173F7A]">Exam-day mindset:</strong> Managing pressure and negative marking with someone who cracked JEE.
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ================= PART 2: DEDICATED MENTOR PROFILES (COMPACT REFERENCE LAYOUT) ================= */}
        <div className="pt-6 sm:pt-8 border-t border-[#315C96]/15">
          <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              MENTOR ROSTER
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A] tracking-tight">
              Our Mentors
            </h3>
            <p className="text-xs sm:text-sm text-[#202124]/85 leading-relaxed">
              We are proud to introduce our dedicated mentors from IIT Delhi. Every enrolled student receives 100+ hours with an IITian every month throughout their JEE or NEET preparation.
            </p>
          </div>

          {/* 3 Mentor Cards Grid - Compact and Viewport Balanced */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {IITIANS_MENTORS.map((mentor, index) => (
              <div
                key={mentor.id}
                className={`bg-[#FFFDF9] rounded-2xl sm:rounded-3xl border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden group reveal-on-scroll stagger-${
                  index + 1
                }`}
              >
                {/* Mentor Photo Container - Balanced height preventing excessive vertical scroll */}
                <div className="relative w-full h-[220px] sm:h-[250px] lg:h-[245px] bg-[#E5CBA9]/30 overflow-hidden border-b border-[#315C96]/15">
                  <Image
                    src={mentor.image}
                    alt={`${mentor.name} — ${mentor.affiliation}`}
                    fill
                    className="object-cover object-top transition-transform duration-500 group-hover:scale-103"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    priority={index === 0}
                  />

                  {/* Top-right Credential Tag */}
                  <div className="absolute top-2.5 right-2.5 bg-[#173F7A]/90 backdrop-blur-xs text-[#FFFDF9] px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide flex items-center gap-1.5 shadow-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>{mentor.affiliation}</span>
                  </div>

                  {/* Bottom Gradient Overlay with Name and Affiliation */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0C1E38]/95 via-[#0C1E38]/70 to-transparent pt-8 pb-3 px-4 text-white">
                    <h4 className="text-lg sm:text-xl font-bold font-display text-white tracking-tight drop-shadow-xs">
                      {mentor.name}
                    </h4>
                    <p className="text-[11px] sm:text-xs font-medium text-[#E5CBA9] mt-0.5 drop-shadow-xs">
                      {mentor.affiliation} &middot; {mentor.title}
                    </p>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#315C96] block">
                      {mentor.specialization}
                    </span>
                    <p className="text-xs text-[#202124]/90 leading-relaxed line-clamp-2 sm:line-clamp-3">
                      {mentor.description}
                    </p>
                  </div>

                  {/* Focus Areas */}
                  <div className="space-y-1.5 pt-2 border-t border-[#315C96]/15">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#173F7A]/80 block">
                      Core Guidance Areas
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {mentor.focusAreas.map((area) => (
                        <span
                          key={area}
                          className="inline-flex items-center gap-1 text-[10px] font-medium bg-[#F1E4D2] text-[#173F7A] px-2 py-0.5 rounded-md border border-[#315C96]/20"
                        >
                          <CheckCircle2 className="w-2.5 h-2.5 text-[#315C96]" />
                          <span>{area}</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Actions & Program Exploration Link */}
                  <div className="pt-2 flex flex-col items-center gap-2">
                    <button
                      onClick={handleBookCounselling}
                      className="w-full py-2 px-3 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-xs sm:text-sm transition-all shadow-sm hover:shadow flex items-center justify-center gap-1.5 group/btn min-h-[38px]"
                    >
                      <Calendar className="w-4 h-4 text-[#E5CBA9]" />
                      <span>Book Free Counselling</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                    
                    {/* Requirement 5: Explicit CTA below mentor content */}
                    <a
                      href="#programs"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#173F7A] hover:text-[#315C96] transition-colors py-0.5 group/link"
                    >
                      <span>Interested? Explore the Program</span>
                      <ArrowRight className="w-3 h-3 text-[#315C96] group-hover/link:translate-x-0.5 transition-transform" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Supporting Clarification with Primary Navigation Link */}
          <div className="mt-6 sm:mt-8 text-center space-y-2 max-w-2xl mx-auto">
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

      </div>
    </section>
  );
}
