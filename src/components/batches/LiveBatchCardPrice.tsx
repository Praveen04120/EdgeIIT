"use client";

import React from "react";
import { useLiveCoursePricing } from "@/lib/livePricingSync";

interface LiveBatchCardPriceProps {
  courseKey: string;
  initialPricing?: {
    actualPrice: number;
    discountedPrice: number;
    discountPercent?: number;
  } | null;
}

/**
 * Displays batch pricing on shared batch cards using SSR initial pricing
 * with automatic live synchronization from /api/courses/pricing.
 */
export default function LiveBatchCardPrice({
  courseKey,
  initialPricing,
}: LiveBatchCardPriceProps) {
  const { getPricingForProgram } = useLiveCoursePricing();
  const live = getPricingForProgram(courseKey);

  const actualPrice = live ? live.actualPrice : initialPricing?.actualPrice;
  const discountedPrice = live ? live.discountedPrice : initialPricing?.discountedPrice;

  if (actualPrice === undefined || discountedPrice === undefined) {
    return (
      <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-4 flex items-center justify-between min-h-[54px]">
        <div className="h-7 w-28 rounded-lg bg-[#315C96]/15 animate-pulse" />
        <div className="h-5 w-16 rounded-full bg-[#315C96]/15 animate-pulse" />
      </div>
    );
  }

  const hasDiscount = discountedPrice < actualPrice;
  const discountPercent =
    hasDiscount && actualPrice > 0
      ? Math.round(((actualPrice - discountedPrice) / actualPrice) * 100)
      : initialPricing?.discountPercent || 0;

  return (
    <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-4 flex items-center justify-between min-h-[54px]">
      <div className="flex items-baseline gap-2.5">
        <span className="text-2xl sm:text-3xl font-extrabold text-[#173F7A] leading-none">
          ₹{discountedPrice}
        </span>
        {hasDiscount && (
          <span className="text-sm text-slate-600 line-through font-semibold">
            ₹{actualPrice}
          </span>
        )}
      </div>
      {discountPercent > 0 && (
        <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-700 text-white uppercase tracking-wider">
          {discountPercent}% OFF
        </span>
      )}
    </div>
  );
}
