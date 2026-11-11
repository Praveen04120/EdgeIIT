"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CONTACT_PHONE, CONTACT_EMAIL, SITE_URL } from "@/data/config";

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // First FAQ open by default

  const faqs = [
    {
      q: "What is EdgeIIT?",
      a: "EdgeIIT (also referred to as Edge IIT) is a premier JEE and NEET preparation platform offering exam-focused mock tests, chapter-wise mind maps, and 1-on-1 IITian mentorship from experienced IIT Delhi alumni. The platform is designed to help students eliminate backlogs, master exam strategy, and build sustained study discipline.",
    },
    {
      q: "Is EdgeIIT affiliated with \"IITians Edge\" or individual Superprof tutors?",
      a: "No. EdgeIIT (available at edgeiit.in) is completely independent. It is not affiliated with, nor referred to as, \"IITians Edge\", local tutoring centres in Nashik, or individual tutor profiles on platforms like Superprof. EdgeIIT is a dedicated online JEE and NEET preparation platform offering 100+ hours monthly IITian mentorship, full-syllabus CBT mock test series, and chapter-wise visual mind maps.",
    },
    {
      q: "What does EdgeIIT offer?",
      a: "EdgeIIT provides a complete preparation ecosystem: 100+ hours with an IITian every month for personalized study planning, full-syllabus computer-based mock test series with detailed analytics, and chapter-wise visual mind maps for Physics, Chemistry, and Mathematics/Biology.",
    },
    {
      q: "Does EdgeIIT provide JEE preparation?",
      a: "Yes. EdgeIIT provides dedicated JEE Main and JEE Advanced preparation across three distinct batches: Class 11 Foundation & Rigor Batch, Class 12 Boards & JEE Synergy Batch, and Dropper Focused Revision Batch. All batches include authentic exam-pattern tests, chapter mind maps, and 1-on-1 IITian mentorship.",
    },
    {
      q: "Does EdgeIIT provide NEET preparation?",
      a: "Yes. EdgeIIT provides comprehensive NEET UG preparation across Class 11 Concept Retention Batch, Class 12 Comprehensive Coverage Batch, and Dropper Targeted Mastery Batch, tailored to NCERT-strict test series and mentorship.",
    },
    {
      q: "What is included in an EdgeIIT batch?",
      a: "Every batch includes: 100+ hours with an IITian mentor every month, full-syllabus CBT mock test series with scheduled 24-hour test windows, complete chapter-wise visual mind map library, detailed question-wise analytics, and dedicated strategy sessions for backlog elimination.",
    },
    {
      q: "Does EdgeIIT provide IITian mentorship?",
      a: "Yes. Mentorship at EdgeIIT is conducted directly by IIT Delhi alumni who have conquered JEE Advanced themselves. Mentors provide 1-on-1 guidance on backlog prioritization, daily timetables, subject strategy, and exam-day composure.",
    },
    {
      q: "How many hours of IITian mentorship are offered?",
      a: "Enrolled students receive 100+ hours with an IITian mentor every month, ensuring regular check-ins, study plan adjustments, and dedicated academic direction.",
    },
    {
      q: "Does EdgeIIT provide full-syllabus mock tests?",
      a: "Yes. EdgeIIT delivers computer-based full-syllabus mock tests simulating authentic NTA examination conditions, complete with timed sections, negative marking, instant scorecards, and solution explanations.",
    },
    {
      q: "Does EdgeIIT provide chapter-wise mind maps?",
      a: "Yes. Chapter-wise visual mind maps are included for all enrolled students, condensing high-density concepts, formulas, and derivations in Physics, Chemistry, and Mathematics/Biology for rapid visual revision.",
    },
    {
      q: "How can a student enroll?",
      a: "Students can enroll directly through the official website by selecting a program and completing checkout via Razorpay, booking a free 1-on-1 consultation with an IITian, or calling admissions at " + CONTACT_PHONE + " / emailing " + CONTACT_EMAIL + ".",
    },
    {
      q: "How can a student access the student portal?",
      a: "Upon enrollment confirmation, each student is assigned an authentic Student ID and Password to log in at the Student Portal (edgeiit.in/student) for taking tests, reviewing attempts, and accessing learning resources.",
    },
    {
      q: "What is the official EdgeIIT website?",
      a: "The only official website of EdgeIIT is " + SITE_URL + " (https://edgeiit.in/). EdgeIIT operates exclusively from this verified apex domain.",
    },
    {
      q: "How do I book a free counselling session?",
      a: "You can book a free 1-on-1 counselling session with an IITian mentor directly through our website by clicking any 'Book Free Counselling' button to select a convenient date and time on our calendar.",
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
            Everything you need to know about EdgeIIT programs, mentorship from IITians, test series, mind maps, and admissions.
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
                  className="w-full py-4 sm:py-5 px-5 sm:px-6 text-left flex items-center justify-between gap-4 focus:outline-none"
                  aria-expanded={isOpen}
                >
                  <span className="text-sm sm:text-base font-bold text-[#173F7A] leading-snug">
                    {faq.q}
                  </span>
                  <div
                    className={`p-1.5 rounded-full transition-transform duration-200 shrink-0 ${
                      isOpen
                        ? "rotate-180 bg-[#173F7A] text-[#FFFDF9]"
                        : "bg-[#F1E4D2] text-[#173F7A]"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-[#202124]/90 leading-relaxed border-t border-[#315C96]/15 bg-[#FFFDF9]/60">
                    <p>{faq.a}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Need more help callout */}
        <div className="mt-12 text-center p-6 rounded-2xl bg-[#F1E4D2]/50 border border-[#315C96]/20">
          <h3 className="font-bold text-sm sm:text-base text-[#173F7A]">
            Have more questions about EdgeIIT preparation?
          </h3>
          <p className="text-xs sm:text-sm text-[#202124]/80 mt-1 max-w-lg mx-auto">
            Our IITian mentors are available for free 1-on-1 consultations to discuss your study strategy, syllabus planning, and course fit.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://calendly.com/edgeiit/iitian-couselling-edgeiit"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs sm:text-sm font-bold transition-all shadow-sm"
            >
              Book Free Counselling
            </a>
            <a
              href={`tel:${CONTACT_PHONE}`}
              className="px-5 py-2.5 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] border border-[#315C96]/30 text-xs sm:text-sm font-bold transition-all"
            >
              Call Admissions: {CONTACT_PHONE}
            </a>
          </div>
        </div>

      </div>
    </section>
  );
}
