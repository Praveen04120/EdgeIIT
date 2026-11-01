"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  User,
  Phone,
  Mail,
  Lock,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

interface StudentRegistrationFlowProps {
  token: string;
  onRegistrationComplete: (studentData: any) => void;
}

export default function StudentRegistrationFlow({
  token,
  onRegistrationComplete,
}: StudentRegistrationFlowProps) {
  const [loading, setLoading] = useState(true);
  const [verifyingError, setVerifyingError] = useState<string | null>(null);
  const [tokenData, setTokenData] = useState<any>(null);

  // Form states
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Issued credentials state (confirmation screen)
  const [issuedCredentials, setIssuedCredentials] = useState<{
    studentId: string;
    temporaryPassword?: string;
    fullName: string;
    courseName: string;
    batchName: string;
  } | null>(null);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 1. Verify token on mount
  useEffect(() => {
    let isMounted = true;

    async function verify() {
      try {
        setLoading(true);
        const res = await fetch(`/api/student/register/verify?token=${encodeURIComponent(token)}`);
        const data = await res.json();

        if (!isMounted) return;

        if (res.ok && data.success) {
          setTokenData(data);
          if (data.alreadyRegistered && data.existingStudentId) {
            setIssuedCredentials({
              studentId: data.existingStudentId,
              fullName: data.studentName || "EdgeIIT Student",
              courseName: data.courseName || "EdgeIIT Prep",
              batchName: data.batchName || "Standard Cohort",
            });
          }
          if (data.prefillPhone) setMobileNumber(data.prefillPhone.replace(/\D/g, "").slice(-10));
          if (data.prefillEmail) setEmail(data.prefillEmail);
        } else {
          setVerifyingError(
            data.error || "The registration link has expired. Please verify your payment to resume."
          );
        }
      } catch {
        if (isMounted) {
          setVerifyingError("Unable to verify registration session. Please check your network.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    verify();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Copy to clipboard helper
  const copyToClipboard = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  // Submit registration form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanPhone = mobileNumber.replace(/\D/g, "");

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError("Please enter your complete legal name (minimum 2 characters).");
      return;
    }

    if (cleanPhone.length !== 10) {
      setFormError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          fullName: fullName.trim(),
          phone: cleanPhone,
          email: email.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setIssuedCredentials({
          studentId: data.studentId,
          temporaryPassword: data.temporaryPassword,
          fullName: data.fullName,
          courseName: data.courseName || tokenData?.courseName || "EdgeIIT Prep",
          batchName: data.batchName || tokenData?.batchName || "Standard Cohort",
        });
      } else {
        setFormError(data.error || "Failed to complete registration. Please try again.");
      }
    } catch {
      setFormError("Network communication error. Please check your internet connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // View A: Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-[#315C96]/20 shadow-xl max-w-sm w-full text-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#173F7A] animate-spin mx-auto" />
          <h2 className="text-base font-bold text-[#173F7A]">Verifying Payment & Enrollment...</h2>
          <p className="text-xs text-slate-500">
            Securely confirming your Razorpay transaction reference.
          </p>
        </div>
      </div>
    );
  }

  // View B: Error / Expired Token State
  if (verifyingError) {
    return (
      <div className="min-h-screen bg-[#FFFDF9] flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl border border-red-200 shadow-xl max-w-md w-full text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-red-900">Registration Link Invalid or Expired</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{verifyingError}</p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            <Link
              href="/student"
              className="px-4 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs font-bold transition-all"
            >
              Go to Student Sign In
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // View C: Confirmation Screen (Student ID and Password issued)
  if (issuedCredentials) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] via-[#F1E4D2]/40 to-[#FFFDF9] flex flex-col items-center justify-center p-4 sm:p-6 text-[#202124]">
        <div className="w-full max-w-lg mx-auto bg-white rounded-3xl shadow-2xl border border-[#315C96]/20 overflow-hidden animate-scaleUp">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] p-6 text-white text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/10 mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-300" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5CBA9] block">
              Enrollment Confirmed
            </span>
            <h1 className="text-xl sm:text-2xl font-bold font-display mt-0.5 text-white !text-white">
              Welcome to EdgeIIT, {issuedCredentials.fullName}!
            </h1>
            <p className="text-xs text-white/85 mt-1 max-w-sm mx-auto">
              Your enrollment for <span className="font-semibold text-white">{issuedCredentials.courseName}</span> has been verified and your credentials are now active.
            </p>
          </div>

          {/* Credentials Card */}
          <div className="p-6 sm:p-8 space-y-6">
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold block">Important Security Notice:</span>
                <p className="leading-relaxed">
                  Please copy and securely record your Student ID and temporary password below. You will use these credentials whenever you sign in to access your CBT mock test series and IITian mentorship.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Student ID */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Student ID
                  </span>
                  <span className="text-lg font-mono font-extrabold text-[#173F7A]">
                    {issuedCredentials.studentId}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(issuedCredentials.studentId, "student_id")}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 transition-all"
                >
                  {copiedKey === "student_id" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              {/* Temporary Password (if generated) */}
              {issuedCredentials.temporaryPassword && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Generated Password
                    </span>
                    <span className="text-lg font-mono font-extrabold text-slate-900">
                      {issuedCredentials.temporaryPassword}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      copyToClipboard(issuedCredentials.temporaryPassword!, "password")
                    }
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 shadow-xs flex items-center gap-1.5 transition-all"
                  >
                    {copiedKey === "password" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Password</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Primary Action Button */}
            <button
              onClick={() => onRegistrationComplete(issuedCredentials)}
              className="w-full py-3.5 px-6 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-sm shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all active:scale-98"
            >
              <span>Continue to Student Portal</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // View D: Registration Form
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#FFFDF9] via-[#F1E4D2]/40 to-[#FFFDF9] flex flex-col justify-between p-4 sm:p-6 text-[#202124]">
      {/* Top Bar */}
      <div className="max-w-7xl w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="text-xs font-semibold text-[#173F7A] hover:underline transition-colors"
        >
          ← Return to EdgeIIT Homepage
        </Link>
        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>
            {tokenData?.amountPaise !== undefined
              ? tokenData.amountPaise === 0
                ? "Enrollment Verified (100% Coupon Discount / ₹0 Paid)"
                : `Payment Verified (₹${tokenData.amountPaise / 100} Paid)`
              : "Payment Verified"}
          </span>
        </span>
      </div>

      {/* Main Form Card */}
      <div className="w-full max-w-md mx-auto my-auto">
        <div className="bg-[#FFFDF9] rounded-3xl shadow-xl border border-[#315C96]/20 overflow-hidden">
          {/* Header */}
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
              Official Student Registration
            </span>
            <h1 className="text-xl font-bold font-display mt-0.5 text-white !text-white">Complete Your Enrollment</h1>
            <p className="text-xs text-white/80 mt-1 max-w-xs mx-auto">
              Please enter your details to generate your official Student ID and portal credentials.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4">
            {/* Course Summary Banner */}
            <div className="p-3 rounded-2xl bg-[#F1E4D2]/50 border border-[#315C96]/20 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 text-[10px] block font-bold uppercase tracking-wider">
                  Selected Course
                </span>
                <span className="font-bold text-[#173F7A]">{tokenData?.courseName}</span>
              </div>
              <span className="font-extrabold text-[#173F7A] bg-white px-2.5 py-1 rounded-lg border border-[#315C96]/15">
                {tokenData?.amountPaise !== undefined
                  ? tokenData.amountPaise === 0
                    ? "FREE"
                    : `₹${tokenData.amountPaise / 100}`
                  : "₹750"}
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label
                htmlFor="reg-full-name"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Student Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all font-medium"
                />
              </div>
            </div>

            {/* Mobile Number */}
            <div>
              <label
                htmlFor="reg-mobile"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Student Mobile Number <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 text-slate-500 text-xs font-bold">
                  <span>+91</span>
                </div>
                <input
                  id="reg-mobile"
                  type="tel"
                  required
                  maxLength={10}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="9876543210"
                  className="w-full pl-12 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all font-mono font-medium"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Required for batch notifications & CBT performance SMS updates.
              </span>
            </div>

            {/* Email (Optional) */}
            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                Email Address <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] transition-all font-medium"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-xs sm:text-sm transition-all shadow-md active:scale-98 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#E5CBA9]" />
                    <span>Generating Student Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Student ID & Credentials</span>
                    <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Footer Info */}
      <div className="max-w-7xl w-full mx-auto text-center text-[11px] text-slate-400 pt-4">
        Need assistance? Call EdgeIIT Student Admissions:{" "}
        <a href="tel:+917836829289" className="font-semibold text-slate-600 hover:underline">
          +91 78368 29289
        </a>
      </div>
    </div>
  );
}
