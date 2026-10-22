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
        // Generous margin ensures elements fade in smoothly before/as they enter view
        rootMargin: "60px 0px 60px 0px",
        threshold: 0,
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

    // Failsafe 1: Reveal any element currently in viewport after initial render
    const initialSafety = setTimeout(() => {
      const elements = document.querySelectorAll(
        ".reveal-on-scroll:not(.is-revealed)"
      );
      const viewportHeight = window.innerHeight;
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < viewportHeight + 100 && rect.bottom > -100) {
          el.classList.add("is-revealed");
          observer.unobserve(el);
        }
      });
    }, 400);

    // Failsafe 2: Final safety check - guarantee absolutely NO element remains hidden
    const finalSafety = setTimeout(() => {
      document
        .querySelectorAll(".reveal-on-scroll:not(.is-revealed)")
        .forEach((el) => {
          el.classList.add("is-revealed");
        });
    }, 2500);

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      clearTimeout(initialSafety);
      clearTimeout(finalSafety);
    };
  }, []);

  return null;
}
