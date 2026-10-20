"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // First FAQ open by default

  const faqs = [
    {
      q: "What is ScoreGrade?",
      a: "ScoreGrade is an education and exam-preparation platform focused on JEE and NEET. Its core offering is unlimited mentorship from IITian mentors, combined with structured mock test series and chapter-wise visual mind maps — all coordinated through school partnerships.",
    },
    {
      q: "Which programs are available?",
      a: "ScoreGrade offers batch-based programs for both JEE and NEET, across Class 11, Class 12, and Dropper batches. Each is tailored to the specific syllabus scope and exam requirements of that stage.",
    },
    {
      q: "How does IITian mentorship work?",
      a: "Every enrolled student gets access to IITian mentors who provide unlimited academic guidance. This includes backlog prioritization, personalized study schedules, subject strategy, and exam-day mindset support — from mentors who have cracked these exams themselves.",
    },
    {
      q: "What is included in the test series?",
      a: "Each batch includes a structured series of full-syllabus mock tests designed to evaluate complete subject knowledge under realistic exam conditions. Tests are available within scheduled windows to encourage disciplined timing.",
    },
    {
      q: "How long is each test available?",
      a: "Each mock test has a dedicated availability window. This structure encourages disciplined study pacing while giving students the flexibility to take the test at their optimal time on the scheduled date.",
    },
    {
      q: "Are chapter-wise mind maps included?",
      a: "Yes. Chapter-wise visual mind maps are included for all enrolled students, covering relevant chapters in Physics, Chemistry, and Mathematics/Biology. They are designed for high-speed visual revision and formula synthesis before exams.",
    },
    {
      q: "How can I enroll?",
      a: "Students can join when their school announces a ScoreGrade batch. You can also submit a program inquiry on this website and our team will coordinate further with you.",
    },
    {
      q: "When will I receive my login credentials?",
      a: "Login credentials are issued after enrollment confirmation. You will receive your Student ID and PIN ahead of your batch's start date.",
    },
    {
      q: "Can I create an account without enrolling?",
      a: "Not at this time. ScoreGrade operates through school partnerships and batch enrollment to ensure all test series, analytics, and mentor sessions are properly coordinated.",
    },
  ];

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-20 md:py-28 bg-white border-b border-slate-100">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <span className="text-xs font-bold uppercase tracking-widest text-score-royal-600 block">
            FREQUENTLY ASKED QUESTIONS
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-score-navy-950">
            Frequently Asked Questions
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-normal">
            Everything you need to know about ScoreGrade programs, test windows, mind maps, and enrollment.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3.5">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? "bg-[#F8FAFD] border-score-royal-300 shadow-sm"
                    : "bg-white border-slate-200/80 hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className="w-full p-5 sm:p-6 text-left flex items-center justify-between gap-4 focus:outline-none"
                  aria-expanded={isOpen}
                  id={`faq-btn-${index}`}
                >
                  <span className="text-sm sm:text-base font-bold text-score-navy-950 pr-2 leading-snug">
                    {faq.q}
                  </span>
                  <div
                    className={`p-1.5 rounded-full transition-transform duration-300 flex-shrink-0 ${
                      isOpen
                        ? "rotate-180 bg-score-royal-100 text-score-royal-700"
                        : "bg-slate-100 text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div
                    className="px-5 sm:px-6 pb-6 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100/60 animate-fadeIn"
                    role="region"
                    aria-labelledby={`faq-btn-${index}`}
                  >
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
