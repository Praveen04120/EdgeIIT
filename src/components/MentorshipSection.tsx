"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Compass, CalendarCheck, HelpCircle, CheckCircle2, ShieldCheck, Clock, ArrowRight } from "lucide-react";
import MentorsPerspective from "./MentorsPerspective";

const MentorshipSlotPlannerModal = dynamic(
  () => import("./MentorshipSlotPlannerModal"),
  { ssr: false }
);

export default function MentorshipSection() {
  const [showPlannerModal, setShowPlannerModal] = useState(false);
  return (
    <section id="mentorship" className="py-12 sm:py-16 md:py-20 lg:py-20 bg-[#FFFDF9] overflow-hidden border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
        
        {/* ================= PART 1: APPROVED MENTORSHIP INTRODUCTION ================= */}
        <div>
          {/* Section Heading */}
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-2.5 sm:space-y-3 reveal-on-scroll">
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
            <div className="lg:col-span-5 relative reveal-on-scroll reveal-from-left">
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden shadow-card border border-[#315C96]/25 bg-[#F1E4D2]/40">
                <div className="relative h-[240px] sm:h-[300px] md:h-[350px] w-full">
                  <Image
                    src="/images/mentor-study-plan.jpg"
                    alt="EdgeIIT mentor helping student with study plan and prioritization"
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
                    <h3 className="text-xs font-bold text-[#173F7A]">Grounded Perspective</h3>
                    <p className="text-[11px] text-[#202124]/75 mt-0.5">
                      Insights from mentors who navigated the same competitive exam challenges.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: 100+ Hours Offering & Mentorship Pillars (7 cols) */}
            <div className="lg:col-span-7 space-y-4 sm:space-y-6 reveal-on-scroll reveal-from-right stagger-1">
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
                  improve your preparation strategy, and identify areas for improvement. EdgeIIT mentors provide
                  personalised 1-on-1 guidance to help you figure out exactly what to do next.
                </p>
              </div>

              {/* Mentorship benefit cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-1.5 hover:shadow-md transition-all">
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

                <div className="p-3.5 sm:p-4 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/25 space-y-1.5 hover:shadow-md transition-all">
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

              {/* CTA: View IITian Mentorship Time Slots */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowPlannerModal(true)}
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-gradient-to-r from-[#173F7A] to-[#315C96] hover:from-[#133363] hover:to-[#274b7c] text-white font-bold text-xs sm:text-sm shadow-md hover:shadow-lg transition-all cursor-pointer group"
                >
                  <Clock className="w-4 h-4 text-[#E5CBA9] group-hover:scale-110 transition-transform" />
                  <span>View IITian Mentorship Time Slots &rarr;</span>
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* ================= PART 2: MENTORS PERSPECTIVE (REPLACING "OUR MENTORS") ================= */}
        <MentorsPerspective />

      </div>

      {/* IITian Mentorship Weekly Slot Planner Modal */}
      <MentorshipSlotPlannerModal
        isOpen={showPlannerModal}
        onClose={() => setShowPlannerModal(false)}
      />
    </section>
  );
}
