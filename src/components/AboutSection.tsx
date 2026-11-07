"use client";

import React from "react";
import { ShieldCheck, HeartHandshake, Sparkles, BookOpen } from "lucide-react";

export default function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-20 md:py-28 bg-[#F1E4D2]/40 border-b border-[#315C96]/20 scroll-mt-24">
      <span id="what-is-edgeiit" className="sr-only" />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
          
          {/* Left Column: Brand Story & Mission (7 cols) */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-6 reveal-on-scroll">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              ABOUT EDGEIIT (EDGE IIT) — OUR MISSION
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              About EdgeIIT — Built on Empathy for the Preparation Journey.
            </h2>
            <div className="w-16 h-1 bg-[#173F7A] rounded-full" />
            
            <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
              EdgeIIT (also referred to as Edge IIT) was created to help students navigate JEE and NEET competitive-exam preparation
              through structured practice, visual revision resources, and grounded 1-on-1 mentor guidance from IITians.
            </p>

            <p className="text-xs sm:text-sm md:text-base text-[#202124]/85 leading-relaxed">
              We understand that the hardest part of competitive exam preparation isn&apos;t a lack of
              materials—it is the overwhelming feeling of backlogs, difficult topics, irregular
              routine, and the uncertainty of what to study next.
            </p>

            <p className="text-xs sm:text-sm md:text-base text-[#202124]/85 leading-relaxed">
              EdgeIIT connects these needs through full-syllabus mock assessments, curated
              chapter-wise mind maps, and a student-centered support model led by experienced IITian mentors.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs">
                <div className="w-8 h-8 rounded-xl bg-[#F1E4D2] text-[#173F7A] flex items-center justify-center mb-2">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-sm text-[#173F7A]">Honest & Grounded</h4>
                <p className="text-xs text-[#202124]/75 mt-1 leading-relaxed">
                  No artificial rank guarantees or unrealistic score promises. Just structured, measurable progress.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs">
                <div className="w-8 h-8 rounded-xl bg-[#F1E4D2] text-[#315C96] flex items-center justify-center mb-2">
                  <HeartHandshake className="w-4 h-4" />
                </div>
                <h4 className="font-bold text-sm text-[#173F7A]">Student-Centered Mentorship</h4>
                <p className="text-xs text-[#202124]/75 mt-1 leading-relaxed">
                  1-on-1 guidance from IITian mentors who have conquered JEE and understand the real challenges.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Key Commitments Card (5 cols) */}
          <div className="lg:col-span-5 reveal-on-scroll stagger-1">
            <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border border-[#315C96]/25 shadow-card space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1E4D2] text-[#173F7A] text-xs font-bold uppercase tracking-wider border border-[#315C96]/20">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Our Guiding Principles</span>
              </div>

              <div className="space-y-4">
                <div className="border-l-2 border-[#173F7A] pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-[#173F7A]">Structure Over Chaos</h4>
                  <p className="text-xs text-[#202124]/75 leading-relaxed">
                    Clear 24-hour test windows and chapter-wise visual maps bring order to an otherwise chaotic preparation schedule.
                  </p>
                </div>

                <div className="border-l-2 border-[#315C96] pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-[#173F7A]">Human Mentorship</h4>
                  <p className="text-xs text-[#202124]/75 leading-relaxed">
                    Mentors who listen to specific backlog struggles and help students plan practical, actionable next steps.
                  </p>
                </div>

                <div className="border-l-2 border-[#C49E72] pl-4 space-y-1">
                  <h4 className="font-bold text-sm text-[#173F7A]">Accessible Excellence</h4>
                  <p className="text-xs text-[#202124]/75 leading-relaxed">
                    Transparent and accessible pricing so high-quality mentorship and CBT test series remain accessible to every student across India.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F1E4D2]/60 border border-[#315C96]/20 text-xs text-[#202124]/85 leading-relaxed space-y-2">
                <p>
                  EdgeIIT is actively expanding its mentorship network and mock test series for JEE and NEET aspirants across India. For general inquiries and admissions guidance, reach our academic office at{" "}
                  <a href="mailto:contact@EdgeIIT.in" className="font-bold text-[#173F7A] hover:underline">
                    contact@EdgeIIT.in
                  </a>.
                </p>
                <div className="pt-1">
                  <a
                    href="/about"
                    className="inline-flex items-center gap-1.5 font-bold text-xs text-[#173F7A] hover:text-[#315C96] hover:underline"
                  >
                    <span>Read complete About EdgeIIT overview</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
