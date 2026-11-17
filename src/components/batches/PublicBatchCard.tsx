import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Sparkles, ShieldCheck } from "lucide-react";
import { BatchDetail } from "@/lib/batchData";
import { BatchPosterData } from "@/lib/batchPosters";

interface PublicBatchCardProps {
  batch: BatchDetail;
  customPoster?: BatchPosterData | null;
  priority?: boolean;
  pricing?: {
    actualPrice: number;
    discountedPrice: number;
    discountPercent?: number;
  };
}

export default function PublicBatchCard({
  batch,
  customPoster,
  priority = false,
  pricing = {
    actualPrice: 1499,
    discountedPrice: 999,
    discountPercent: 33,
  },
}: PublicBatchCardProps) {
  const versionToken = customPoster?.updatedAt
    ? new Date(customPoster.updatedAt).getTime()
    : "";
  const activePosterUrl = customPoster?.posterUrl
    ? versionToken
      ? `${customPoster.posterUrl}?v=${versionToken}`
      : customPoster.posterUrl
    : batch.posterUrl;
  const activePosterFit =
    customPoster?.fit === "contain" ? "object-contain" : "object-cover";

  const guaranteeText =
    batch.stream === "JEE"
      ? "Score above 97 percentile and get a 100% fee refund."
      : "Secure a rank under 50,000 and get a 100% fee refund.";

  return (
    <div className="bg-[#FFFDF9] rounded-3xl overflow-hidden border border-[#315C96]/25 hover:border-[#315C96]/60 transition-all duration-300 flex flex-col justify-between shadow-card hover:shadow-xl relative group">
      {batch.isPopular && (
        <div className="absolute top-3 right-3 z-10 px-3 py-1 rounded-full bg-[#173F7A] text-[#FFFDF9] text-[10px] font-bold uppercase tracking-wider shadow-md border border-[#315C96]/40">
          Most Popular Choice
        </div>
      )}

      <div>
        {/* Batch Poster Image Header — Preserves full poster without cropping */}
        <Link
          href={`/batches/${batch.id}`}
          prefetch={true}
          className="block relative aspect-video w-full bg-[#070D18] overflow-hidden cursor-pointer"
        >
          <Image
            src={activePosterUrl}
            alt={batch.name}
            width={640}
            height={360}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
            priority={priority}
            className={`w-full h-full ${activePosterFit} transition-transform duration-500 group-hover:scale-105`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              View Curriculum &amp; Schedule <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        <div className="p-5 sm:p-6 pb-2">
          {/* Badge & Target info */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-[#315C96]/25 bg-[#F1E4D2] text-[#173F7A]">
              {batch.badge}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
              <Sparkles className="w-3 h-3 text-[#315C96]" />
              <span>{batch.optimizedFor}</span>
            </span>
          </div>

          <Link href={`/batches/${batch.id}`} prefetch={true} className="block">
            <h2 className="text-lg sm:text-xl font-bold font-display text-[#173F7A] mb-1 group-hover:text-[#315C96] transition-colors">
              {batch.shortName}
            </h2>
          </Link>
          <p className="text-xs text-[#315C96] font-semibold mb-2">
            {batch.audience}
          </p>

          <div className="px-3 py-1.5 rounded-lg bg-slate-100/90 border border-slate-200 text-[11px] font-medium text-slate-700 mb-4">
            <span className="font-bold text-[#173F7A]">Also covers: </span>
            {batch.otherExams}
          </div>

          {/* Price Section */}
          <div className="p-3 rounded-2xl bg-[#F1E4D2]/60 border border-[#315C96]/20 mb-4 flex items-center justify-between">
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-[#173F7A] leading-none">
                ₹{pricing.discountedPrice}
              </span>
              <span className="text-sm text-slate-600 line-through font-semibold">
                ₹{pricing.actualPrice}
              </span>
            </div>
            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-700 text-white uppercase tracking-wider">
              {pricing.discountPercent || 33}% OFF
            </span>
          </div>

          {/* Feature list */}
          <div className="space-y-2 mb-4">
            <div className="flex items-start gap-2">
              <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-xs text-[#202124] font-medium">
                <strong>100+ Hours</strong> 1:1 IITian Mentorship every month
              </span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-xs text-[#202124] font-medium">
                <strong>6 Full CBT Mock Tests</strong> (Official NTA interface)
              </span>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-xs text-[#202124] font-medium">
                <strong>Chapter-Wise Mind Maps</strong> for rapid revision
              </span>
            </div>
          </div>

          {/* Money-Back Guarantee Tag */}
          <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 flex items-center gap-2 text-[11px] font-semibold mb-4">
            <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span className="leading-tight">{guaranteeText}</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-5 sm:p-6 pt-0">
        <Link
          href={`/batches/${batch.id}`}
          prefetch={true}
          className="w-full py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all"
        >
          <span>Explore Batch Details</span>
          <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
        </Link>
      </div>
    </div>
  );
}
