import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Compass,
  Target,
  Layers,
  Calendar,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Award,
  GraduationCap,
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
  title: "JEE Preparation — Crack JEE Main & Advanced with IITian Mentorship | EdgeIIT",
  description:
    "Prepare for JEE Main & Advanced with EdgeIIT. Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank & Percentile Predictor, Chapter-wise Mind Maps, and 100% fee refund guarantee.",
  alternates: {
    canonical: `${SITE_URL}/jee-preparation`,
  },
  openGraph: {
    title: "JEE Preparation with IITian Mentors | EdgeIIT",
    description:
      "Structured JEE Main and Advanced preparation with Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank & Percentile Predictor, and Chapter-wise Mind Maps. Score above 97 percentile and get a 100% fee refund.",
    url: `${SITE_URL}/jee-preparation`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/one-on-one-iitian-mentorship.png`,
        width: 1536,
        height: 1024,
        alt: "EdgeIIT JEE Preparation & IITian Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JEE Preparation with IITian Mentors | EdgeIIT",
    description:
      "Structured JEE Main and Advanced preparation with 1-on-1 IITian mentorship, full-syllabus CBT mock tests, and visual mind maps.",
    images: [`${SITE_URL}/images/one-on-one-iitian-mentorship.png`],
  },
};

export default async function JeePreparationPage() {
  const [initialPosters, pricingMap] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
  ]);
  const jeeBatches = ALL_BATCHES.filter((b) => b.stream === "JEE");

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
            name: "JEE Preparation",
            item: `${SITE_URL}/jee-preparation`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "How does 1-on-1 IITian mentorship work for JEE?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "After enrolling, you are paired with a verified IITian mentor who assesses your current syllabus completion, designs custom weekly schedules, resolves doubts, and analyzes your CBT mock test scores.",
            },
          },
          {
            "@type": "Question",
            name: "What are the terms of the 100% fee refund offer?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "If you score above 97.00 percentile in official JEE Main after attempting all scheduled fixed and weekly AITS CBT mock tests and attending 1:1 mentorship sessions, 100% of your course fee is refunded plus you get free JEE Advanced counselling and test series.",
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
        {/* Hero Section */}
      <section className="relative py-14 sm:py-20 md:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-[#315C96]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              EDGEIIT JEE PREPARATION PLATFORM
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Crack JEE Main &amp; Advanced with <br className="hidden sm:block" />
            <span className="text-[#315C96]">IITian Mentors in Your Corner</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-[#202124] max-w-3xl mx-auto leading-relaxed">
            EdgeIIT pairs you with verified IIT graduates for Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank & Percentile Predictor, Chapter-wise Mind Maps, and an authoritative money-back guarantee.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="#batches"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all"
            >
              <span>Explore JEE Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all shadow-xs"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Download Weekly Schedule</span>
            </a>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#F1E4D2] hover:bg-[#E5CBA9] text-[#173F7A] font-bold text-sm border border-[#315C96]/30 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book 1-on-1 Strategy Call</span>
            </a>
          </div>
        </div>
      </section>

      {/* 3 Core Benefits (Concise, Clean Cards) */}
      <section className="py-14 sm:py-20 bg-[#FFFDF9] reveal-on-scroll">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              3 CORE ADVANTAGES
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Everything You Need to Succeed in JEE
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Benefit 1 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                Personal 1:1 IITian Mentorship
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Connect directly with verified IIT graduates. Your mentor audits study hours, resolves backlogs, optimizes test temperament, and guides subject prioritization every month.
              </p>
            </div>

            {/* Benefit 2 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Practice in the authentic NTA-pattern interface with 75 questions, official marking (+4 / -1), subject tabs, question palette, and instantaneous percentile prediction.
              </p>
            </div>

            {/* Benefit 3 */}
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">
                Chapter-Wise Visual Mind Maps
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                High-yield visual memory maps designed for rapid spatial recall across Organic mechanisms, Physics electrodynamics, and Coordinate Geometry.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* JEE Money-Back Offer Banner (Compact, Authoritative) */}
      <section className="py-10 sm:py-12 bg-gradient-to-r from-[#173F7A] to-[#1F4C8F] text-white border-y border-[#315C96] shadow-inner">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6 sm:gap-8">
            <div className="space-y-2 text-center lg:text-left flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5CBA9]/20 border border-[#E5CBA9]/40 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4" />
                <span>Merit Guarantee Offer</span>
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-white">
                Score Above 97 Percentile and Receive:
              </h2>
              <p className="text-xs sm:text-sm text-white/90 max-w-xl">
                We back our preparation program with complete confidence. Achieve strictly above 97 percentile in JEE Main under verified offer terms.
              </p>
            </div>

            {/* 3 Offer Perks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full lg:w-auto shrink-0">
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 text-center space-y-1">
                <ShieldCheck className="w-5 h-5 mx-auto text-[#E5CBA9]" />
                <h4 className="text-xs sm:text-sm font-bold text-white">100% Fee Refund</h4>
                <p className="text-[11px] text-white/80">Full course fee returned</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 text-center space-y-1">
                <GraduationCap className="w-5 h-5 mx-auto text-[#E5CBA9]" />
                <h4 className="text-xs sm:text-sm font-bold text-white">Free Counselling</h4>
                <p className="text-[11px] text-white/80">1:1 JEE Advanced guidance</p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 text-center space-y-1">
                <Award className="w-5 h-5 mx-auto text-[#E5CBA9]" />
                <h4 className="text-xs sm:text-sm font-bold text-white">Free Test Series</h4>
                <p className="text-[11px] text-white/80">JEE Advanced mock tests</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Available JEE Batches Section */}
      <section id="batches" className="py-16 sm:py-20 bg-[#F1E4D2]/30 border-b border-[#315C96]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              SELECT YOUR JEE BATCH
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Available JEE Main &amp; Advanced Batches
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Each batch includes Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor, Chapter-wise Mind Maps, and the 100% money-back guarantee.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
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
      </section>

      {/* FAQ Section */}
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
                How does 1-on-1 IITian mentorship work for JEE?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                After enrolling, you are paired with a verified IITian mentor who assesses your current syllabus completion, designs custom weekly schedules, resolves doubts, and analyzes your CBT mock test scores.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-1.5">
                What are the terms of the 100% fee refund offer?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                If you score above 97.00 percentile in official JEE Main after attempting all scheduled fixed and weekly AITS CBT mock tests and attending 1:1 mentorship sessions, 100% of your course fee is refunded plus you get free JEE Advanced counselling and test series.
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
