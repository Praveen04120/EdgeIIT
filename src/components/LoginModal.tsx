"use client";

import React, { useState, useEffect } from "react";
import { X, Lock, AlertCircle, Info, ShieldCheck, KeyRound } from "lucide-react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenInquiry: () => void;
}

export default function LoginModal({
  isOpen,
  onClose,
  onOpenInquiry,
}: LoginModalProps) {
  const [studentId, setStudentId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim() || !pin.trim()) {
      setError("Please enter both your Student ID and your Access PIN.");
      setStatusNotice(null);
      return;
    }

    setError("");
    // Portal not yet live — show honest status
    setStatusNotice(
      "The student portal is currently available to enrolled students through affiliated schools. If you believe you should have access and are having trouble signing in, please reach out to us through the inquiry form below."
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-score-navy-950/70 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-score-navy-900 to-score-royal-800 px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/10 text-score-cyan-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-score-cyan-300">
                School-Partnered Portal
              </span>
              <h3 id="login-modal-title" className="text-lg font-bold font-display">
                Student Portal Login
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full hover:bg-white/10 transition-colors text-slate-200 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Informative notice card */}
        <div className="p-6 space-y-4">
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-slate-700">
            <Info className="w-5 h-5 text-score-royal-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold text-score-navy-900 block">
                For Enrolled Students
              </span>
              <p className="leading-relaxed text-slate-600">
                Sign in using the credentials you received when you joined a ScoreGrade batch program.
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Student ID or Registered Mobile
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. SG-2026-XXXX or 9876543210"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Security PIN / Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter 6-digit access PIN"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100 focus:outline-none transition-all"
                />
                <KeyRound className="absolute right-3.5 top-2.5 w-4 h-4 text-slate-400" />
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-500 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {error}
              </p>
            )}

            {statusNotice && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 leading-relaxed flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>{statusNotice}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-score-navy-900 hover:bg-score-royal-700 text-white font-semibold text-sm transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify & Access Student Portal</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500 mb-2">
              Not yet enrolled or want to learn more about our programs?
            </p>
            <button
              onClick={() => {
                onClose();
                onOpenInquiry();
              }}
              className="text-xs font-semibold text-score-royal-600 hover:text-score-royal-700 hover:underline"
            >
              Enquire About School Program Enrollment &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
