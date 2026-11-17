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
  FileText,
  HelpCircle,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import { BOOKING_URL, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "JEE Mock Test Series — Authentic NTA CBT Exam Interface & Analytics",
  description:
    "Practice JEE Main with EdgeIIT's authentic NTA-pattern Computer-Based Test (CBT) series. 75 questions, live timer, instant scorecards, and step-by-step solutions.",
  alternates: {
    canonical: `${SITE_URL}/jee-test-series`,
  },
  openGraph: {
    title: "JEE Main CBT Mock Test Series | EdgeIIT",
    description:
      "Simulate the actual NTA JEE Main examination with full-syllabus CBT mock tests, realistic timing conditions, and in-depth performance analytics on EdgeIIT.",
    url: `${SITE_URL}/jee-test-series`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/student-exam-focus.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT JEE CBT Mock Test Series Interface",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JEE Main CBT Mock Test Series | EdgeIIT",
    description:
      "Simulate the actual NTA JEE Main examination with authentic CBT mock tests, realistic timing conditions, and in-depth performance analytics.",
    images: [`${SITE_URL}/images/student-exam-focus.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/jee-test-series/#webpage`,
      url: `${SITE_URL}/jee-test-series`,
      name: "JEE Mock Test Series | EdgeIIT",
      description:
        "Practice JEE Main with authentic NTA-pattern CBT mock tests, live countdown timer, and detailed step-by-step solutions on EdgeIIT.",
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
          name: "JEE Test Series",
          item: `${SITE_URL}/jee-test-series`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How closely does the EdgeIIT test series match the real JEE Main exam?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "EdgeIIT uses a high-fidelity Computer-Based Test (CBT) engine styled directly after the official NTA examination system. It features 75 question slots across Physics, Chemistry, and Mathematics, standard +4/-1 marking, a numbered question palette with color-coded attempt statuses, and a synchronized countdown timer.",
          },
        },
        {
          "@type": "Question",
          name: "Are detailed solutions provided after completing a test?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. Immediately upon submitting your test attempt, EdgeIIT generates a detailed scorecard with subject breakdown, accuracy rate, and question-by-question review with comprehensive written explanations and diagrams.",
          },
        },
      ],
    },
  ],
};

export default function JeeTestSeriesPage() {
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
              Explore JEE Batches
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
              NTA-PATTERN CBT TEST SERIES • 6 FULL MOCK TESTS
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Realistic JEE Main Mock Tests in an <br className="hidden sm:block" />
            <span className="text-[#315C96]">Authentic NTA CBT Exam Interface</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Eliminate exam-day anxiety with 6 full-syllabus JEE Main mock tests designed to reproduce the exact conditions of the official exam. Includes 100+ hours 1:1 IITian mentorship, chapter-wise mind maps, and a 100% money-back guarantee (Score above 97 percentile and get a 100% fee refund).
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore JEE Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book Guidance Session</span>
            </a>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              TEST ENGINE SPECIFICATIONS
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Engineered for Real Exam Temperament
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Target className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">75-Question NTA Layout</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                25 questions each for Physics, Chemistry, and Mathematics with Single Correct MCQs and Numerical Value inputs matching current JEE Main formats.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Server-Synced 180 Min Timer</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Countdown timer synchronized strictly with server authority. Survives page reloads so you practice real test-day time management without resets.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Anti-Cheating Integrity</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Automatic tab-switch detection and 3-strike violation engine trains candidates to maintain continuous, distraction-free focus throughout the test.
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

