"use client";

import React, { useState, useEffect } from "react";
import { X, CheckCircle2, AlertCircle, Send, BookOpen, Phone, Mail } from "lucide-react";
import { CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProgram?: string;
}

function normalizeProgram(val?: string): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (trimmed === "JEE — Class 11" || trimmed === "JEE — Class 11 Batch") return "JEE — Class 11";
  if (trimmed === "JEE — Class 12" || trimmed === "JEE — Class 12 Batch") return "JEE — Class 12";
  if (trimmed === "JEE — Dropper" || trimmed === "JEE — Dropper Batch") return "JEE — Dropper";
  if (trimmed === "NEET — Class 11" || trimmed === "NEET — Class 11 Batch") return "NEET — Class 11";
  if (trimmed === "NEET — Class 12" || trimmed === "NEET — Class 12 Batch") return "NEET — Class 12";
  if (trimmed === "NEET — Dropper" || trimmed === "NEET — Dropper Batch") return "NEET — Dropper";
  if (trimmed === "General Guidance Inquiry") return "General Guidance Inquiry";
  return "";
}

export default function InquiryModal({
  isOpen,
  onClose,
  initialProgram = "",
}: InquiryModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [program, setProgram] = useState(normalizeProgram(initialProgram));
  const [currentClass, setCurrentClass] = useState("");
  const [message, setMessage] = useState("");

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    setProgram(normalizeProgram(initialProgram));
  }, [initialProgram, isOpen]);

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

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!name.trim()) {
      newErrors.name = "Please enter your full name";
    } else if (name.trim().length < 3) {
      newErrors.name = "Name must be at least 3 characters";
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (!cleanPhone) {
      newErrors.phone = "Please enter your 10-digit mobile number";
    } else if (cleanPhone.length !== 10) {
      newErrors.phone = "Please enter a valid 10-digit mobile number";
    }

    if (!program || program.trim() === "") {
      newErrors.program = "Please select a target program";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ""),
          program,
          currentClass: currentClass.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => null);

      if (res.ok && data?.success) {
        setIsSubmitted(true);
      } else {
        setServerError(
          data?.error ||
            "Unable to submit inquiry at this moment. Please try again or call us at +91 78368 29289."
        );
      }
    } catch {
      setServerError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setProgram("");
    setCurrentClass("");
    setMessage("");
    setErrors({});
    setServerError(null);
    setIsSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0C1E38]/80 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg bg-[#FFFDF9] rounded-2xl shadow-2xl overflow-hidden border border-[#315C96]/30 animate-scaleUp max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header bar with high-contrast close button */}
        <div className="bg-gradient-to-r from-[#173F7A] to-[#315C96] px-5 sm:px-6 py-4 sm:py-5 text-white flex items-center justify-between flex-shrink-0">
          <div className="flex-1 min-w-0 pr-4">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#E5CBA9] block">
              JEE & NEET Mentorship
            </span>
            <h3
              id="inquiry-modal-title"
              className="text-lg sm:text-xl font-bold font-display mt-0.5 !text-white text-white drop-shadow-xs"
              style={{ color: "#FFFFFF" }}
            >
              Program Inquiry
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body with scrollable content */}
        <div className="p-5 sm:p-6 overflow-y-auto">
          {isSubmitted ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-score-navy-900">
                Inquiry Received!
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                Thank you, <strong className="text-slate-900">{name}</strong>. We have received your inquiry for{" "}
                <span className="font-semibold text-score-royal-600">{program}</span>.
                Our team will reach out to you shortly.
              </p>
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-slate-600 text-left space-y-2">
                <p className="font-semibold text-score-navy-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-score-royal-600" />
                  What Happens Next:
                </p>
                <p>
                  An EdgeIIT academic counselor will contact you on your registered mobile number to discuss batch schedules, IITian mentor pairing, and next steps.
                </p>
                <div className="pt-2 border-t border-blue-200/60 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-slate-700">Immediate assistance:</span>
                  <a href={`tel:${CONTACT_PHONE_TEL}`} className="inline-flex items-center gap-1 font-bold text-score-royal-700 hover:underline">
                    <Phone className="w-3 h-3" />
                    <span>{CONTACT_PHONE}</span>
                  </a>
                  <span className="text-slate-300">·</span>
                  <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center gap-1 font-bold text-score-royal-700 hover:underline">
                    <Mail className="w-3 h-3" />
                    <span>{CONTACT_EMAIL}</span>
                  </a>
                </div>
              </div>
              <button
                onClick={resetForm}
                className="mt-4 w-full py-3 px-6 rounded-xl bg-score-navy-900 text-white font-medium hover:bg-score-royal-700 transition-colors shadow-sm min-h-[44px]"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Fill in your details below. Our academic team will connect with you to guide your program selection and answer preparation questions.
              </p>

              {/* Name */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors({ ...errors, name: "" });
                    if (serverError) setServerError(null);
                  }}
                  placeholder="e.g. Aryan Sharma"
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none transition-all ${
                    errors.name
                      ? "border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-400"
                      : "border-slate-200 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100"
                  }`}
                />
                {errors.name && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.name}
                  </p>
                )}
              </div>

              {/* Mobile Phone */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  10-Digit Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-sm text-slate-400 font-medium">
                    +91
                  </span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (errors.phone) setErrors({ ...errors, phone: "" });
                      if (serverError) setServerError(null);
                    }}
                    placeholder="9876543210"
                    className={`w-full pl-12 pr-4 py-2.5 rounded-xl border text-sm text-slate-800 focus:outline-none transition-all ${
                      errors.phone
                        ? "border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-400"
                        : "border-slate-200 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100"
                    }`}
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.phone}
                  </p>
                )}
              </div>

              {/* Program Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Target Program <span className="text-red-500">*</span>
                </label>
                <select
                  value={program}
                  onChange={(e) => {
                    setProgram(e.target.value);
                    if (errors.program) setErrors({ ...errors, program: "" });
                    if (serverError) setServerError(null);
                  }}
                  className={`w-full px-4 py-2.5 rounded-xl border text-sm text-slate-800 bg-white focus:outline-none transition-all ${
                    errors.program
                      ? "border-red-400 bg-red-50/30 focus:ring-2 focus:ring-red-400"
                      : "border-slate-200 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100"
                  }`}
                >
                  <option value="">Select Target Program</option>
                  <optgroup label="JEE Programs">
                    <option value="JEE — Class 11">JEE — Class 11 Batch</option>
                    <option value="JEE — Class 12">JEE — Class 12 Batch</option>
                    <option value="JEE — Dropper">JEE — Dropper Batch</option>
                  </optgroup>
                  <optgroup label="NEET Programs">
                    <option value="NEET — Class 11">NEET — Class 11 Batch</option>
                    <option value="NEET — Class 12">NEET — Class 12 Batch</option>
                    <option value="NEET — Dropper">NEET — Dropper Batch</option>
                  </optgroup>
                  <optgroup label="General Mentorship">
                    <option value="General Guidance Inquiry">1-on-1 Mentorship & Backlog Planning</option>
                  </optgroup>
                </select>
                {errors.program && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {errors.program}
                  </p>
                )}
              </div>

              {/* Optional Current School / Grade */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Current School or Institution <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={currentClass}
                  onChange={(e) => {
                    setCurrentClass(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  placeholder="e.g. Class 11 / Class 12 / Dropper"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100 focus:outline-none transition-all"
                />
              </div>

              {/* Optional Message */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Specific Questions or Backlogs <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (serverError) setServerError(null);
                  }}
                  placeholder="Tell us any specific weak topics, backlogs, or study goals..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:border-score-royal-500 focus:ring-2 focus:ring-score-royal-100 focus:outline-none transition-all resize-none"
                />
              </div>

              {/* Server Error Message */}
              {serverError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{serverError}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm disabled:opacity-60 min-h-[44px]"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit Inquiry</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
