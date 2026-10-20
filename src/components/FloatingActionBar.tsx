"use client";

import React, { useState, useEffect } from "react";
import { ArrowRight, School, MessageSquare } from "lucide-react";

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
      <div className="max-w-4xl mx-auto bg-score-navy-950/95 backdrop-blur-md rounded-2xl sm:rounded-full p-2 border border-white/10 shadow-2xl pointer-events-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="hidden sm:flex items-center gap-3 pl-4">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-bold text-white tracking-wide">
            JEE & NEET Batches &middot; Mentored by IITians &middot; Planned at ~₹750
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => onOpenInquiry("General Program Inquiry")}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <span>Enquire Now</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onOpenInquiry("School Partnership Inquiry")}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 shadow-sm"
          >
            <School className="w-4 h-4" />
            <span>School Partnership</span>
          </button>
        </div>
      </div>
    </div>
  );
}
