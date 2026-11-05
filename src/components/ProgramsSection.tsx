"use client";

import React, { useState, useEffect } from "react";
import { Check, ArrowRight, Loader2 } from "lucide-react";

interface ProgramsSectionProps {
  onBuyNow: (programId: string, programName: string) => void;
  purchasingProgramId?: string | null;
}

interface CoursePricingCardInfo {
  actualPrice: number;
  discountedPrice: number;
  hasDiscount: boolean;
  courseDiscount: number;
  sellingPrice: number;
}

export default function ProgramsSection({ onBuyNow, purchasingProgramId }: ProgramsSectionProps) {
  const [activeTab, setActiveTab] = useState<"JEE" | "NEET">("JEE");
  const [highlightedBatch, setHighlightedBatch] = useState<string | null>(null);
  const [pricingMap, setPricingMap] = useState<Record<string, CoursePricingCardInfo>>({});

  useEffect(() => {
    // Fetch live course pricing from Supabase
    fetch("/api/courses/pricing")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.pricing) {
          setPricingMap(data.pricing);
        }
      })
      .catch((err) => {
        console.warn("[ProgramsSection Pricing Fetch Error]:", err);
      });
  }, []);

  const getPricingForProgram = (progId: string): CoursePricingCardInfo => {
    const key = progId.toUpperCase().replace(/-/g, "_");
    return (
      pricingMap[key] || {
        actualPrice: 750,
        discountedPrice: 750,
        hasDiscount: false,
        courseDiscount: 0,
        sellingPrice: 750,
      }
    );
  };

  useEffect(() => {
    const handleUrlOrEvent = (targetExam?: "JEE" | "NEET", targetBatch?: string) => {
      let exam = targetExam;
      let batch = targetBatch;

      if (!exam && typeof window !== "undefined") {
        const hash = window.location.hash.toLowerCase();
        const search = window.location.search.toLowerCase();
        
        if (hash.includes("neet") || search.includes("neet")) {
          exam = "NEET";
        } else if (hash.includes("jee") || search.includes("jee")) {
          exam = "JEE";
        }

        if (hash.includes("dropper")) {
          batch = exam === "NEET" ? "neet-dropper" : "jee-dropper";
        } else if (hash.includes("11")) {
          batch = exam === "NEET" ? "neet-11" : "jee-11";
        } else if (hash.includes("12")) {
          batch = exam === "NEET" ? "neet-12" : "jee-12";
        }
      }

      if (exam) {
        setActiveTab(exam);
      }

      if (batch) {
        setHighlightedBatch(batch);
        setTimeout(() => {
          const el = document.getElementById(batch);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 150);
      }
    };

    // Check on initial mount
    handleUrlOrEvent();

    // Listen to hashchange and popstate
    const onHashChange = () => handleUrlOrEvent();
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);

    // Custom event listener for in-page navigation links
    const onSelectProgram = (e: Event) => {
      const customEvent = e as CustomEvent<{ exam?: "JEE" | "NEET"; batchId?: string }>;
      if (customEvent.detail) {
        handleUrlOrEvent(customEvent.detail.exam, customEvent.detail.batchId);
      }
    };
    window.addEventListener("scoregrade:select-program", onSelectProgram);
    window.addEventListener("edgeiit:select-program", onSelectProgram);

    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
      window.removeEventListener("scoregrade:select-program", onSelectProgram);
      window.removeEventListener("edgeiit:select-program", onSelectProgram);
    };
  }, []);

  // Configurable base price
  const plannedPrice = "₹750";

  const jeePrograms = [
    {
      id: "jee-11",
      name: "JEE — Class 11 Batch",
      audience: "For Class 11 Engineering Aspirants",
      badge: "Foundation & Rigor",
      description:
        "Built for Class 11 students who want to start JEE prep the right way — with IITian guidance on study discipline, strong concept foundations, and regular exam-pattern practice.",
      features: [
        "Structured Mock Test Series aligned to Class 11 syllabus",
        "100+ hours with an IITian every month",
        "Chapter-wise mind maps for Physics, Chemistry & Math",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-blue-200 bg-blue-50/50 text-blue-700",
    },
    {
      id: "jee-12",
      name: "JEE — Class 12 Batch",
      audience: "For Class 12 Board & JEE Aspirants",
      badge: "Boards & JEE Synergy",
      description:
        "Designed for Class 12 students juggling board exams and JEE prep. IITian mentors help you prioritize intelligently and test your readiness across the full syllabus.",
      features: [
        "Structured Mock Test Series covering the complete syllabus",
        "100+ hours with an IITian every month",
        "Chapter-wise mind maps for high-speed revision",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-score-royal-300 bg-score-royal-50 text-score-royal-700 ring-2 ring-score-royal-100",
      isPopular: true,
    },
    {
      id: "jee-dropper",
      name: "JEE — Dropper Batch",
      audience: "For Dedicated Repeat Aspirants",
      badge: "Focused Revision",
      description:
        "Made for droppers who need to eliminate backlogs and sharpen accuracy. Your IITian mentor helps you build a realistic, structured plan to make this attempt count.",
      features: [
        "Structured Mock Test Series with authentic exam rigor",
        "100+ hours with an IITian every month",
        "Complete chapter mind-map visual library",
        "Strategic backlog prioritization with your IITian mentor",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-slate-200 bg-slate-50 text-slate-700",
    },
  ];

  const neetPrograms = [
    {
      id: "neet-11",
      name: "NEET — Class 11 Batch",
      audience: "For Class 11 Medical Aspirants",
      badge: "Concept Retention",
      description:
        "Ideal for Class 11 medical aspirants building a strong NEET foundation. IITian mentors guide you on retention strategies and structured study habits from the very start.",
      features: [
        "Structured Mock Test Series aligned to medical pattern",
        "100+ hours with an IITian every month",
        "Chapter-wise visual mind maps for Biology & Chemistry",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-emerald-200 bg-emerald-50/50 text-emerald-700",
    },
    {
      id: "neet-12",
      name: "NEET — Class 12 Batch",
      audience: "For Class 12 Board & NEET Aspirants",
      badge: "Comprehensive Coverage",
      description:
        "For Class 12 students who need to ace both board exams and NEET. Your IITian mentor ensures you cover high-yield topics and build the accuracy the exam demands.",
      features: [
        "Structured Mock Test Series covering full NCERT syllabus",
        "100+ hours with an IITian every month",
        "Chapter-wise mind maps for high-yield biology & physics",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-teal-300 bg-teal-50 text-teal-800 ring-2 ring-teal-100",
      isPopular: true,
    },
    {
      id: "neet-dropper",
      name: "NEET — Dropper Batch",
      audience: "For Focused Repeat Aspirants",
      badge: "Targeted Mastery",
      description:
        "For repeat medical aspirants who need to eliminate weak areas and practice NCERT-strict full-length tests with expert guidance on time allocation.",
      features: [
        "Structured Mock Test Series with high-yield focus",
        "100+ hours with an IITian every month",
        "Speed revision visual mind maps for NCERT bio & chem",
        "Dedicated IITian mentor sessions for strategy & planning",
        "Detailed chapter-wise performance analytics",
      ],
      tagColor: "border-slate-200 bg-slate-50 text-slate-700",
    },
  ];

  const currentPrograms = activeTab === "JEE" ? jeePrograms : neetPrograms;

  return (
    <section id="programs" className="py-16 sm:py-20 md:py-28 bg-[#F1E4D2] border-b border-[#315C96]/20 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3 sm:space-y-4 reveal-on-scroll">
          <span className="text-xs font-bold uppercase tracking-widest text-[#173F7A] block">
            EDGEIIT BATCH PROGRAMS
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A]">
            Structured Practice & Mentorship
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-[#202124] leading-relaxed font-normal">
            Select your target exam and category. Every program includes 100+ hours with an IITian every month,
            structured mock test series, and chapter-wise mind maps.
          </p>

          {/* Exam Switcher Tabs */}
          <div className="pt-4 flex justify-center">
            <div className="bg-[#FFFDF9] p-1.5 rounded-full inline-flex items-center border border-[#315C96]/30 shadow-xs">
              <button
                onClick={() => setActiveTab("JEE")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "JEE"
                    ? "bg-[#173F7A] text-[#FFFDF9] shadow-sm"
                    : "text-[#202124]/75 hover:text-[#173F7A]"
                }`}
              >
                JEE (Engineering)
              </button>
              <button
                onClick={() => setActiveTab("NEET")}
                className={`px-6 sm:px-8 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all ${
                  activeTab === "NEET"
                    ? "bg-[#173F7A] text-[#FFFDF9] shadow-sm"
                    : "text-[#202124]/75 hover:text-[#173F7A]"
                }`}
              >
                NEET (Medical)
              </button>
            </div>
          </div>
        </div>

        {/* 3 Cards per Category Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 items-stretch">
          {currentPrograms.map((prog, index) => {
            const pricing = getPricingForProgram(prog.id);

            return (
            <div
              id={prog.id}
              key={prog.id}
              className={`bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border transition-all duration-300 flex flex-col justify-between relative shadow-card hover:shadow-xl reveal-on-scroll stagger-${index + 1} scroll-mt-32 ${
                highlightedBatch === prog.id
                  ? "border-[#173F7A] ring-4 ring-[#173F7A]/30 scale-[1.01]"
                  : prog.isPopular
                  ? "border-[#315C96] ring-2 ring-[#315C96]/20"
                  : "border-[#315C96]/25 hover:border-[#315C96]/60"
              }`}
            >
              {prog.isPopular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-[#173F7A] text-[#FFFDF9] text-[10px] font-bold uppercase tracking-wider shadow-sm border border-[#315C96]/30">
                  Most Popular Choice
                </div>
              )}

              <div>
                {/* Badge */}
                <div className="flex items-center justify-between mb-4">
                  <span
                    className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#315C96]/25 bg-[#F1E4D2] text-[#173F7A]"
                  >
                    {prog.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-[#202124]/70">
                    Full Program
                  </span>
                </div>

                <h3 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mb-1">
                  {prog.name}
                </h3>
                <p className="text-xs text-[#315C96] font-semibold mb-3">
                  {prog.audience}
                </p>
                <p className="text-xs sm:text-sm text-[#202124] leading-relaxed mb-5">
                  {prog.description}
                </p>

                {/* Price tag note */}
                <div className="p-3.5 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-6 flex items-baseline justify-between">
                  <div>
                    <span className="text-[11px] text-[#202124]/70 block">Tuition &amp; Full Access</span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      {pricing.hasDiscount ? (
                        <>
                          <span className="text-sm text-[#202124]/50 line-through font-semibold">
                            ₹{pricing.actualPrice}
                          </span>
                          <span className="text-xl font-extrabold text-[#173F7A]">
                            ₹{pricing.discountedPrice}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                            Offer Price
                          </span>
                        </>
                      ) : (
                        <span className="text-xl font-extrabold text-[#173F7A]">
                          ₹{pricing.actualPrice}
                        </span>
                      )}
                      <span className="text-[11px] text-[#202124]/70 font-normal"> / batch program</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-[#315C96] font-bold uppercase tracking-wide">
                    Direct Enrollment
                  </span>
                </div>

                {/* Feature checklist */}
                <div className="space-y-2.5 mb-6">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#173F7A]/75 block mb-2">
                    Included with Enrollment:
                  </span>
                  {prog.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                      <span className="text-xs text-[#202124] leading-snug">
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Buy Now Action Button (Direct Razorpay Checkout) */}
              <div className="pt-3 border-t border-[#315C96]/15">
                <button
                  id={`buy-now-${prog.id}`}
                  disabled={purchasingProgramId === prog.id}
                  onClick={() => onBuyNow(prog.id, prog.name)}
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 min-h-[44px] bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] shadow-sm hover:shadow group disabled:opacity-60"
                >
                  {purchasingProgramId === prog.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#E5CBA9]" />
                      <span>Connecting Checkout...</span>
                    </>
                  ) : (
                    <>
                      <span>Buy Now — ₹{pricing.sellingPrice}</span>
                      <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </div>
            </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
