"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import { X, Download, Calendar, Clock, CheckCircle2 } from "lucide-react";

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
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[94vh] flex flex-col">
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
              className="p-1.5 rounded-full hover:bg-white/15 text-white/90 hover:text-white transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body: Uncropped Image Viewer with smooth scroll */}
        <div className="p-3 sm:p-6 overflow-y-auto overflow-x-auto bg-[#F8FAFC] flex-1 flex flex-col items-center justify-center min-h-[300px]">
          <div className="w-full max-w-3xl rounded-2xl overflow-hidden border border-slate-200 shadow-md bg-white">
            <Image
              src="/images/mentorship-weekly-slot-planner.jpg"
              alt="EdgeIIT IITian Mentorship Weekly Slot Planner — Mon to Sat 5:00 PM to 9:30 PM (7 slots), Sunday 10:00 AM to 4:30 PM (10 slots) and 5:00 PM to 9:30 PM (7 slots)"
              width={1024}
              height={682}
              className="w-full h-auto object-contain block"
              priority
            />
          </div>

          {/* Quick Schedule Reference Banner below image */}
          <div className="w-full max-w-3xl mt-4 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-700 space-y-2 shadow-xs">
            <div className="flex items-center gap-2 text-[#173F7A] font-bold text-xs uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-[#E5CBA9]" />
              <span>Weekly Schedule Summary</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] sm:text-xs">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Weekdays (Mon &ndash; Sat):</strong> 5:00 PM &ndash; 9:30 PM (7 Mentorship Slots)
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Sunday:</strong> 10:00 AM &ndash; 4:30 PM (10 Slots) + 5:00 PM &ndash; 9:30 PM (7 Slots)
                </span>
              </div>
              <div className="flex items-start gap-2 col-span-1 sm:col-span-2 text-slate-500 pt-1 border-t border-slate-100">
                <span>
                  *Slot Duration: <strong>30 Minutes</strong> &bull; Break Between Slots: <strong>10 Minutes</strong>
                </span>
              </div>
            </div>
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
