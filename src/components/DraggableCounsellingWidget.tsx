"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Calendar, X, ExternalLink, Sparkles } from "lucide-react";
import { BOOKING_URL } from "@/data/config";

export default function DraggableCounsellingWidget() {
  // Coordinates relative to viewport window (fixed position)
  // Default to null initially so we can calculate initial bottom-right in useEffect on client
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [bubbleDismissed, setBubbleDismissed] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const widgetRef = useRef<HTMLDivElement>(null);
  const userMovedRef = useRef(false);
  const dragStartRef = useRef<{
    pointerStartX: number;
    pointerStartY: number;
    initialElemX: number;
    initialElemY: number;
    hasMoved: boolean;
  }>({
    pointerStartX: 0,
    pointerStartY: 0,
    initialElemX: 0,
    initialElemY: 0,
    hasMoved: false,
  });

  // Calculate default bottom-right position on client mount (positioned cleanly above bottom FloatingActionBar on mobile)
  useEffect(() => {
    const updateDefaultPos = () => {
      if (userMovedRef.current) return;
      const isMobile = window.innerWidth < 640;
      // When bubble is visible, account for combined width: bubble (~230px mobile, ~270px desktop) + gap (8px) + button (56px)
      const widgetWidth = bubbleDismissed ? (isMobile ? 64 : 70) : (isMobile ? 290 : 330);
      const widgetHeight = 65;
      const marginX = isMobile ? 12 : 24;
      // Mobile bottom bar ("100+ Hours with an IITian Every Month") occupies ~72-80px at bottom; place widget cleanly above it
      const marginY = isMobile ? 88 : 24;

      const defaultX = Math.max(8, window.innerWidth - widgetWidth - marginX);
      const defaultY = Math.max(8, window.innerHeight - widgetHeight - marginY);

      setPosition({ x: defaultX, y: defaultY });
    };

    updateDefaultPos();
    window.addEventListener("resize", updateDefaultPos);
    return () => window.removeEventListener("resize", updateDefaultPos);
  }, [bubbleDismissed]);

  // Open the Calendly booking link in a new tab safely
  const handleOpenBooking = useCallback(() => {
    if (typeof window !== "undefined") {
      window.open(BOOKING_URL, "_blank", "noopener,noreferrer");
    }
  }, []);

  // Pointer down (handles both mouse and touch)
  const handlePointerDown = (e: React.PointerEvent) => {
    // Only drag with left mouse button or touch
    if (e.button !== 0) return;

    // Do not initiate drag if clicking the dismiss 'X' button or 'Book Now'
    if ((e.target as HTMLElement).closest(".widget-dismiss-btn") || (e.target as HTMLElement).closest(".widget-cta-btn")) {
      return;
    }

    const currentX = position?.x ?? (window.innerWidth - 300);
    const currentY = position?.y ?? (window.innerHeight - 100);

    dragStartRef.current = {
      pointerStartX: e.clientX,
      pointerStartY: e.clientY,
      initialElemX: currentX,
      initialElemY: currentY,
      hasMoved: false,
    };

    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;

    const deltaX = e.clientX - dragStartRef.current.pointerStartX;
    const deltaY = e.clientY - dragStartRef.current.pointerStartY;
    const dist = Math.hypot(deltaX, deltaY);

    if (dist > 6) {
      dragStartRef.current.hasMoved = true;
      userMovedRef.current = true;
    }

    if (dragStartRef.current.hasMoved) {
      const elem = widgetRef.current;
      const elemWidth = elem ? elem.offsetWidth : 260;
      const elemHeight = elem ? elem.offsetHeight : 60;
      const margin = 8;

      // Viewport bounds clamping
      const maxX = Math.max(margin, window.innerWidth - elemWidth - margin);
      const maxY = Math.max(margin, window.innerHeight - elemHeight - margin);

      const nextX = Math.min(Math.max(margin, dragStartRef.current.initialElemX + deltaX), maxX);
      const nextY = Math.min(Math.max(margin, dragStartRef.current.initialElemY + deltaY), maxY);

      setPosition({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);

    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    // If it wasn't a drag, handle as a genuine click
    if (!dragStartRef.current.hasMoved) {
      handleOpenBooking();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleOpenBooking();
    }
  };

  // If position not yet calculated, don't flash in wrong spot
  if (!position) return null;

  return (
    <div
      ref={widgetRef}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
      }}
      className={`fixed top-0 left-0 z-50 select-none touch-none cursor-grab ${
        isDragging ? "cursor-grabbing opacity-95 scale-102" : "transition-transform duration-75"
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setIsDragging(false)}
    >
      <div className="flex items-center gap-2">
        {/* Promotional Speech Bubble — Visible on BOTH mobile and desktop */}
        {!bubbleDismissed && (
          <div
            className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-[#FFFDF9] text-[#202124] rounded-2xl shadow-xl border-2 border-[#173F7A]/30 backdrop-blur-md max-w-[210px] xs:max-w-[235px] sm:max-w-[260px] animate-fadeIn"
            onClick={(e) => {
              // Bubble click triggers booking if not dragged
              if (!dragStartRef.current.hasMoved) {
                e.stopPropagation();
                handleOpenBooking();
              }
            }}
          >
            <div className="flex-1 space-y-0.5">
              <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold text-[#173F7A] uppercase tracking-wider">
                <Sparkles className="w-3 h-3 text-[#315C96] flex-shrink-0" />
                <span>Free 1-on-1 Session</span>
              </div>
              <p className="text-[11px] sm:text-xs font-semibold text-[#202124] leading-tight">
                Book a Free Consultation with an IITian
              </p>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleOpenBooking();
              }}
              className="widget-cta-btn px-2 py-1 bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-[10px] font-bold rounded-lg transition-colors flex-shrink-0"
            >
              Book Now
            </button>

            {/* Bubble Dismiss 'X' Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setBubbleDismissed(true);
              }}
              aria-label="Dismiss consultation message"
              className="widget-dismiss-btn p-1 text-slate-400 hover:text-slate-600 rounded-full transition-colors flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Circular Action Button — Generously sized for mobile touch target */}
        <button
          type="button"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label="Book a Free Consultation with an IITian"
          className="relative w-14 h-14 sm:w-15 sm:h-15 rounded-full bg-[#173F7A] text-[#FFFDF9] border-2 border-[#E5CBA9] shadow-2xl flex items-center justify-center hover:bg-[#1E4D8F] hover:scale-105 active:scale-95 transition-all focus:outline-none focus:ring-3 focus:ring-[#315C96] focus:ring-offset-2 flex-shrink-0"
        >
          {/* Subtle pulse ring */}
          <span className="absolute -inset-1 rounded-full bg-[#173F7A]/30 animate-ping opacity-40 pointer-events-none" />

          <Calendar className="w-6 h-6 sm:w-6.5 sm:h-6.5 text-[#E5CBA9] relative z-10" />

          {/* Small notification badge */}
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-[#FFFDF9] rounded-full z-20" />
        </button>
      </div>
    </div>
  );
}
