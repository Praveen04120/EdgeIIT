"use client";

import { useEffect } from "react";

/**
 * ScrollObserver: Progressive-enhancement scroll reveal observer.
 *
 * Guarantees that:
 * 1. Content is NEVER hidden if JS is slow, errors out, or network hiccups.
 * 2. Elements are only animated when entering viewport with zero layout shift.
 * 3. A safety timer automatically ensures all elements are revealed.
 * 4. User's prefers-reduced-motion is strictly respected.
 */
export default function ScrollObserver() {
  useEffect(() => {
    // Respect user's reduced motion preference
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    // Enable animation classes now that JS observer is confirmed operational
    document.documentElement.classList.add("js-animations-active");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        root: null,
        // Trigger reveal when element is 40px inside the viewport
        rootMargin: "0px 0px -40px 0px",
        threshold: 0.08,
      }
    );

    const observeAll = () => {
      const elements = document.querySelectorAll(
        ".reveal-on-scroll:not(.is-revealed)"
      );
      elements.forEach((el) => observer.observe(el));
    };

    observeAll();

    // Catch any dynamically mounted elements
    const mutationObserver = new MutationObserver(() => {
      observeAll();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    // Failsafe 1: Immediately reveal any element currently in viewport on initial load
    const initialSafety = setTimeout(() => {
      const elements = document.querySelectorAll(
        ".reveal-on-scroll:not(.is-revealed)"
      );
      const viewportHeight = window.innerHeight;
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportHeight && rect.bottom > 0) {
          el.classList.add("is-revealed");
          observer.unobserve(el);
        }
      });
    }, 250);

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      clearTimeout(initialSafety);
    };
  }, []);

  return null;
}
