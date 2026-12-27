import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Layers,
  BookOpen,
  Sparkles,
  Calendar,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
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
  title: "JEE & NEET Chapter-Wise Visual Mind Maps | EdgeIIT",
  description:
    "Accelerate your revision with EdgeIIT's chapter-wise visual mind maps for Physics, Chemistry, Biology & Maths. Included with every JEE and NEET batch.",
  alternates: {
    canonical: `${SITE_URL}/mind-maps-formula-sheets`,
  },
  openGraph: {
    title: "JEE & NEET Visual Mind Maps | EdgeIIT",
    description:
      "High-retention visual mind maps curated by IITian mentors for rapid revision before exams. Included with all EdgeIIT batches.",
    url: `${SITE_URL}/mind-maps-formula-sheets`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/one-on-one-iitian-mentorship.png`,
        width: 1536,
        height: 1024,
        alt: "EdgeIIT Visual Mind Maps",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JEE & NEET Visual Mind Maps | EdgeIIT",
    description:
      "High-retention visual mind maps curated by IITian mentors for rapid revision.",
    images: [`${SITE_URL}/images/one-on-one-iitian-mentorship.png`],
  },
};

export default async function MindMapsFormulaSheetsPage() {
  const [initialPosters, pricingMap] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
  ]);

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
            name: "Mind Maps & Formula Sheets",
            item: `${SITE_URL}/mind-maps-formula-sheets`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "What subjects are covered in EdgeIIT mind maps?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "EdgeIIT provides chapter-wise visual mind maps for Physics, Chemistry, Mathematics, and Biology for both Class 11 and Class 12.",
            },
          },
          {
            "@type": "Question",
            name: "How do visual mind maps accelerate revision?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "They condense expansive multi-page chapters into high-retention structural diagrams, connecting formulas and key reaction mechanisms on a single canvas.",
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
              CHAPTER-WISE VISUAL MIND MAPS
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Revise Entire Chapters in 15 Minutes with <br className="hidden sm:block" />
            <span className="text-[#315C96]">High-Retention Visual Mind Maps</span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Eliminate revision fatigue before exams. Curated by IITian mentors, EdgeIIT&apos;s chapter mind maps connect foundational formulas, edge-case derivations, and reaction pathways in 2D spatial layouts.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="#batches"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all"
            >
              <span>Explore Applicable Batches</span>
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
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-14 sm:py-20 bg-[#FFFDF9] reveal-on-scroll">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              SUBJECT ARCHITECTURE
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Curated for Speed and Spatial Retention
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Chemistry Conversion Canvases</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Interconnected reaction conversions connecting Alkanes, Alkyl Halides, Alcohols, Carbonyls, and Amines on single panoramic sheets.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Physics Conceptual Frameworks</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Derivations, sign conventions, and problem templates for Electrodynamics, Mechanics, and Modern Physics for quick test-day recall.
              </p>
            </div>

            <div className="p-6 sm:p-7 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 shadow-xs space-y-3.5 hover:shadow-md transition-all">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold shadow-xs">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Biology High-Yield Cycles</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                High-yield NCERT pathways covering Photosynthesis, Respiration, Calvin &amp; Krebs cycles, and human organ system mechanisms.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Batches with Mind Maps Included */}
      <section id="batches" className="py-16 sm:py-20 bg-[#F1E4D2]/30 border-y border-[#315C96]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              INCLUDED IN EVERY BATCH
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Batches Featuring Chapter-Wise Mind Maps
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Mind maps are included inside the student portal for all enrolled batches along with Personal 1:1 IITian Mentorship and 10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {ALL_BATCHES.map((batch, index) => {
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
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
