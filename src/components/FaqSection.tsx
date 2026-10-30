"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // First FAQ open by default

  const faqs = [
    {
      q: "What is EdgeIIT (Edge IIT)?",
      a: "EdgeIIT (commonly known as Edge IIT) is an education and exam-preparation platform dedicated to JEE and NEET aspirants. Its core offering is structured 1-on-1 academic mentorship and study planning from experienced IITian mentors from IIT Delhi, combined with full-syllabus mock test series and chapter-wise visual mind maps.",
    },
    {
      q: "Which programs are available?",
      a: "EdgeIIT offers batch-based programs for both JEE and NEET, across Class 11, Class 12, and Dropper batches. Each is tailored to the specific syllabus scope and exam requirements of that stage.",
    },
    {
      q: "How does mentorship from an IITian work?",
      a: "Every enrolled student gets 100+ hours with an IITian every month who provides dedicated academic guidance. This includes backlog prioritization, personalized study schedules, subject strategy, and exam-day mindset support — from mentors who have cracked these exams themselves.",
    },
    {
      q: "How do I book a free counselling session?",
      a: "You can book a 1-on-1 counselling session with an IITian mentor directly through our website by clicking any 'Book Free Counselling' button. You'll be able to pick a convenient date and time on our calendar.",
    },
    {
      q: "What is included in the test series?",
      a: "Each batch includes a structured series of full-syllabus mock tests designed to evaluate complete subject knowledge under realistic exam conditions. Tests are available within scheduled 24-hour windows to encourage disciplined timing.",
    },
    {
      q: "How long is each test available?",
      a: "Each mock test has a dedicated 24-hour availability window. This structure encourages disciplined study pacing while giving students the flexibility to take the test at their optimal time on the scheduled date.",
    },
    {
      q: "Are chapter-wise mind maps included?",
      a: "Yes. Chapter-wise visual mind maps are included for all enrolled students, covering relevant chapters in Physics, Chemistry, and Mathematics/Biology. They are designed for high-speed visual revision and formula synthesis before exams.",
    },
    {
      q: "How can I enroll?",
      a: "Students can submit a program inquiry directly through this website, book a free counselling session, or contact our academic help desk at +91 78368 29289 or email contact@EdgeIIT.in. Our team will guide you through batch selection and enrollment.",
    },
    {
      q: "When will I receive my login credentials?",
      a: "Login credentials (Student ID and Password) are issued directly after enrollment confirmation ahead of your batch's scheduled start date.",
    },
    {
      q: "Can I create an account without enrolling?",
      a: "Not at this time. EdgeIIT operates through verified student enrollments to ensure that test series, personalized analytics, and mentor sessions are properly scheduled and supported.",
    },
  ];

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <section id="faq" className="py-16 sm:py-20 md:py-28 bg-[#FFFDF9] border-b border-[#315C96]/20 scroll-mt-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#315C96] block">
            FREQUENTLY ASKED QUESTIONS
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-display text-[#173F7A]">
            Frequently Asked Questions About EdgeIIT
          </h2>
          <p className="text-sm sm:text-base text-[#202124] leading-relaxed font-normal">
            Everything you need to know about EdgeIIT programs, mentorship from IITians, test windows, and free counselling.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="space-y-3 sm:space-y-3.5">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className={`rounded-2xl border transition-all duration-200 overflow-hidden reveal-on-scroll stagger-${(index % 4) + 1} ${
                  isOpen
                    ? "bg-[#F1E4D2]/40 border-[#315C96] shadow-sm"
                    : "bg-[#FFFDF9] border-[#315C96]/20 hover:border-[#315C96]/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  className="w-full p-4 sm:p-6 text-left flex items-center justify-between gap-3 sm:gap-4 focus:outline-none min-h-[48px]"
                  aria-expanded={isOpen}
                  id={`faq-btn-${index}`}
                >
                  <span className="text-sm sm:text-base font-bold text-[#173F7A] pr-2 leading-snug">
                    {faq.q}
                  </span>
                  <div
                    className={`p-1.5 rounded-full transition-transform duration-300 flex-shrink-0 ${
                      isOpen
                        ? "rotate-180 bg-[#173F7A] text-white"
                        : "bg-[#F1E4D2] text-[#173F7A] hover:bg-[#E5CBA9]"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div
                    className="px-4 sm:px-6 pb-5 sm:pb-6 pt-1 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15 animate-fadeIn"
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
