"use client";

import React from "react";
import { Calendar, ArrowRight, ShieldCheck, Clock, Users } from "lucide-react";
import { BOOKING_URL } from "@/data/config";

interface FreeCounsellingBannerProps {
  className?: string;
}

export default function FreeCounsellingBanner({ className = "" }: FreeCounsellingBannerProps) {
  const handleOpenBooking = () => {
    if (typeof window !== "undefined") {
      window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <section className={`py-12 sm:py-16 bg-[#FFFDF9] border-y border-[#315C96]/20 relative overflow-hidden ${className}`}>
      {/* Background soft tones */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#E5CBA9]/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-10 w-80 h-80 bg-[#173F7A]/5 rounded-full blur-2xl pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="bg-gradient-to-br from-[#F1E4D2] via-[#FFFDF9] to-[#E5CBA9]/50 rounded-3xl p-6 sm:p-10 md:p-12 border-2 border-[#315C96]/30 shadow-card flex flex-col lg:flex-row items-center justify-between gap-8">
          
          {/* Left Side: Headline & Copy */}
          <div className="space-y-4 max-w-2xl text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#173F7A] text-[#FFFDF9] text-xs font-bold uppercase tracking-wider shadow-xs">
              <Calendar className="w-3.5 h-3.5 text-[#E5CBA9]" />
              <span>Free 1-on-1 Session</span>
            </div>

            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
              Book Free Counselling with an IITian
            </h2>

            <p className="text-sm sm:text-base text-[#202124] leading-relaxed">
              Discuss your preparation challenges, get guidance on your next steps, and understand
              how a structured preparation plan can help you clear backlogs and peak on exam day.
            </p>

            {/* Quick trust metrics */}
            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#202124]/85">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#315C96]" />
                <span>100% Free Consultation</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#315C96]" />
                <span>Quick 20-Min Strategy Call</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#315C96]" />
                <span>IIT Delhi Mentors</span>
              </div>
            </div>
          </div>

          {/* Right Side: Primary CTA Button */}
          <div className="w-full lg:w-auto flex-shrink-0 flex flex-col sm:flex-row lg:flex-col items-center gap-3">
            <button
              onClick={handleOpenBooking}
              className="w-full sm:w-auto lg:w-full px-8 py-4 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-sm sm:text-base transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 group min-h-[50px] border border-[#315C96]"
            >
              <Calendar className="w-5 h-5 text-[#E5CBA9]" />
              <span>Book Free Counselling</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9] group-hover:translate-x-1 transition-transform" />
            </button>

            <span className="text-[11px] text-[#202124]/70 text-center">
              Direct calendar selection &middot; No payment required
            </span>
          </div>

        </div>
      </div>
    </section>
  );
}
