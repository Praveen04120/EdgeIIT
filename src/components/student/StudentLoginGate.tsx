"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, AlertCircle, Phone, ArrowLeft, KeyRound, User } from "lucide-react";
import { normalizeStudentMobile } from "@/lib/phone";

interface StudentLoginGateProps {
  onLoginSuccess?: (student?: any) => void;
}

export default function StudentLoginGate({ onLoginSuccess }: StudentLoginGateProps) {
  const [loginMode, setLoginMode] = useState<"studentId" | "phone">("studentId");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loginMode === "studentId") {
      if (!studentId.trim() || !password.trim()) {
        setError("Please enter both your Student ID and Password.");
        return;
      }
    } else {
      const phoneNorm = normalizeStudentMobile(phone);
      if (!phoneNorm.ok) {
        setError(phoneNorm.error);
        return;
      }
      if (!password.trim()) {
        setError("Please enter your password.");
        return;
      }
    }

    setError(null);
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
        if (onLoginSuccess) {
          onLoginSuccess(data.student);
        } else {
          window.location.reload();
        }
      } else {
        setError(data.error || "Invalid credentials. Please check your details.");
      }
    } catch {
      setError("Network connection error. Please check your internet connectivity.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F8F4EE] via-[#F1E4D2]/40 to-[#F8F4EE] flex flex-col justify-between p-4 sm:p-6 text-[#202124]">
      {/* Top back navigation */}
      <header className="max-w-7xl w-full mx-auto flex items-center justify-between">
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
      </header>

      {/* Main Login Card */}
      <main className="w-full max-w-md mx-auto my-auto">
        <div className="bg-[#FFFDF9] rounded-3xl shadow-xl border border-[#315C96]/20 overflow-hidden">
          {/* Card Header */}
          <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-6 text-white text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/10 mx-auto flex items-center justify-center p-2 mb-3">
              <Image
                src="/images/logo-horizontal-transparent.png"
                alt="EdgeIIT"
                width={120}
                height={35}
                priority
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
              {loginMode === "studentId" ? (
                <div>
                  <label htmlFor="student-id" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Student ID
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="student-id"
                      name="studentId"
                      type="text"
                      required
                      autoComplete="username"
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
              ) : (
                <div>
                  <label htmlFor="phone-number" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Enter your mobile number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      id="phone-number"
                      name="phone"
                      type="tel"
                      required
                      autoComplete="tel"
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
                      className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all"
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    10-digit mobile number entered during course enrollment.
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="student-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    id="student-password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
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

              <div className="text-center pt-0.5">
                {loginMode === "studentId" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLoginMode("phone");
                      setError(null);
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
                      setError(null);
                    }}
                    className="text-xs font-semibold text-[#173F7A] hover:text-[#315C96] hover:underline transition-colors py-1 inline-block"
                  >
                    ← Login with Student ID
                  </button>
                )}
              </div>
            </form>

            <div className="pt-4 border-t border-slate-100 text-center space-y-2 text-xs text-slate-500">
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
      </main>

      {/* Footer */}
      <footer className="max-w-7xl w-full mx-auto text-center py-2 text-xs text-slate-600">
        &copy; {new Date().getFullYear()} EdgeIIT. All rights reserved. Secure CBT Examination & Mentorship System.
      </footer>
    </div>
  );
}
