"use client";

import React from "react";
import Image from "next/image";

interface ScoreGradeLogoProps {
  className?: string;
  variant?: "header" | "footer" | "hero";
  showText?: boolean;
}

export default function ScoreGradeLogo({
  className = "",
  variant = "header",
  showText = true,
}: ScoreGradeLogoProps) {
  const isFooter = variant === "footer";

  if (isFooter) {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        {/* Authentic Transparent ScoreGrade Logo for Footer — Original Icon & Lettering with Transparent Background */}
        <div className="relative flex-shrink-0 flex items-center">
          <Image
            src="/images/logo-footer-transparent.png"
            alt="ScoreGrade Logo"
            width={160}
            height={52}
            className="h-11 sm:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            priority
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 select-none flex-shrink-0 ${className}`}>
      {/* Logo Mark: Scaled with transparent background & unclipped proportions */}
      <div className="relative flex-shrink-0 flex items-center justify-center py-0.5">
        <Image
          src="/images/logo-mark-transparent.png"
          alt="ScoreGrade Logo"
          width={53}
          height={44}
          className="h-8 sm:h-9 md:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
          priority
        />
      </div>

      {/* Brand Typography with comfortable line-height so text is never clipped */}
      {showText && (
        <div className="flex flex-col justify-center py-0.5 whitespace-nowrap">
          <span className="font-display font-extrabold tracking-tight text-lg sm:text-xl text-[#173F7A] leading-tight">
            SCORE<span className="text-[#315C96]">GRADE</span>
          </span>
          <span className="text-[9px] font-semibold tracking-wider uppercase text-[#202124]/70 leading-normal mt-0.5">
            JEE & NEET Preparation
          </span>
        </div>
      )}
    </div>
  );
}
