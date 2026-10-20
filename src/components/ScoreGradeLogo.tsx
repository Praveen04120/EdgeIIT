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

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      {/* Logo Mark: Scaled neatly without pixel distortion */}
      <div className="relative flex-shrink-0 flex items-center justify-center">
        <Image
          src="/images/logo.png"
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
          <span
            className={`font-display font-extrabold tracking-tight text-xl ${
              isFooter ? "text-white" : "text-score-navy-900"
            }`}
          >
            SCORE<span className="text-score-royal-600">GRADE</span>
          </span>
          <span
            className={`text-[9px] font-semibold tracking-wider uppercase mt-0.5 ${
              isFooter ? "text-slate-400" : "text-slate-500"
            }`}
          >
            JEE & NEET Preparation
          </span>
        </div>
      )}
    </div>
  );
}
