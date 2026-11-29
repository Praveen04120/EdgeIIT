"use client";

import React, { useState, useEffect } from "react";
import { X, Lock, AlertCircle, Info, ShieldCheck, KeyRound, Phone, Mail, User } from "lucide-react";
import { CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";
import { normalizeStudentMobile } from "@/lib/phone";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({
  isOpen,
  onClose,
}: LoginModalProps) {
  const [loginMode, setLoginMode] = useState<"studentId" | "phone">("studentId");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  // Reset form error states whenever modal closes
  useEffect(() => {
    if (!isOpen) {
      setError("");
      setStatusNotice(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Strict guard: Never render modal on public homepage unless isOpen is explicitly true
  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loginMode === "studentId") {
      if (!studentId.trim() || !password.trim()) {
        setError("Please enter both your Student ID and your Password.");
        setStatusNotice(null);
        return;
      }
    } else {
      const phoneNorm = normalizeStudentMobile(phone);
      if (!phoneNorm.ok) {
        setError(phoneNorm.error);
        setStatusNotice(null);
        return;
      }
      if (!password.trim()) {
        setError("Please enter your password.");
        setStatusNotice(null);
        return;
      }
    }

    setError("");
    setStatusNotice(null);
    setIsSubmitting(true);

    try {
      const normalizedLoginPhone =
        loginMode === "phone"
          ? (() => {
              const res = normalizeStudentMobile(phone);
              return res.ok ? res.normalized : phone.replace(/\D/g, "");
            })()
          : "";
      const payload =
        loginMode === "studentId"
          ? { studentId: studentId.trim().toUpperCase(), password: password.trim() }
          : { phone: normalizedLoginPhone, password: password.trim() };

      const res = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        onClose();
        window.location.href = "/student";
      } else {
        setStatusNotice(
          data.error ||
            "The credentials could not be verified, or your account could not be found. Please check your details or contact EdgeIIT for assistance."
        );
      }
    } catch {
      setStatusNotice(
        "Network connection error while connecting to student portal. Please check your internet connection."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0C1E38]/80 backdrop-blur-sm animate-fadeIn overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#FFFDF9] rounded-2xl shadow-2xl border border-[#315C96]/30 max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] my-auto flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with prominent, high-contrast close button */}
        <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-white/10 text-[#E5CBA9]">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9]">
                EdgeIIT Portal
              </span>
              <h3 id="login-modal-title" className="text-base sm:text-lg font-bold font-display text-white !text-white">
                Student Portal Login
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white flex items-center justify-center min-w-[36px] min-h-[36px] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Content */}
        <div className="p-5 sm:p-6 space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className="bg-[#F1E4D2]/50 border border-[#315C96]/20 rounded-xl p-3.5 flex items-start gap-3 text-xs text-[#202124]">
            <Info className="w-5 h-5 text-[#315C96] flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold text-[#173F7A] block">
                For Enrolled Students
              </span>
              <p className="leading-relaxed text-[#202124]/80">
                Sign in using your Student ID or registered 10-digit mobile number and password provided upon enrollment.
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4 pt-1">
            {loginMode === "studentId" ? (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#173F7A] mb-1">
                  Student ID
                </label>
                <input
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. EDGE-2026-0001"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#315C96]/30 text-sm text-[#202124] focus:border-[#315C96] focus:ring-2 focus:ring-[#E5CBA9]/40 focus:outline-none transition-all bg-white font-mono uppercase"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Provided in your enrollment confirmation.
                </span>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#173F7A] mb-1">
                  Enter your mobile number
                </label>
                <input
                  type="tel"
                  maxLength={18}
                  value={phone}
                  onChange={(e) => {
                    const norm = normalizeStudentMobile(e.target.value);
                    if (norm.ok) {
                      setPhone(norm.normalized);
                      return;
                    }
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                  }}
                  placeholder="Enter your mobile number"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#315C96]/30 text-sm text-[#202124] focus:border-[#315C96] focus:ring-2 focus:ring-[#E5CBA9]/40 focus:outline-none transition-all bg-white font-mono"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  10-digit mobile number entered during course enrollment.
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#173F7A] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your account password"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#315C96]/30 text-sm text-[#202124] focus:border-[#315C96] focus:ring-2 focus:ring-[#E5CBA9]/40 focus:outline-none transition-all bg-white"
                />
                <KeyRound className="absolute right-3.5 top-2.5 w-4 h-4 text-[#315C96]/60" />
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-500 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" /> <span>{error}</span>
              </p>
            )}

            {statusNotice && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 leading-relaxed space-y-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{statusNotice}</span>
                </div>
                <div className="pt-1 border-t border-amber-200/60 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-slate-700">Need help?</span>
                  <a
                    href={`tel:${CONTACT_PHONE_TEL}`}
                    className="inline-flex items-center gap-1 font-bold text-[#173F7A] hover:underline"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{CONTACT_PHONE}</span>
                  </a>
                  <span className="text-slate-400">·</span>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="inline-flex items-center gap-1 font-bold text-[#173F7A] hover:underline"
                  >
                    <Mail className="w-3 h-3" />
                    <span>{CONTACT_EMAIL}</span>
                  </a>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white font-semibold text-sm transition-colors shadow-sm flex items-center justify-center gap-2 min-h-[44px] disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSubmitting ? "Verifying Credentials..." : "Verify & Access Student Portal"}</span>
            </button>

            <div className="text-center pt-0.5">
              {loginMode === "studentId" ? (
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode("phone");
                    setError("");
                    setStatusNotice(null);
                  }}
                  className="text-xs font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline transition-colors py-1 inline-block"
                >
                  → Login with phone number
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setLoginMode("studentId");
                    setError("");
                    setStatusNotice(null);
                  }}
                  className="text-xs font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline transition-colors py-1 inline-block"
                >
                  ← Login with Student ID
                </button>
              )}
            </div>
          </form>

          <div className="pt-2 border-t border-[#315C96]/15 text-center space-y-1">
            <p className="text-xs text-[#202124]/70">
              Need help or have questions about your batch?
            </p>
            <p className="text-xs font-medium text-[#173F7A]">
              Call <a href={`tel:${CONTACT_PHONE_TEL}`} className="underline hover:text-[#315C96]">{CONTACT_PHONE}</a> or email <a href={`mailto:${CONTACT_EMAIL}`} className="underline hover:text-[#315C96]">{CONTACT_EMAIL}</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
