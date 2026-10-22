"use client";

import React from "react";
import Image from "next/image";
import { GraduationCap, HeartHandshake, Compass, Check, Sparkles } from "lucide-react";
import { IITIANS_MENTORS } from "@/data/mentors";

export default function PerspectiveSection() {
  const expectations = [
    {
      role: "For Students",
      badge: "Clarity & Pacing",
      icon: GraduationCap,
      description:
        "What you can expect from your ScoreGrade journey throughout your preparation:",
      points: [
        "Predictable 24-hour test windows that build authentic exam temperament without undue stress",
        "Visual chapter mind maps to make revisitation fast and mentally organized",
        "A supportive space to ask realistic questions about backlogs and study schedules",
        "No inflated claims or false pressure—grounded focus on your day-to-day progress",
      ],
      color: "border-[#315C96]/20 bg-[#FFFDF9]",
      badgeColor: "bg-[#F1E4D2] text-[#173F7A] border-[#315C96]/20",
    },
    {
      role: "For Parents",
      badge: "Transparency & Balance",
      icon: HeartHandshake,
      description:
        "How ScoreGrade supports your child's academic well-being and competitive ambitions:",
      points: [
        "A balanced model that respects regular schooling and self-study rather than replacing it",
        "Affordable batch pricing (~₹750 planned) designed for accessible, high-quality practice",
        "Constructive guidance focused on study consistency rather than fear-driven competition",
        "Clear chapter-wise diagnostics so you and your child understand actual progress",
      ],
      color: "border-[#315C96]/20 bg-[#FFFDF9]",
      badgeColor: "bg-[#F1E4D2] text-[#173F7A] border-[#315C96]/20",
    },
    {
      role: "Our Mentorship Commitment",
      badge: "IITian Mentorship",
      icon: Compass,
      description:
        "The standard of mentorship every enrolled ScoreGrade student receives:",
      points: [
        "Direct guidance from IITian mentors who have personally mastered the JEE/NEET syllabus",
        "Actionable backlog prioritization tailored to your individual weak chapters",
        "Practical study plans built around your real daily routine, not generic timetables",
        "Exam-day composure coaching to manage negative marking and test anxiety",
      ],
      color: "border-[#315C96] bg-[#FFFDF9] ring-2 ring-[#315C96]/15",
      badgeColor: "bg-[#173F7A] text-[#FFFDF9] border-[#315C96]/30",
    },
  ];

  return (
    <section className="py-16 sm:py-20 md:py-28 bg-[#FFFDF9] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-24">
        
        {/* ================= PART 1: STAKEHOLDER PERSPECTIVES ================= */}
        <div>
          {/* Section Header */}
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4 reveal-on-scroll">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
              STAKEHOLDER PERSPECTIVE
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
              What You Can Expect From ScoreGrade
            </h2>
            <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
              An honest, transparent educational partnership designed around the shared goals of
              students, parents, and dedicated IITian mentors.
            </p>
          </div>

          {/* 3 Expectation Pillars Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {expectations.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.role}
                  className={`rounded-3xl p-6 sm:p-8 border shadow-card hover:shadow-xl transition-all duration-300 flex flex-col justify-between reveal-on-scroll stagger-${index + 1} ${item.color}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 text-[#173F7A] border border-[#315C96]/20">
                        <Icon className="w-6 h-6 text-[#173F7A]" />
                      </div>
                      <span
                        className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${item.badgeColor}`}
                      >
                        {item.badge}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mb-2">
                      {item.role}
                    </h3>

                    <p className="text-xs sm:text-sm text-[#202124]/80 mb-6 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="space-y-3 pt-2 border-t border-[#315C96]/15">
                      {item.points.map((pt, pIdx) => (
                        <div key={pIdx} className="flex items-start gap-2.5">
                          <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                          <span className="text-xs text-[#202124] leading-relaxed">
                            {pt}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-[#315C96]/15 text-[11px] text-[#173F7A]/70 font-semibold">
                    ScoreGrade Educational Commitment
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ================= PART 2: MENTOR PERSPECTIVES (IIT TUTOR REFERENCE REVIEW LAYOUT) ================= */}
        <div className="pt-8 border-t border-[#315C96]/15">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 reveal-on-scroll">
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

          {/* Staggered Review Cards — Closely following IIT Tutor reference layout (Screenshot 2431) */}
          <div className="space-y-6 sm:space-y-8 max-w-4xl mx-auto">
            {IITIANS_MENTORS.map((mentor, index) => {
              // Staggered positioning consistent with reference screenshot:
              // Card 0: slightly right-aligned / shifted
              // Card 1: left-aligned
              // Card 2: centered/right
              const offsetClass = [
                "md:ml-auto md:mr-6",
                "md:mr-auto md:ml-6",
                "md:mx-auto",
              ][index % 3];

              return (
                <div
                  key={mentor.id}
                  className={`bg-[#FFFDF9] rounded-3xl p-5 sm:p-7 border border-[#315C96]/25 shadow-card hover:shadow-xl transition-all duration-300 max-w-2xl ${offsetClass} reveal-on-scroll stagger-${index + 1}`}
                >
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
                    {/* Mentor Avatar + Name */}
                    <div className="flex flex-col items-center flex-shrink-0 text-center">
                      <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#173F7A] shadow-md bg-[#E5CBA9]/30">
                        <Image
                          src={mentor.image}
                          alt={`${mentor.name} — ${mentor.affiliation}`}
                          fill
                          className="object-cover object-top"
                          sizes="80px"
                        />
                      </div>
                      <span className="mt-2 text-xs sm:text-sm font-bold text-[#173F7A]">
                        By {mentor.name}
                      </span>
                      <span className="text-[10px] font-semibold text-[#315C96]">
                        {mentor.affiliation}
                      </span>
                    </div>

                    {/* Mentor Quote Content */}
                    <div className="flex-1 text-center sm:text-left">
                      <p className="text-xs sm:text-sm text-[#202124]/90 leading-relaxed font-normal">
                        {mentor.quote}
                      </p>
                      <div className="mt-3 pt-3 border-t border-[#315C96]/15 flex items-center justify-center sm:justify-between text-[11px] text-[#202124]/70">
                        <span className="font-semibold text-[#173F7A]">
                          {mentor.specialization}
                        </span>
                        <span className="hidden sm:inline font-medium text-[#315C96]">
                          100+ Hours with an IITian Every Month
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
}
