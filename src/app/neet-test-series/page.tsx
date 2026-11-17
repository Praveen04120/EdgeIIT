import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Target,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import { BOOKING_URL, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "NEET Mock Test Series — NCERT-Aligned Medical Entrance CBT Practice",
  description:
    "Simulate NEET UG with EdgeIIT's Computer-Based Test (CBT) mock test series. 180/200 questions covering Physics, Chemistry, Botany, Zoology with detailed diagnostic review.",
  alternates: {
    canonical: `${SITE_URL}/neet-test-series`,
  },
  openGraph: {
    title: "NEET UG CBT Mock Test Series | EdgeIIT",
    description:
      "Practice full-length NEET UG mock tests in an authentic exam interface. Complete syllabus coverage across Botany, Zoology, Physics, and Chemistry for a one-time fee of ₹999.",
    url: `${SITE_URL}/neet-test-series`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/student-study.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT NEET CBT Mock Test Series",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NEET UG CBT Mock Test Series | EdgeIIT",
    description:
      "Practice full-length NEET UG mock tests in an authentic exam interface with complete NCERT syllabus coverage.",
    images: [`${SITE_URL}/images/student-study.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/neet-test-series/#webpage`,
      url: `${SITE_URL}/neet-test-series`,
      name: "NEET Mock Test Series | EdgeIIT",
      description:
        "Full-length NCERT-aligned NEET UG mock tests with timed CBT interface, section navigation, and step-by-step solutions.",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en-IN",
    },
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
          name: "NEET Test Series",
          item: `${SITE_URL}/neet-test-series`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "Does the NEET test series include Biology diagrams and assertion-reason questions?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. All EdgeIIT NEET mock tests feature rich diagrammatic questions in Botany and Zoology, statement-based questions, and assertion-reason problems that mirror the high-yield NCERT trends in recent NEET papers.",
          },
        },
        {
          "@type": "Question",
          name: "Can I take tests on mobile devices?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The EdgeIIT CBT exam interface is fully responsive, featuring a collapsible question palette drawer and touch-friendly option selectors optimized for tablets and mobile smartphones.",
          },
        },
      ],
    },
  ],
};

export default function NeetTestSeriesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#FFFDF9]/95 backdrop-blur-md border-b border-[#315C96]/20 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" title="EdgeIIT Home" aria-label="EdgeIIT Home">
            <ScoreGradeLogo variant="header" />
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#173F7A] hover:text-[#315C96]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              href="/batches"
              className="px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all shadow-sm"
            >
              Explore NEET Batches
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative py-16 sm:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              NEET UG TEST SERIES • 6 FULL CBT MOCK TESTS
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            High-Yield NEET UG Mock Tests for <br className="hidden sm:block" />
            <span className="text-[#315C96]">Speed, Accuracy, and Negative-Marking Control</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Practice with NCERT-strict questions across Botany, Zoology, Physics, and Chemistry. Includes 100+ hours 1:1 IITian mentorship every month, chapter-wise mind maps, and a 100% money-back guarantee (Secure a rank under 50,000 and get a 100% fee refund).
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore NEET Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book Free Strategy Session</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              NEET SPECIFICATIONS
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Designed for 650+ Score Targets
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Target className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">4-Subject Navigation</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Seamless switching between Physics, Chemistry, Botany, and Zoology tabs, letting candidates execute their customized test-taking order.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">200-Minute Pacing</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Experience real test endurance with a synchronized 200-minute timer and live question palette counters indicating attempted and unattempted questions.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Negative Marking Diagnostic</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Identify question traps that cost -1 marks. Detailed post-test review displays full written explanations and correct answer keys.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}

