"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, ShieldCheck, AlertCircle, Phone, ArrowLeft, KeyRound, User } from "lucide-react";

interface StudentLoginGateProps {
  onLoginSuccess?: (student?: any) => void;
}

export default function StudentLoginGate({ onLoginSuccess }: StudentLoginGateProps) {
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId.trim() || !password.trim()) {
      setError("Please enter both your Student ID and Password.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: studentId.trim().toUpperCase(),
          password: password.trim(),
        }),
      });

      const data = await res.json();
      if (data.success) {
        if (onLoginSuccess) {
          onLoginSuccess(data.student);
        } else {
          window.location.reload();
        }
      } else {
        setError(data.error || "Invalid Student ID or Password. Please check your credentials.");
      }
    } catch {
      setError("Network connection error. Please check your internet connectivity.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] via-[#F1E4D2]/40 to-[#FFFDF9] flex flex-col justify-between p-4 sm:p-6 text-[#202124]">
      {/* Top back navigation */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to EdgeIIT Homepage</span>
        </Link>

        <a
          href="tel:+917836829289"
          className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#173F7A] transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-[#315C96]" />
          <span>Student Support: +91 78368 29289</span>
        </a>
      </div>

      {/* Main Login Card */}
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="bg-[#FFFDF9] rounded-3xl shadow-xl border border-[#315C96]/20 overflow-hidden">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-6 text-white text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/10 mx-auto flex items-center justify-center p-2 mb-3">
              <Image
                src="/images/logo-horizontal-transparent.png"
                alt="EdgeIIT"
                width={120}
                height={35}
                className="w-auto h-auto object-contain brightness-0 invert"
              />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5CBA9] block">
              Official Student Portal
            </span>
            <h1 className="text-xl font-bold font-display mt-0.5 text-white !text-white">Student Sign In</h1>
            <p className="text-xs text-white/80 mt-1 max-w-xs mx-auto">
              Access your JEE & NEET CBT mock tests, chapter mind maps, and IITian counselling.
            </p>
          </div>

          {/* Form Area */}
          <div className="p-6 sm:p-7 space-y-4">
            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Student ID
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. EDGE-2026-0001"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-mono uppercase bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all"
                  />
                </div>
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Provided in your enrollment confirmation.
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your student password"
                    className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white font-bold text-xs sm:text-sm transition-all shadow-md shadow-[#173F7A]/20 flex items-center justify-center gap-2 disabled:opacity-60 min-h-[46px]"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isSubmitting ? "Authenticating..." : "Sign In to Student Portal"}</span>
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
              <ResumeRegistrationSection
                onResumeSuccess={(token) => {
                  window.location.href = `/student?reg_token=${encodeURIComponent(token)}`;
                }}
              />

              <p className="pt-2">Forgot your student password or need access?</p>
              <div className="flex items-center justify-center gap-1 font-semibold text-[#173F7A]">
                <Phone className="w-3.5 h-3.5 text-[#315C96]" />
                <a href="tel:+917836829289" className="hover:underline">
                  Contact Support: +91 78368 29289
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-7xl w-full mx-auto text-center py-2 text-xs text-slate-400">
        &copy; {new Date().getFullYear()} EdgeIIT. All rights reserved. Secure CBT Examination & Mentorship System.
      </div>
    </div>
  );
}

function ResumeRegistrationSection({ onResumeSuccess }: { onResumeSuccess: (token: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [paymentId, setPaymentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const cleanId = paymentId.trim();

    if (!cleanId || !cleanId.startsWith("pay_")) {
      setNotice("Please enter a valid Razorpay Payment ID starting with 'pay_'.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/student/register/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: cleanId }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        if (data.canRegister && data.registrationToken) {
          onResumeSuccess(data.registrationToken);
        } else if (data.alreadyEnrolled) {
          setNotice(`Account active: ${data.studentId}. Please sign in using your Student ID above.`);
        } else {
          setNotice(data.message || "Payment found. Please proceed.");
        }
      } else {
        setNotice(data.error || "No verified payment found matching this Payment ID.");
      }
    } catch {
      setNotice("Network connection error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-2">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="text-xs font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline transition-colors block mx-auto"
        >
          Paid for a course? Complete or resume registration →
        </button>
      ) : (
        <div className="p-3.5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20 text-left space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#173F7A]">Resume Verified Registration</span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setNotice(null);
              }}
              className="text-[10px] text-slate-400 hover:text-slate-600 font-semibold"
            >
              Cancel
            </button>
          </div>
          <p className="text-[11px] text-slate-600">
            Enter your Razorpay Payment ID from your email or SMS receipt:
          </p>
          <form onSubmit={handleResume} className="space-y-2">
            <input
              type="text"
              required
              value={paymentId}
              onChange={(e) => setPaymentId(e.target.value)}
              placeholder="e.g. pay_Q8x9Y2z3..."
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20"
            />
            {notice && (
              <span className="text-[10px] text-amber-800 font-medium block leading-tight">
                {notice}
              </span>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-1.5 px-3 rounded-lg bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify & Continue Registration"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
