"use client";

import React from "react";
import Image from "next/image";
import { Compass, CalendarCheck, HelpCircle, CheckCircle2 } from "lucide-react";

export default function MentorshipSection() {
  return (
    <section id="mentorship" className="py-16 sm:py-20 md:py-28 bg-[#FFFDF9] overflow-hidden border-b border-[#315C96]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            IIT DELHI MENTORSHIP
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Your Mentor Has Walked This Path Before You.
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            When preparation stalls, it is rarely about effort — it is about direction. Our IIT Delhi
            mentors give you honest, experienced guidance on what to prioritize, how to tackle
            backlogs, and how to stay consistent through the toughest months of prep.
          </p>
        </div>

        {/* 2-Column Presentation */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Left Column: Image with Floating Card (5 cols) - Mobile aspect-ratio fix */}
          <div className="lg:col-span-5 relative reveal-on-scroll">
            <div className="relative rounded-3xl overflow-hidden shadow-card border border-[#315C96]/25 bg-[#F1E4D2]/40">
              <div className="relative aspect-[4/3] sm:aspect-[4/3.5] md:h-[420px] w-full">
                <Image
                  src="/images/mentor-study-plan.jpg"
                  alt="ScoreGrade IIT Delhi mentor helping student with study plan and prioritization"
                  fill
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 500px"
                />
              </div>
            </div>

            {/* Floating highlight badge */}
            <div className="absolute -bottom-4 -right-2 sm:-bottom-6 sm:right-6 bg-[#FFFDF9] rounded-2xl p-3 sm:p-4 shadow-xl border border-[#315C96]/25 max-w-xs z-10 hidden sm:block">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center flex-shrink-0">
                  <Compass className="w-5 h-5" />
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

          {/* Right Column: Clear Distinctions and Mentorship Pillars (7 cols) */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8 reveal-on-scroll stagger-1">
            <div className="space-y-3">
              <h3 className="text-xl sm:text-2xl font-bold font-display text-[#173F7A]">
                Personalised Mentorship, Real Experience
              </h3>
              <p className="text-xs sm:text-sm md:text-base text-[#202124] leading-relaxed">
                ScoreGrade mentors are IIT Delhi mentors who know the curriculum, the exam pattern, and the
                mental challenge of this preparation first-hand. They do not give you generic coaching lectures —
                they provide personalised 1-on-1 guidance to help you figure out exactly what to do next.
              </p>
            </div>

            {/* Mentorship benefit cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-2">
                <div className="flex items-center gap-2 text-[#173F7A]">
                  <CalendarCheck className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Backlog Clearing
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-[#173F7A]">
                  Know Exactly What to Study Next
                </h4>
                <p className="text-xs text-[#202124]/80 leading-relaxed">
                  Your mentor maps your weak chapters and tells you which to prioritize first — so you stop wasting time on the wrong things.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-2">
                <div className="flex items-center gap-2 text-[#315C96]">
                  <HelpCircle className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Study Discipline
                  </span>
                </div>
                <h4 className="text-sm sm:text-base font-bold text-[#173F7A]">
                  Build a Schedule That Actually Works
                </h4>
                <p className="text-xs text-[#202124]/80 leading-relaxed">
                  Get a realistic, personalized study plan from someone who cracked the same exam — not a generic timetable.
                </p>
              </div>
            </div>

            {/* Mentorship Highlights */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">Backlog prioritization:</strong> Your mentor identifies which chapters are costing you the most marks and builds a clear attack plan.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">Study schedule building:</strong> Not a generic timetable — a plan that fits your daily routine, weak subjects, and available study hours.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-[#202124]">
                  <strong className="text-[#173F7A]">Exam-day mindset:</strong> Grounded advice on managing pressure, negative marking, and staying composed when it counts.
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
