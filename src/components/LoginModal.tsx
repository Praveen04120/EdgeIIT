"use client";

import React, { useState, useEffect } from "react";
import { X, Lock, AlertCircle, Info, ShieldCheck, KeyRound, Phone } from "lucide-react";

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
  const [password, setPassword] = useState("");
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
    if (!studentId.trim() || !password.trim()) {
      setError("Please enter both your Student ID and your Password.");
      setStatusNotice(null);
      return;
    }

    setError("");
    // Clear friendly error message explaining account could not be verified
    setStatusNotice(
      "The Student ID or password could not be verified, or your account could not be found. Please check your credentials or contact ScoreGrade for assistance."
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-score-navy-950/75 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with prominent, high-contrast close button */}
        <div className="bg-gradient-to-r from-score-navy-900 to-score-royal-800 px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/10 text-score-cyan-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-score-cyan-300">
                ScoreGrade Portal
              </span>
              <h3 id="login-modal-title" className="text-base sm:text-lg font-bold font-display">
                Student Portal Login
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white flex items-center justify-center min-w-[36px] min-h-[36px]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto">
          <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 flex items-start gap-3 text-xs text-slate-700">
            <Info className="w-5 h-5 text-score-royal-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold text-score-navy-900 block">
                For Enrolled Students
              </span>
              <p className="leading-relaxed text-slate-600">
                Sign in using the Student ID and Password provided upon your enrollment confirmation.
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Student ID
              </label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. SG-2026-XXXX"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100 focus:outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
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
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 leading-relaxed space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{statusNotice}</span>
                </div>
                <div className="pt-1 border-t border-amber-200/60 flex items-center gap-2">
                  <span className="font-semibold text-slate-700">Need help?</span>
                  <a
                    href="tel:+917836829289"
                    className="inline-flex items-center gap-1 font-bold text-score-royal-700 hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    <span>+91 78368 29289</span>
                  </a>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-score-navy-900 hover:bg-score-royal-700 text-white font-semibold text-sm transition-colors shadow-sm flex items-center justify-center gap-2 min-h-[44px]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify & Access Student Portal</span>
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 text-center space-y-2">
            <p className="text-xs text-slate-500">
              Not yet enrolled or have questions about our programs?
            </p>
            <button
              onClick={() => {
                onClose();
                onOpenInquiry();
              }}
              className="text-xs font-semibold text-score-royal-600 hover:text-score-royal-700 hover:underline"
            >
              Submit a Program Inquiry &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
