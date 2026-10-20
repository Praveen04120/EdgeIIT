"use client";

import { useEffect } from "react";

/**
 * ScrollObserver: Ultra-lightweight IntersectionObserver that applies
 * smooth, non-blocking scroll-triggered reveal animations.
 * - Only reveals elements once as they enter the viewport
 * - Respects prefers-reduced-motion
 * - Uses hardware-accelerated transforms (translateY, opacity)
 * - Guarantees zero layout shift and no delay for user interaction
 */
export default function ScrollObserver() {
  useEffect(() => {
    // Respect user's reduced motion preference
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      // Instantly reveal all elements
      document.querySelectorAll(".reveal-on-scroll").forEach((el) => {
        el.classList.add("is-revealed");
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            // Only animate once when entering viewport
            observer.unobserve(entry.target);
          }
        });
      },
      {
        root: null,
        rootMargin: "0px 0px -40px 0px",
        threshold: 0.08,
      }
    );

    const elements = document.querySelectorAll(".reveal-on-scroll");
    elements.forEach((el) => observer.observe(el));

    // Cleanup observer on unmount
    return () => {
      observer.disconnect();
    };
  }, []);

  return null;
}
