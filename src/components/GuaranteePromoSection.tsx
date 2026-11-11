"use client";

import React from "react";
import { ShieldCheck, Award, GraduationCap, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";

interface GuaranteePromoSectionProps {
  exam: "JEE" | "NEET";
  onSelectBatch?: (batchId: string) => void;
}

export default function GuaranteePromoSection({ exam, onSelectBatch }: GuaranteePromoSectionProps) {
  const isJee = exam === "JEE";

  return (
    <section className="pt-2 pb-14 bg-gradient-to-b from-[#F1E4D2] via-[#F8F4EE] to-[#FFFDF9] border-b border-[#315C96]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#102A54] via-[#173F7A] to-[#1E4D8F] text-white shadow-2xl border-2 border-[#E5CBA9]/40 p-6 sm:p-10 lg:p-12">
          {/* Ambient Lighting Orbs */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-96 h-96 bg-[#315C96]/40 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 translate-y-1/3 -translate-x-1/3 w-80 h-80 bg-[#E5CBA9]/15 rounded-full blur-3xl pointer-events-none" />

          {isJee ? (
            /* JEE Promotion Layout: Preserved Exactly */
            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
              {/* Left Content Area */}
              <div className="space-y-4 max-w-2xl text-center lg:text-left">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E5CBA9]/20 border border-[#E5CBA9]/40 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Official JEE Merit Assurance</span>
                </div>

                {/* Main Headline */}
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-white tracking-tight leading-tight">
                  Score Above <span className="text-[#E5CBA9] underline decoration-[#E5CBA9]/50 decoration-wavy">97 Percentile</span> in JEE — Get 100% Money Back!
                </h3>

                {/* Subtitle */}
                <p className="text-xs sm:text-sm md:text-base text-white/90 leading-relaxed font-normal">
                  We back our IITian mentorship and test series with complete certainty. Achieve strictly above 97 percentile in JEE Main, and your entire enrollment fee is refunded 100% — plus receive complimentary Advanced support.
                </p>
              </div>

              {/* Right: Three Key Benefits Cards */}
              <div className="w-full lg:w-auto shrink-0 flex flex-col sm:flex-row lg:flex-col gap-3 sm:gap-4 max-w-md">
                {/* Benefit 1: 100% Money-Back */}
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-start gap-3.5 shadow-sm">
                  <div className="w-10 h-10 rounded-xl bg-[#E5CBA9] text-[#173F7A] flex items-center justify-center shrink-0 font-bold shadow-xs">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">100% Money-Back Guarantee</h4>
                    <p className="text-xs text-white/80 mt-0.5 leading-snug">
                      Score strictly above 97 percentile in JEE for a full 100% refund.
                    </p>
                  </div>
                </div>

                {/* Benefit 2: Complimentary IITian Mentorship */}
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-start gap-3.5 shadow-sm">
                  <div className="w-10 h-10 rounded-xl bg-[#E5CBA9] text-[#173F7A] flex items-center justify-center shrink-0 font-bold shadow-xs">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Complimentary IITian Mentorship</h4>
                    <p className="text-xs text-white/80 mt-0.5 leading-snug">
                      1-on-1 strategy, backlog clearing, and exam temperament with top IITians.
                    </p>
                  </div>
                </div>

                {/* Benefit 3: Exam-Specific Complement */}
                <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-start gap-3.5 shadow-sm">
                  <div className="w-10 h-10 rounded-xl bg-[#E5CBA9] text-[#173F7A] flex items-center justify-center shrink-0 font-bold shadow-xs">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Complimentary JEE Advanced Test Series
                    </h4>
                    <p className="text-xs text-white/80 mt-0.5 leading-snug">
                      Full-length Advanced test papers with multi-correct and numerical rigor.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* NEET Promotion Layout: Redesigned, Focused, Authoritative, Zero Empty Space */
            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
              {/* Left Content Area: Prominent Main Offer & AIR UNDER 50,000 Emphasis */}
              <div className="space-y-4 max-w-2xl text-center lg:text-left flex-1">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E5CBA9]/20 border border-[#E5CBA9]/40 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Official NEET Merit Assurance</span>
                </div>

                {/* Main Headline */}
                <h3 className="text-2xl sm:text-3xl lg:text-4xl xl:text-5xl font-extrabold font-display text-white tracking-tight leading-tight">
                  NEET AIR <span className="text-[#E5CBA9] underline decoration-[#E5CBA9]/50 decoration-wavy">UNDER 50,000</span> — <span className="text-white block sm:inline">GET 100% MONEY BACK!</span>
                </h3>

                {/* Clean Supporting Line Explaining Eligibility */}
                <p className="text-sm sm:text-base text-white/95 leading-relaxed font-normal">
                  If you secure an All India Rank under 50,000 in NEET, you qualify for 100% money back.
                </p>
              </div>

              {/* Right: Authoritative 100% Money-Back Feature Card */}
              <div className="w-full lg:w-auto shrink-0 flex justify-center lg:justify-end">
                <div className="w-full max-w-md p-6 sm:p-7 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-[#E5CBA9] text-[#173F7A] flex items-center justify-center font-bold shadow-md shrink-0">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5CBA9] block">
                        Merit Assurance
                      </span>
                      <h4 className="text-base sm:text-lg font-bold text-white">100% Money-Back Guarantee</h4>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#102A54]/70 border border-[#E5CBA9]/30 text-center space-y-1">
                    <span className="text-[11px] uppercase tracking-wider text-[#E5CBA9] font-bold block">
                      Eligibility Condition
                    </span>
                    <div className="text-xl sm:text-2xl font-extrabold text-white font-display">
                      AIR Under 50,000
                    </div>
                    <p className="text-xs text-white/80">
                      In NEET Examination
                    </p>
                  </div>

                  <p className="text-xs text-white/85 text-center leading-relaxed">
                    Full 100% enrollment fee refund upon official NTA verification.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Footnote / Policy Safeguard */}
          <div className="mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/70">
            <p className="text-center sm:text-left leading-relaxed">
              * Verification: Eligibility requires submission of official NTA scorecard and admit card matching your EdgeIIT enrollment name upon result declaration.
            </p>
            {onSelectBatch && (
              <button
                type="button"
                onClick={() => onSelectBatch(isJee ? "jee-12" : "neet-12")}
                className="inline-flex items-center gap-1.5 font-bold text-[#E5CBA9] hover:text-white transition-colors shrink-0"
              >
                <span>Enroll in {isJee ? "JEE" : "NEET"} Program</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

