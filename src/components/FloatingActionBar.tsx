"use client";

import React, { useState, useEffect } from "react";
import { Phone, X, Compass, Mail } from "lucide-react";
import { CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";

interface FloatingActionBarProps {
  onOpenInquiry?: (program?: string) => void;
  onExplorePrograms?: () => void;
}

export default function FloatingActionBar({
  onOpenInquiry,
  onExplorePrograms,
}: FloatingActionBarProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Appear smoothly once user scrolls past initial hero area (350px)
      setVisible(window.scrollY > 350);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  if (!visible || dismissed) return null;

  const handleProgramsClick = (e: React.MouseEvent) => {
    if (onExplorePrograms) {
      e.preventDefault();
      onExplorePrograms();
    }
  };

  return (
    <aside
      aria-label="Quick Navigation"
      className="fixed bottom-2 sm:bottom-3 inset-x-0 z-30 px-2.5 sm:px-4 pointer-events-none flex justify-center pb-[max(0rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto bg-[#173F7A]/95 backdrop-blur-md rounded-2xl sm:rounded-full py-1.5 px-2.5 sm:px-4 border border-[#315C96]/40 shadow-xl flex items-center justify-between gap-2 sm:gap-4 max-w-full sm:max-w-2xl lg:max-w-3xl transition-all duration-300 animate-fadeIn">
        
        {/* Promotional Message — Desktop / Tablet */}
        <div className="hidden sm:flex items-center gap-2.5 pl-1.5 flex-shrink-0">
          <span className="w-2 h-2 rounded-full bg-[#E5CBA9] animate-pulse flex-shrink-0" />
          <span className="text-xs font-bold text-white tracking-wide">
            100+ Hours with an IITian Every Month &middot; Planned at ~₹750
          </span>
        </div>

        {/* Promotional Message — Mobile (< 640px) */}
        <div className="flex sm:hidden items-center gap-1.5 pl-1 min-w-0 flex-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#E5CBA9] animate-pulse flex-shrink-0" />
          <span className="text-[11px] font-bold text-white truncate">
            IITian Mentorship &middot; ~₹750
          </span>
        </div>

        {/* Quick-Navigation Links */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {/* Explore Programs */}
          <a
            href="#programs"
            onClick={handleProgramsClick}
            className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-[#E5CBA9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-[11px] sm:text-xs transition-colors flex items-center gap-1 shadow-xs whitespace-nowrap min-h-[30px]"
          >
            <Compass className="w-3 h-3 text-[#173F7A] hidden xs:inline" />
            <span>Explore Programs</span>
          </a>

          {/* About Us */}
          <a
            href="#about"
            className="hidden sm:inline-flex px-2.5 py-1 sm:py-1.5 rounded-full text-white/90 hover:text-white hover:bg-white/10 font-semibold text-xs transition-colors whitespace-nowrap min-h-[30px] items-center"
          >
            <span>About Us</span>
          </a>

          {/* Call Us — Direct phone dialler link with verified number */}
          <a
            href={`tel:${CONTACT_PHONE_TEL}`}
            className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-[11px] sm:text-xs transition-colors flex items-center gap-1 whitespace-nowrap min-h-[30px]"
            title={`Call EdgeIIT admissions at ${CONTACT_PHONE_TEL}`}
          >
            <Phone className="w-3 h-3 text-[#E5CBA9]" />
            <span>Call Us</span>
          </a>

          {/* Email Us */}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="hidden md:inline-flex px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold text-[11px] sm:text-xs transition-colors items-center gap-1 whitespace-nowrap min-h-[30px]"
            title={`Email EdgeIIT at ${CONTACT_EMAIL}`}
          >
            <Mail className="w-3 h-3 text-[#E5CBA9]" />
            <span>Email</span>
          </a>

          {/* Dismiss button */}
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss quick navigation bar"
            className="p-1 sm:p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors ml-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>
    </aside>
  );
}
