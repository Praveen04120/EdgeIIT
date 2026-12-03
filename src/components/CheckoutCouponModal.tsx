"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  TicketPercent,
  CheckCircle2,
  AlertCircle,
  X,
  IndianRupee,
  ShieldCheck,
  Lock,
  ArrowRight,
  RefreshCw,
  Tag,
  Check,
} from "lucide-react";
import { useLiveCoursePricing, CoursePricingCardInfo } from "@/lib/livePricingSync";
import { calculateStackedPricing } from "@/lib/coursePricing";
import { preloadRazorpayScript } from "@/lib/useRazorpayCheckout";

interface CheckoutCouponModalProps {
  isOpen: boolean;
  onClose: () => void;
  programId: string;
  programName: string;
  initialPricing?: {
    actualPrice: number;
    discountedPrice: number;
    hasDiscount: boolean;
    courseDiscount: number;
    sellingPrice: number;
  } | null;
  onProceedToPay: (
    couponCode?: string,
    expectedSellingPrice?: number,
    idempotencyKey?: string
  ) => Promise<void>;
  isProcessingPayment: boolean;
}

interface AppliedCouponInfo {
  code: string;
  discount_amount: number;
  discount_percentage: number;
  final_price: number;
}

export default function CheckoutCouponModal({
  isOpen,
  onClose,
  programId,
  programName,
  initialPricing,
  onProceedToPay,
  isProcessingPayment,
}: CheckoutCouponModalProps) {
  const [couponInput, setCouponInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponInfo | null>(null);
  const [priceChangeNotice, setPriceChangeNotice] = useState<string | null>(null);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [isLocalSubmitting, setIsLocalSubmitting] = useState(false);

  const applyLockRef = useRef(false);
  const proceedLockRef = useRef(false);
  const attemptKeyRef = useRef<string>("");

  const { getPricingForProgram, refreshPricing } = useLiveCoursePricing();
  const livePricing = programId ? getPricingForProgram(programId) : null;

  // Dynamic course pricing state initialized with live prop or hook
  const [coursePricing, setCoursePricing] = useState<CoursePricingCardInfo | null>(
    initialPricing || livePricing || null
  );

  // Immediately verify latest pricing & warm Razorpay checkout script when modal opens
  useEffect(() => {
    if (isOpen) {
      setPriceChangeNotice(null);
      attemptKeyRef.current = `chk_${programId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      preloadRazorpayScript();
      refreshPricing();
    } else {
      proceedLockRef.current = false;
      setIsLocalSubmitting(false);
    }
  }, [isOpen, programId, refreshPricing]);

  // Synchronize when initialPricing prop arrives or changes
  useEffect(() => {
    if (initialPricing) {
      setCoursePricing(initialPricing);
    }
  }, [initialPricing]);

  // Synchronize with live pricing updates in real-time
  useEffect(() => {
    if (!livePricing) return;
    setCoursePricing((prev) => {
      if (!prev) return livePricing;
      // If price changed while checkout modal was open
      if (
        prev.discountedPrice !== livePricing.discountedPrice ||
        prev.actualPrice !== livePricing.actualPrice
      ) {
        setPriceChangeNotice(
          `Notice: Course price was updated to ₹${livePricing.discountedPrice}. Your payable amount and discount have been refreshed.`
        );
        return livePricing;
      }
      return prev;
    });
  }, [livePricing]);

  // When course pricing updates, recompute coupon discount if applied
  useEffect(() => {
    if (appliedCoupon && coursePricing) {
      const stacked = calculateStackedPricing(
        coursePricing.actualPrice,
        coursePricing.discountedPrice,
        appliedCoupon.discount_amount
      );
      if (appliedCoupon.final_price !== stacked.finalPrice) {
        setAppliedCoupon((prev) =>
          prev ? { ...prev, final_price: stacked.finalPrice } : null
        );
      }
    }
  }, [coursePricing, appliedCoupon]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const termsContainerRef = useRef<HTMLDivElement>(null);

  // Body scroll lock & keyboard escape accessibility
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessingPayment) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, isProcessingPayment]);

  // Reset coupon and acceptance state if the program or modal status changes
  useEffect(() => {
    setAppliedCoupon(null);
    setCouponInput("");
    setValidationError(null);
    setTermsAccepted(false);
    setTermsError(false);
  }, [programId, isOpen]);

  if (!isOpen) return null;

  // Handle Apply Coupon (single-flight lock + timeout protection)
  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (applyLockRef.current || isValidating) return;
    const cleanCode = couponInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanCode) return;

    applyLockRef.current = true;
    setIsValidating(true);
    setValidationError(null);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          code: cleanCode,
          programId,
        }),
      });

      const data = await res.json().catch(() => null);

      if (data?.valid && data?.coupon) {
        attemptKeyRef.current = `chk_${programId}_${data.coupon.code}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        setAppliedCoupon({
          code: data.coupon.code,
          discount_amount: data.discount_amount,
          discount_percentage: data.discount_percentage,
          final_price: data.final_price,
        });
        setCouponInput(data.coupon.code);
        setValidationError(null);
      } else {
        setValidationError(data?.error || "Invalid referral code.");
        setAppliedCoupon(null);
      }
    } catch (err: any) {
      setValidationError(
        err?.name === "AbortError"
          ? "Coupon verification timed out. Please try again."
          : "Unable to validate coupon right now. Please try again."
      );
      setAppliedCoupon(null);
    } finally {
      clearTimeout(timer);
      setIsValidating(false);
      applyLockRef.current = false;
    }
  };

  // Handle Remove Coupon (restores discounted course price & issues new attempt key)
  const handleRemoveCoupon = () => {
    attemptKeyRef.current = `chk_${programId}_nocpn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setAppliedCoupon(null);
    setCouponInput("");
    setValidationError(null);
  };

  const isBusy = isProcessingPayment || isLocalSubmitting;
  const actualPrice = coursePricing?.actualPrice ?? 0;
  const courseDiscount = coursePricing?.courseDiscount ?? 0;
  const priceAfterCourseDiscount = coursePricing?.discountedPrice ?? 0;
  const couponDiscount = appliedCoupon ? appliedCoupon.discount_amount : 0;
  const payableAmount = appliedCoupon ? appliedCoupon.final_price : priceAfterCourseDiscount;
  const totalSavings = (coursePricing?.hasDiscount ? courseDiscount : 0) + couponDiscount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 md:p-6 bg-black/70 backdrop-blur-xs overflow-y-auto overscroll-contain animate-in fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessingPayment) {
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-lg bg-[#FFFDF9] rounded-2xl sm:rounded-3xl border border-[#E5CBA9]/60 shadow-2xl flex flex-col text-slate-800 my-auto max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-2.5rem)] overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header (Sticky / Non-scrolling top) */}
        <div className="shrink-0 px-4 py-3.5 sm:px-6 sm:py-4 bg-gradient-to-r from-[#102A54] to-[#173F7A] text-[#FFFDF9] flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 pr-2">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-white/10 flex items-center justify-center border border-white/20 shrink-0">
              <TicketPercent className="w-4 h-4 sm:w-5 sm:h-5 text-[#E5CBA9]" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#E5CBA9] block">
                Secure Checkout
              </span>
              <h3
                id="checkout-modal-title"
                className="text-sm sm:text-base md:text-lg font-bold text-white !text-white leading-tight truncate"
                title={programName}
              >
                {programName}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessingPayment}
            aria-label="Close checkout modal"
            className="p-1.5 sm:p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors disabled:opacity-50 shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Content (Flex-1, auto scroll with safe containment) */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 text-sm"
        >
          {/* Coupon Code Input Area */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#173F7A]" />
                Have a coupon code?
              </span>
              {appliedCoupon && (
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove Coupon
                </button>
              )}
            </label>

            <form onSubmit={handleApplyCoupon} className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    if (validationError) setValidationError(null);
                  }}
                  placeholder="Enter coupon code (e.g. EDGE500)"
                  disabled={Boolean(appliedCoupon) || isValidating || isProcessingPayment}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono font-bold tracking-wider text-xs placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#173F7A] disabled:bg-slate-100 disabled:text-slate-500 uppercase"
                />
                {appliedCoupon && (
                  <Check className="w-4 h-4 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" />
                )}
              </div>

              {appliedCoupon ? (
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-200 text-slate-700 hover:bg-slate-300 transition-colors cursor-pointer shrink-0"
                >
                  Remove
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!couponInput.trim() || isValidating || isProcessingPayment}
                  className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all disabled:opacity-50 shrink-0 shadow-xs cursor-pointer"
                >
                  {isValidating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Apply</span>
                </button>
              )}
            </form>

            {/* Success Message */}
            {appliedCoupon && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Coupon <strong>{appliedCoupon.code}</strong> applied successfully! You saved{" "}
                  <strong>₹{appliedCoupon.discount_amount}</strong>.
                </span>
              </div>
            )}

            {/* Error Message */}
            {validationError && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Price Change Notice */}
            {priceChangeNotice && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{priceChangeNotice}</span>
              </div>
            )}
          </div>

          {/* Price Summary Breakdown */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Payment Summary
            </h4>

            {!coursePricing ? (
              <div className="py-6 flex flex-col items-center justify-center text-slate-500 text-xs gap-2">
                <RefreshCw className="w-5 h-5 animate-spin text-[#173F7A]" />
                <span>Retrieving verified course pricing...</span>
              </div>
            ) : (
              <>
                <div className="space-y-1.5 text-xs text-slate-600 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center justify-between">
                    <span>Actual Price</span>
                    <span className="font-semibold text-slate-800">₹{actualPrice}</span>
                  </div>

                  {coursePricing.hasDiscount && (
                    <div className="flex items-center justify-between text-emerald-700 font-medium">
                      <span>Course Discount</span>
                      <span className="font-bold">-₹{courseDiscount}</span>
                    </div>
                  )}

                  {coursePricing.hasDiscount && (
                    <div className="flex items-center justify-between text-slate-700 font-semibold pt-0.5 border-t border-dashed border-slate-200">
                      <span>Price after Course Discount</span>
                      <span>₹{priceAfterCourseDiscount}</span>
                    </div>
                  )}

                  {appliedCoupon ? (
                    <>
                      <div className="flex items-center justify-between text-indigo-700 font-medium">
                        <span>Coupon Discount ({appliedCoupon.code})</span>
                        <span className="font-bold">-₹{couponDiscount}</span>
                      </div>

                      <div className="flex items-center justify-between text-indigo-700 text-[11px]">
                        <span>Discount Percentage</span>
                        <span className="font-semibold">{appliedCoupon.discount_percentage}% OFF</span>
                      </div>
                    </>
                  ) : null}

                  {totalSavings > 0 && (
                    <div className="flex items-center justify-between text-emerald-600 text-[11px] font-semibold pt-1 border-t border-slate-100">
                      <span>Total Savings</span>
                      <span>₹{totalSavings}</span>
                    </div>
                  )}
                </div>

                {/* Final Amount Payable */}
                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Amount Payable</span>
                    <span className="text-[10px] text-slate-500">All taxes &amp; course access included</span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg sm:text-xl font-extrabold text-[#173F7A]">
                      ₹{payableAmount}
                    </span>
                    {totalSavings > 0 && (
                      <span className="text-xs text-slate-400 line-through block">
                        ₹{actualPrice}
                      </span>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Purchase Disclosure & Mandatory Terms Acceptance */}
          <div
            ref={termsContainerRef}
            className={`p-3 sm:p-3.5 rounded-2xl transition-all duration-200 text-xs space-y-2 ${
              termsError
                ? "bg-rose-50/90 border-2 border-rose-400 ring-2 ring-rose-200"
                : "bg-[#F8F4EE] border border-[#E5CBA9]/70"
            }`}
          >
            <p className="text-[11px] text-slate-700 leading-relaxed font-normal">
              Please review your selected batch, course validity, included benefits and payment terms before proceeding. Course fees are non-refundable and non-transferable after successful enrolment or activation, subject to applicable law and any expressly applicable promotional refund commitment.
            </p>
            <label className="flex items-start gap-2.5 cursor-pointer select-none text-xs text-slate-800 font-medium pt-0.5">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => {
                  setTermsAccepted(e.target.checked);
                  if (e.target.checked) setTermsError(false);
                }}
                disabled={isProcessingPayment}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#173F7A] focus:ring-[#173F7A] cursor-pointer shrink-0"
              />
              <span className="leading-snug">
                I agree to the{" "}
                <a
                  href="/terms-and-conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#173F7A] font-bold underline hover:text-[#315C96]"
                >
                  Terms &amp; Conditions
                </a>{" "}
                and{" "}
                <a
                  href="/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#173F7A] font-bold underline hover:text-[#315C96]"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>
            {termsError && (
              <p className="text-[11px] font-semibold text-rose-600 flex items-center gap-1 animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                Please accept the Terms &amp; Conditions and Privacy Policy to proceed.
              </p>
            )}
          </div>
        </div>

        {/* Dedicated Modal Footer (Sticky bottom, always reachable, zero cut-off) */}
        <div className="shrink-0 p-3.5 sm:px-6 sm:py-4 bg-[#FFFDF9] border-t border-slate-200 shadow-[0_-4px_16px_rgba(0,0,0,0.04)] space-y-2.5">
          <button
            type="button"
            onClick={async () => {
              if (proceedLockRef.current || isBusy) return;
              if (!termsAccepted) {
                setTermsError(true);
                termsContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                return;
              }
              proceedLockRef.current = true;
              setIsLocalSubmitting(true);
              try {
                await onProceedToPay(
                  appliedCoupon?.code,
                  coursePricing?.sellingPrice,
                  attemptKeyRef.current || undefined
                );
              } finally {
                proceedLockRef.current = false;
                setIsLocalSubmitting(false);
              }
            }}
            disabled={!coursePricing || isBusy}
            className="w-full py-3 sm:py-3.5 px-5 sm:px-6 rounded-xl sm:rounded-2xl bg-[#173F7A] text-white font-bold text-xs sm:text-sm hover:bg-[#1E4D8F] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md shadow-[#173F7A]/25 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isBusy ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#E5CBA9]" />
                <span>Initializing Secure Checkout...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 text-[#E5CBA9]" />
                <span>
                  {payableAmount === 0
                    ? "Claim Free Enrollment"
                    : coursePricing
                    ? `Proceed to Pay ₹${payableAmount}`
                    : "Connecting Checkout..."}
                </span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </>
            )}
          </button>

          {/* Trust Badges */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 text-[10px] sm:text-[11px] text-slate-500 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Secure Payment</span>
            </span>
            <span>•</span>
            <span>Instant Portal Access</span>
            <span>•</span>
            <span>Official EdgeIIT</span>
          </div>
        </div>
      </div>
    </div>
  );
}
