"use client";

import React from "react";
import { GraduationCap, HeartHandshake, Compass, Check } from "lucide-react";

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
      color: "border-blue-200 bg-white",
      badgeColor: "bg-blue-50 text-blue-700 border-blue-200",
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
      color: "border-slate-200 bg-white",
      badgeColor: "bg-slate-100 text-slate-700 border-slate-200",
    },
    {
      role: "Our Mentorship Commitment",
      badge: "IITian Guidance",
      icon: Compass,
      description:
        "The standard of mentorship every enrolled ScoreGrade student receives:",
      points: [
        "Direct guidance from IITians who have personally mastered the JEE/NEET syllabus",
        "Actionable backlog prioritization tailored to your individual weak chapters",
        "Practical study plans built around your real daily routine, not generic timetables",
        "Exam-day composure coaching to manage negative marking and test anxiety",
      ],
      color: "border-score-royal-200 bg-white",
      badgeColor: "bg-score-royal-50 text-score-royal-700 border-score-royal-200",
    },
  ];

  return (
    <section className="py-16 sm:py-20 md:py-28 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
            STAKEHOLDER PERSPECTIVE
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-score-navy-950">
            What You Can Expect From ScoreGrade
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-slate-600 leading-relaxed font-normal">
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
                className={`rounded-3xl p-6 sm:p-8 border shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between reveal-on-scroll stagger-${index + 1} ${item.color}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="p-3 rounded-2xl bg-slate-50 text-score-navy-900 border border-slate-100">
                      <Icon className="w-6 h-6 text-score-royal-600" />
                    </div>
                    <span
                      className={`text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border ${item.badgeColor}`}
                    >
                      {item.badge}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold font-display text-score-navy-950 mb-2">
                    {item.role}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="space-y-3 pt-2 border-t border-slate-100">
                    {item.points.map((pt, pIdx) => (
                      <div key={pIdx} className="flex items-start gap-2.5">
                        <div className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                        <span className="text-xs text-slate-700 leading-relaxed">
                          {pt}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
                  ScoreGrade Educational Commitment
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
