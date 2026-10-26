"use client";

import React from "react";
import { ArrowRight, Sparkles, Phone, Calendar, Mail } from "lucide-react";
import { BOOKING_URL, CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";

interface FinalCtaProps {
  onExplorePrograms: () => void;
  onContactTeam: () => void;
}

export default function FinalCta({ onExplorePrograms, onContactTeam }: FinalCtaProps) {
  return (
    <section className="relative py-16 sm:py-24 md:py-32 bg-gradient-to-b from-[#F1E4D2] via-[#E5CBA9]/60 to-[#FFFDF9] overflow-hidden text-center border-t border-[#315C96]/20">
      {/* Decorative background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] sm:w-[600px] h-[200px] sm:h-[300px] bg-[#315C96]/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-4 sm:space-y-6 reveal-on-scroll">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs text-xs font-bold uppercase tracking-wider text-[#173F7A]">
          <Sparkles className="w-3.5 h-3.5 text-[#315C96]" />
          <span>START WITH CERTAINTY</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
          Your Preparation Deserves a Clear Plan.
        </h2>

        <p className="text-sm sm:text-base md:text-lg text-[#202124] max-w-2xl mx-auto font-normal leading-relaxed">
          Book a free 1-on-1 counselling session with an IITian mentor. We’ll review your syllabus, prioritize backlogs, and map out a disciplined schedule.
        </p>

        <div className="pt-2 sm:pt-4 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#173F7A] hover:bg-[#315C96] text-white font-bold text-sm sm:text-base transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 group min-h-[46px]"
          >
            <Calendar className="w-4 h-4 text-[#E5CBA9]" />
            <span>Book Free Counselling</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </a>

          <button
            onClick={onExplorePrograms}
            className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2] border border-[#315C96]/40 text-[#173F7A] font-semibold text-sm sm:text-base transition-all shadow-xs flex items-center justify-center gap-2 min-h-[46px]"
          >
            <span>Explore Programs</span>
          </button>

          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2] border border-[#315C96]/30 text-[#173F7A] font-semibold text-sm sm:text-base transition-all shadow-xs flex items-center justify-center gap-2 min-h-[46px]"
          >
            <Phone className="w-4 h-4 text-[#315C96]" />
            <span>{CONTACT_PHONE}</span>
          </a>

          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#FFFDF9] hover:bg-[#F1E4D2] border border-[#315C96]/30 text-[#173F7A] font-semibold text-sm sm:text-base transition-all shadow-xs flex items-center justify-center gap-2 min-h-[46px]"
          >
            <Mail className="w-4 h-4 text-[#315C96]" />
            <span>{CONTACT_EMAIL}</span>
          </a>
        </div>

        <p className="text-xs text-[#202124]/70 pt-2 sm:pt-3">
          Transparent enrollment &middot; Initial batch planned at ~₹750 &middot; 100+ hours with an IITian every month
        </p>
      </div>
    </section>
  );
}
