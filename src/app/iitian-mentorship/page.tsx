import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Compass,
  GraduationCap,
  Calendar,
  ArrowRight,
  ArrowLeft,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import PublicBatchCard from "@/components/batches/PublicBatchCard";
import ScrollObserver from "@/components/ScrollObserver";
import { ALL_BATCHES } from "@/lib/batchData";
import { getAllBatchPosters } from "@/lib/batchPosters";
import { getCachedCoursePricing, toBatchCardPricing } from "@/lib/coursePricing";
import { BOOKING_URL, SITE_URL } from "@/data/config";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "One-on-One IITian Mentorship — Guidance from IIT Graduates | EdgeIIT",
  description:
    "Personalised guidance from IITian mentors, included with every applicable EdgeIIT JEE and NEET batch. 100+ hours with an IITian every month.",
  alternates: {
    canonical: `${SITE_URL}/iitian-mentorship`,
  },
  openGraph: {
    title: "One-on-One IITian Mentorship for JEE & NEET | EdgeIIT",
    description:
      "Personalised guidance from IITian mentors, included with every applicable EdgeIIT JEE and NEET batch. 100+ hours with an IITian every month.",
    url: `${SITE_URL}/iitian-mentorship`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/one-on-one-iitian-mentorship.png`,
        width: 1536,
        height: 1024,
        alt: "EdgeIIT One-on-One IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "One-on-One IITian Mentorship for JEE & NEET | EdgeIIT",
    description:
      "Personalised guidance from IITian mentors, included with every applicable EdgeIIT JEE and NEET batch.",
    images: [`${SITE_URL}/images/one-on-one-iitian-mentorship.png`],
  },
};

export default async function IitianMentorshipPage() {
  const [initialPosters, pricingMap] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
  ]);
  const sellingPrices = Object.values(pricingMap)
    .map((p) => p.sellingPrice)
    .filter((n) => typeof n === "number" && n > 0);
  const minStartingPrice = sellingPrices.length > 0 ? Math.min(...sellingPrices) : 750;
  const jeeBatches = ALL_BATCHES.filter((b) => b.stream === "JEE");
  const neetBatches = ALL_BATCHES.filter((b) => b.stream === "NEET");

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "IITian Mentorship",
            item: `${SITE_URL}/iitian-mentorship`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "Who are the mentors at EdgeIIT?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "All academic mentors at EdgeIIT are verified alumni or graduates from premier Indian Institutes of Technology. They scored top percentiles in JEE Advanced and provide 1-on-1 guidance on study roadmaps, test review, and stress management.",
            },
          },
          {
            "@type": "Question",
            name: "Is mentorship really included with every batch?",
            acceptedAnswer: {
              "@type": "Answer",
              text: `Yes! One-on-One IITian Mentorship is included in every applicable JEE and NEET batch for a single one-time enrollment fee (currently starting at ₹${minStartingPrice}). There are no extra monthly coaching subscriptions or hidden costs.`,
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#315C96]/20 py-3.5 sm:py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" title="EdgeIIT Home" aria-label="EdgeIIT Home">
            <ScoreGradeLogo variant="header" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              aria-label="Back to Homepage"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </Link>
            <Link
              href="/batches"
              prefetch={true}
              className="px-3.5 py-2 rounded-xl bg-[#173F7A]/10 hover:bg-[#173F7A]/20 text-[#173F7A] text-xs font-bold transition-all"
            >
              Explore Batches
            </Link>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all shadow-sm"
            >
              Book Free Call
            </a>
          </div>
        </div>
      </header>

      <ScrollObserver />
      <main className="flex-1">
        {/* SECTION 1 — Hero */}
      <section className="relative py-14 sm:py-20 md:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#315C96]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              1-ON-1 IITIAN MENTORSHIP
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            One-on-One IITian Mentorship
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Personalised guidance from IITian mentors, included with every applicable EdgeIIT JEE and NEET batch.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all"
            >
              <span>Explore Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all shadow-xs"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Download Weekly Planner (PDF)</span>
            </a>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F1E4D2] hover:bg-[#E5CBA9] text-[#173F7A] font-bold text-sm border border-[#315C96]/30 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book Free Strategy Call</span>
            </a>
          </div>
        </div>
      </section>

      {/* SECTION 4 — Clear Inclusion Statement Banner (High Visibility) */}
      <section className="py-6 sm:py-8 bg-[#173F7A] text-white border-y border-[#315C96]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Inclusive Program Guarantee</span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold font-display tracking-tight text-white">
            One-on-One IITian Mentorship is included in every applicable JEE and NEET batch.
          </h2>
          <p className="text-xs sm:text-sm text-white/80 mt-1 max-w-2xl mx-auto">
            No recurring subscription charges. When you enroll in an EdgeIIT preparation program, 100+ hours of monthly IITian mentorship are fully integrated.
          </p>
        </div>
      </section>

      {/* SECTION 2 — What Students Receive (Concise, Attractive Cards) */}
      <section className="py-14 sm:py-20 bg-[#FFFDF9] reveal-on-scroll">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              CORE MENTORSHIP PILLARS
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              What You Receive Every Month
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Card 1 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                Personalised One-on-One Guidance
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Direct individual sessions with verified IITian mentors to audit study discipline, tailor subject roadmaps, and eliminate exam stress.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                Personal 1:1 IITian Mentorship
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Consistent access to IIT graduates who achieved top percentiles. Learn firsthand how to master high-weightage chapters and manage exam-day pressure.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                Structured Preparation &amp; Doubt Guidance
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Clear backlog recovery frameworks, step-by-step mock test score post-mortems, and daily habit tracking to build sustained momentum.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 — Available JEE and NEET Batches (Synchronised with Admin Posters) */}
      <section id="batches" className="py-16 sm:py-20 bg-[#F1E4D2]/30 border-y border-[#315C96]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              ENROLL IN A BATCH
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Available Batches with 1:1 IITian Mentorship Included
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Select your examination and target class. Every batch includes Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor, Chapter-wise Mind Maps, and a 100% money-back guarantee.
            </p>
          </div>

          {/* JEE Programs */}
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-6 w-1.5 rounded-full bg-[#173F7A]" />
              <h3 className="text-xl sm:text-2xl font-bold font-display text-[#173F7A]">
                JEE Main &amp; Advanced Batches
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#173F7A]/10 text-[#173F7A]">
                Includes JEE Advanced Bonus Support
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {jeeBatches.map((batch, index) => {
                const customPoster =
                  initialPosters[batch.id] ||
                  initialPosters[batch.courseKey] ||
                  initialPosters[batch.batchUuid] ||
                  null;
                return (
                  <div key={batch.id} className={`reveal-on-scroll stagger-${(index % 3) + 1}`}>
                    <PublicBatchCard
                      batch={batch}
                      customPoster={customPoster}
                      priority={index < 2}
                      pricing={toBatchCardPricing(pricingMap, batch.courseKey)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* NEET Programs */}
          <div className="space-y-6 pt-6">
            <div className="flex items-center gap-3">
              <div className="h-6 w-1.5 rounded-full bg-[#059669]" />
              <h3 className="text-xl sm:text-2xl font-bold font-display text-[#173F7A]">
                NEET UG Medical Batches
              </h3>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                NCERT-Strict Mock Tests &amp; Strategy
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {neetBatches.map((batch, index) => {
                const customPoster =
                  initialPosters[batch.id] ||
                  initialPosters[batch.courseKey] ||
                  initialPosters[batch.batchUuid] ||
                  null;
                return (
                  <div key={batch.id} className={`reveal-on-scroll stagger-${(index % 3) + 1}`}>
                    <PublicBatchCard
                      batch={batch}
                      customPoster={customPoster}
                      priority={false}
                      pricing={toBatchCardPricing(pricingMap, batch.courseKey)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="py-14 sm:py-20 bg-[#FFFDF9] reveal-on-scroll">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-1.5">
                Who are the mentors at EdgeIIT?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                All academic mentors at EdgeIIT are verified alumni or graduates from premier Indian Institutes of Technology. They scored top percentiles in JEE Advanced and provide 1-on-1 guidance on study roadmaps, test review, and stress management.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-1.5">
                Is mentorship really included with every batch?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Yes! One-on-One IITian Mentorship is included in every applicable JEE and NEET batch for a single one-time enrollment fee (currently starting at ₹{minStartingPrice}). There are no extra monthly coaching subscriptions or hidden costs.
              </p>
            </div>
          </div>
        </div>
      </section>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
