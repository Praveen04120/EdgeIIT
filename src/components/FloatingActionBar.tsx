"use client";

import React, { useState, useEffect } from "react";
import { ArrowRight, Phone } from "lucide-react";

interface FloatingActionBarProps {
  onOpenInquiry: (program?: string) => void;
  onExplorePrograms: () => void;
}

export default function FloatingActionBar({
  onOpenInquiry,
  onExplorePrograms,
}: FloatingActionBarProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show once scrolled past hero
      setVisible(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 p-2 sm:p-3 pointer-events-none animate-fadeIn">
      <div className="max-w-3xl mx-auto bg-score-navy-950/95 backdrop-blur-md rounded-2xl sm:rounded-full p-2 border border-white/10 shadow-2xl pointer-events-auto flex items-center justify-between gap-2">
        <div className="hidden sm:flex items-center gap-3 pl-4">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold text-white tracking-wide">
            JEE & NEET &middot; Mentored by IITians &middot; Planned at ~₹750
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <a
            href="tel:+917836829289"
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 min-h-[40px]"
          >
            <Phone className="w-3.5 h-3.5 text-emerald-400" />
            <span>+91 78368 29289</span>
          </a>

          <button
            onClick={() => onOpenInquiry("General Guidance Inquiry")}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-score-royal-500 hover:bg-score-royal-400 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-sm min-h-[40px]"
          >
            <span>Enquire Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
