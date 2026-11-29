"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, Download, Calendar } from "lucide-react";

interface MentorshipSlotPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MentorshipSlotPlannerModal({
  isOpen,
  onClose,
}: MentorshipSlotPlannerModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="planner-modal-title"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto overscroll-contain animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] my-auto flex flex-col">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#173F7A] via-[#1E4D8F] to-[#315C96] p-4 sm:p-5 text-white flex items-center justify-between shrink-0">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-[#E5CBA9] text-[10px] sm:text-xs font-bold uppercase tracking-wider">
              <Calendar className="w-3 h-3" />
              <span>Official Mentorship Timetable</span>
            </div>
            <h2 id="planner-modal-title" className="text-base sm:text-lg font-bold font-display text-white !text-white">
              IITian Mentorship — Weekly Slot Planner
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/api/download/mentorship-planner-pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5CBA9] hover:bg-[#d8bc98] text-[#173F7A] font-bold text-xs shadow-sm transition-all"
              title="Download Planner as Landscape PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Download PDF</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Uncropped Image Viewer with smooth scroll */}
        <div className="p-3 sm:p-6 flex-1 min-h-0 overflow-y-auto overflow-x-auto overscroll-contain bg-[#F8FAFC] flex flex-col items-center justify-start">
          <div className="w-full max-w-4xl rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white">
            <Image
              src="/images/mentorship-weekly-slot-planner.jpg"
              alt="EdgeIIT IITian Mentorship Weekly Slot Planner"
              width={1024}
              height={682}
              className="w-full h-auto object-contain block"
            />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 hidden sm:block">
            High-resolution printable schedule for JEE &amp; NEET aspirants.
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <a
              href="/api/download/mentorship-planner-pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Planner (PDF)</span>
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

