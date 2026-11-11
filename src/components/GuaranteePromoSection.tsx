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

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
            {/* Left Content Area */}
            <div className="space-y-4 max-w-2xl text-center lg:text-left">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E5CBA9]/20 border border-[#E5CBA9]/40 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isJee ? "Official JEE Merit Assurance" : "Official NEET Merit Assurance"}</span>
              </div>

              {/* Main Headline */}
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display text-white tracking-tight leading-tight">
                {isJee ? (
                  <>
                    Score Above <span className="text-[#E5CBA9] underline decoration-[#E5CBA9]/50 decoration-wavy">97 Percentile</span> in JEE — Get 100% Money Back!
                  </>
                ) : (
                  <>
                    Secure an All India Rank <span className="text-[#E5CBA9] underline decoration-[#E5CBA9]/50 decoration-wavy">Under 50,000</span> in NEET — Get 100% Money Back!
                  </>
                )}
              </h3>

              {/* Subtitle */}
              <p className="text-xs sm:text-sm md:text-base text-white/90 leading-relaxed font-normal">
                {isJee ? (
                  <>
                    We back our IITian mentorship and test series with complete certainty. Achieve strictly above 97 percentile in JEE Main, and your entire enrollment fee is refunded 100% — plus receive complimentary Advanced support.
                  </>
                ) : (
                  <>
                    Secure an All India Rank under 50,000 or score above 98 percentile in NEET, and get a full 100% fee refund. Prepare with expert IITian mentors who guide your strategy every step of the way.
                  </>
                )}
              </p>

              {/* Threshold Distinction Pill for NEET */}
              {!isJee && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/10 border border-white/20 text-xs text-white">
                  <CheckCircle2 className="w-4 h-4 text-[#E5CBA9] shrink-0" />
                  <span>
                    Dual Qualification: <strong>AIR Under 50,000</strong> or <strong>Above 98 Percentile</strong> in NEET qualifies for 100% Money Back.
                  </span>
                </div>
              )}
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
                    {isJee
                      ? "Score strictly above 97 percentile in JEE for a full 100% refund."
                      : "Achieve an AIR under 50,000 or above 98 percentile for full refund."}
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
                    {isJee ? "Complimentary JEE Advanced Test Series" : "Complimentary NCERT High-Yield Prep"}
                  </h4>
                  <p className="text-xs text-white/80 mt-0.5 leading-snug">
                    {isJee
                      ? "Full-length Advanced test papers with multi-correct and numerical rigor."
                      : "NCERT-strict question bank, biology diagram drills, and revision maps."}
                  </p>
                </div>
              </div>
            </div>
          </div>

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
