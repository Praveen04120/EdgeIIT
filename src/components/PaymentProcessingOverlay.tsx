"use client";

import React from "react";
import {
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
  Phone,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";

export type PaymentProcessingStage =
  | "received"
  | "verifying"
  | "account_setup"
  | "redirecting"
  | "delayed"
  | "error";

interface PaymentProcessingOverlayProps {
  isOpen: boolean;
  stage: PaymentProcessingStage;
  programName: string;
  orderId?: string | null;
  paymentId?: string | null;
  amountInr?: number | null;
  statusMessage?: string | null;
  errorMessage?: string | null;
  isRetrying?: boolean;
  onRetryVerification?: () => void;
  onDismissError?: () => void;
  redirectUrl?: string | null;
}

const PROGRESS_STEPS = [
  { key: "received", label: "Payment Received" },
  { key: "verifying", label: "Verifying Payment" },
  { key: "account_setup", label: "Account Setup" },
  { key: "id_gen", label: "Student ID Generation" },
  { key: "activated", label: "Batch Access Activated" },
] as const;

export default function PaymentProcessingOverlay({
  isOpen,
  stage,
  programName,
  orderId,
  paymentId,
  amountInr,
  statusMessage,
  errorMessage,
  isRetrying = false,
  onRetryVerification,
  onDismissError,
  redirectUrl,
}: PaymentProcessingOverlayProps) {
  if (!isOpen) return null;

  const activeStepIndex =
    stage === "received"
      ? 0
      : stage === "verifying" || stage === "delayed"
      ? 1
      : stage === "account_setup"
      ? 2
      : stage === "redirecting"
      ? 3
      : 1;

  const isError = stage === "error";
  const isDelayed = stage === "delayed";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-processing-title"
      className="fixed inset-0 z-[70] bg-[#FFFDF9] flex flex-col justify-between p-4 sm:p-6 overflow-y-auto overscroll-contain text-[#202124]"
    >
      {/* Top EdgeIIT Branding Header */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between pt-2">
        <ScoreGradeLogo variant="header" />
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>256-Bit Verified Session</span>
        </div>
      </div>

      {/* Main Centered Processing Card */}
      <div className="max-w-xl w-full mx-auto my-auto py-6">
        <div className="bg-white rounded-3xl shadow-2xl border border-[#315C96]/20 overflow-hidden">
          <div className="bg-gradient-to-r from-[#102A54] to-[#173F7A] px-6 py-7 text-center text-white">
            {/* Circular Rotating Loader or Status Icon */}
            <div className="w-16 h-16 rounded-full bg-white/10 border border-white/20 mx-auto flex items-center justify-center mb-4">
              {isError ? (
                <AlertCircle className="w-9 h-9 text-rose-300" />
              ) : stage === "redirecting" ? (
                <CheckCircle2 className="w-9 h-9 text-emerald-300" />
              ) : (
                <Loader2 className="w-9 h-9 text-[#E5CBA9] animate-spin" />
              )}
            </div>

            <span className="text-[10px] font-bold uppercase tracking-widest text-[#E5CBA9] block mb-1">
              {programName}
              {amountInr !== null && amountInr !== undefined ? ` • ₹${amountInr}` : ""}
            </span>

            <h1
              id="payment-processing-title"
              className="text-xl sm:text-2xl font-extrabold font-display text-white !text-white"
            >
              {isError ? "Verification Interrupted" : "Processing Your Payment"}
            </h1>

            <p className="text-xs sm:text-sm text-white/85 mt-2 max-w-md mx-auto leading-relaxed">
              {isError
                ? errorMessage ||
                  "We could not complete verification on the first attempt. Your payment reference is safely preserved below."
                : "Your payment has been received. We are securely verifying your transaction and preparing your student account. Please do not close or refresh this page."}
            </p>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* Clear Progression Indicator */}
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Live Enrollment Progression</span>
                <span className="text-[#173F7A]">
                  {stage === "redirecting"
                    ? "Verified • Continuing Setup"
                    : isDelayed
                    ? "Awaiting Bank Confirmation"
                    : isError
                    ? "Action Needed"
                    : "In Progress"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {PROGRESS_STEPS.map((step, idx) => {
                  const isDone = idx < activeStepIndex || stage === "redirecting";
                  const isCurrent = idx === activeStepIndex && !isError && stage !== "redirecting";
                  return (
                    <div
                      key={step.key}
                      className={`p-2.5 rounded-xl border text-center flex sm:flex-col items-center justify-between sm:justify-center gap-1.5 transition-all ${
                        isDone
                          ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                          : isCurrent
                          ? "bg-[#173F7A]/5 border-[#173F7A]/40 text-[#173F7A] ring-2 ring-[#173F7A]/15"
                          : "bg-slate-50 border-slate-200 text-slate-400"
                      }`}
                    >
                      <div className="shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : isCurrent ? (
                          <Loader2 className="w-4 h-4 text-[#173F7A] animate-spin" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-300" />
                        )}
                      </div>
                      <span className="text-[11px] font-bold leading-tight">{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment References (Preserved Safely for Recovery) */}
            {(orderId || paymentId) && (
              <div className="p-3.5 rounded-2xl bg-[#F1E4D2]/45 border border-[#315C96]/20 text-xs space-y-1.5">
                {orderId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 font-medium">Order Reference:</span>
                    <span className="font-mono font-bold text-[#173F7A] select-all">{orderId}</span>
                  </div>
                )}
                {paymentId && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 font-medium">Payment Reference:</span>
                    <span className="font-mono font-bold text-[#173F7A] select-all">{paymentId}</span>
                  </div>
                )}
              </div>
            )}

            {/* Live Status Notice */}
            {statusMessage && !isError && (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-[#173F7A] text-xs font-medium flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[#315C96]" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Delayed Settlement or Recoverable Error Actions (Never asks to pay again) */}
            {(isDelayed || isError) && (
              <div className="space-y-2.5 pt-1">
                {onRetryVerification && (
                  <button
                    type="button"
                    disabled={isRetrying}
                    onClick={onRetryVerification}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRetrying ? "animate-spin" : ""}`} />
                    <span>
                      {isRetrying
                        ? "Checking Verification Status..."
                        : "Retry Payment Verification & Continue"}
                    </span>
                  </button>
                )}

                {onDismissError && isError && (
                  <button
                    type="button"
                    onClick={onDismissError}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Return to Batch Page
                  </button>
                )}
              </div>
            )}

            {/* Fallback direct continuation link if redirect takes a moment */}
            {stage === "redirecting" && redirectUrl && (
              <a
                href={redirectUrl}
                className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <span>Continue to Account Setup &amp; Student ID</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Footer Support */}
      <div className="max-w-3xl w-full mx-auto text-center text-xs text-slate-500 pb-2 flex items-center justify-center gap-2">
        <Phone className="w-3.5 h-3.5 text-[#315C96]" />
        <span>
          Do not pay twice. Need help? Call EdgeIIT Support:{" "}
          <strong className="text-[#173F7A]">+91 78368 29289</strong>
        </span>
      </div>
    </div>
  );
}
