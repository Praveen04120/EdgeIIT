"use client";

import React, { useEffect } from "react";
import { CheckCircle2, X, ShieldCheck, ArrowRight } from "lucide-react";

interface PaymentSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: {
    orderId: string;
    paymentId: string;
    programName: string;
    amount: number;
    redirectUrl?: string;
  } | null;
}

export default function PaymentSuccessModal({
  isOpen,
  onClose,
  data,
}: PaymentSuccessModalProps) {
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

  if (!isOpen || !data) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0C1E38]/80 backdrop-blur-sm animate-fadeIn overflow-y-auto overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="success-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-[#FFFDF9] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-[#315C96]/30 animate-scaleUp p-5 sm:p-8 text-center my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 transition-colors text-slate-600 z-10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="overflow-y-auto overscroll-contain flex-1 min-h-0 py-1">
          <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shadow-xs">
            <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 stroke-[2.5]" />
          </div>

          <div className="mt-3 sm:mt-4">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100/70 px-3 py-1 rounded-full">
              Payment Verified
            </span>
            <h3
              id="success-modal-title"
              className="text-lg sm:text-2xl font-extrabold font-display text-[#173F7A] mt-2"
            >
              Payment Successful!
            </h3>
            <p className="text-xs sm:text-sm text-[#202124]/80 mt-1">
              Thank you for enrolling. Your course purchase has been confirmed.
            </p>
          </div>

          <div className="mt-4 sm:mt-5 p-3.5 sm:p-4 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-[#315C96]/15 pb-2">
              <span className="text-[#202124]/75">Course Program:</span>
              <span className="font-bold text-[#173F7A] text-right">{data.programName}</span>
            </div>

            <div className="flex items-center justify-between border-b border-[#315C96]/15 pb-2">
              <span className="text-[#202124]/75">Amount Paid:</span>
              <span className="font-extrabold text-[#173F7A] text-sm">₹{data.amount} INR</span>
            </div>

            <div className="flex items-center justify-between border-b border-[#315C96]/15 pb-2">
              <span className="text-[#202124]/75">Payment ID:</span>
              <span className="font-mono text-[11px] text-[#173F7A]">{data.paymentId}</span>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#202124]/75">Order Reference:</span>
              <span className="font-mono text-[#202124]/70">{data.orderId}</span>
            </div>
          </div>

          <div className="mt-5 sm:mt-6 flex flex-col gap-2.5">
            {data.redirectUrl ? (
              <a
                href={data.redirectUrl}
                className="w-full py-3 px-5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Complete Account Registration</span>
                <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
              </a>
            ) : (
              <button
                onClick={onClose}
                className="w-full py-3 px-5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-sm shadow-md transition-all cursor-pointer"
              >
                Done
              </button>
            )}
          </div>

          <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#202124]/60">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Verified via Razorpay Payment Gateway</span>
          </div>
        </div>
      </div>
    </div>
  );
}
