"use client";

import React from "react";
import Image from "next/image";

interface EdgeIITLogoProps {
  className?: string;
  variant?: "header" | "footer" | "hero";
  showText?: boolean;
}

export function EdgeIITLogo({
  className = "",
  variant = "header",
  showText = true,
}: EdgeIITLogoProps) {
  const isFooter = variant === "footer";

  if (isFooter) {
    return (
      <div className={`inline-flex items-center select-none ${className}`}>
        {/* Authentic Transparent EdgeIIT Logo for Dark Footer */}
        <div className="relative flex-shrink-0 flex items-center">
          <Image
            src="/images/logo-footer-transparent.png"
            alt="EdgeIIT (Edge IIT) — JEE & NEET Exam Preparation & Mentorship"
            width={180}
            height={53}
            className="h-11 sm:h-12 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            priority
          />
        </div>
      </div>
    );
  }

  // Header / default variant
  return (
    <div className={`inline-flex items-center select-none flex-shrink-0 ${className}`}>
      {showText ? (
        <div className="relative flex-shrink-0 flex items-center py-0.5">
          <Image
            src="/images/logo-horizontal-transparent.png"
            alt="EdgeIIT (Edge IIT) — JEE & NEET Exam Preparation & Mentorship"
            width={180}
            height={53}
            className="h-9 sm:h-10 md:h-11 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            priority
          />
        </div>
      ) : (
        <div className="relative flex-shrink-0 flex items-center justify-center py-0.5">
          <Image
            src="/images/logo-mark-transparent.png"
            alt="EdgeIIT (Edge IIT) — JEE & NEET Exam Preparation & Mentorship"
            width={53}
            height={47}
            className="h-8 sm:h-9 md:h-10 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            priority
          />
        </div>
      )}
    </div>
  );
}

export default EdgeIITLogo;
