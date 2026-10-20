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
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Logo Mark: Scaled neatly with transparent background */}
      <div className="relative flex-shrink-0 flex items-center justify-center">
        <Image
          src="/images/logo-mark-transparent.png"
          alt="ScoreGrade Logo"
          width={44}
          height={44}
          className="h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
          priority
        />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display font-extrabold tracking-tight text-xl text-score-navy-900">
            SCORE<span className="text-score-royal-600">GRADE</span>
          </span>
          <span className="text-[9px] font-semibold tracking-wider uppercase mt-0.5 text-slate-500">
            JEE & NEET Preparation
          </span>
        </div>
      )}
    </div>
  );
}
