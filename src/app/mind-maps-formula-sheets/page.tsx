import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Layers,
  BookOpen,
  Sparkles,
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
  title: "JEE & NEET Visual Mind Maps | EdgeIIT",
  description:
    "Accelerate your revision with EdgeIIT's chapter-wise visual mind maps. Designed for rapid spatial memory recall in Physics, Chemistry, Biology & Maths.",
  alternates: {
    canonical: `${SITE_URL}/mind-maps-formula-sheets`,
  },
  openGraph: {
    title: "JEE & NEET Visual Mind Maps | EdgeIIT",
    description:
      "High-retention visual mind maps curated by IITian mentors for rapid revision before exams.",
    url: `${SITE_URL}/mind-maps-formula-sheets`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/visual-study-notes.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT Visual Mind Maps",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "JEE & NEET Visual Mind Maps | EdgeIIT",
    description:
      "High-retention visual mind maps curated by IITian mentors for rapid revision.",
    images: [`${SITE_URL}/images/visual-study-notes.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/mind-maps-formula-sheets/#webpage`,
      url: `${SITE_URL}/mind-maps-formula-sheets`,
      name: "Chapter Mind Maps | EdgeIIT",
      description:
        "High-retention visual mind maps for JEE and NEET preparation on EdgeIIT.",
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
          name: "Chapter Mind Maps",
          item: `${SITE_URL}/mind-maps-formula-sheets`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How do visual mind maps improve JEE and NEET revision?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Standard textbooks present information linearly, making it hard to retain dozens of formulas and interconnected reaction mechanisms. Visual mind maps organize concepts hierarchically in 2D space, leveraging spatial memory so you can recall formulas and mechanisms in seconds during the exam.",
          },
        },
        {
          "@type": "Question",
          name: "Are chapter mind maps accessible on mobile and printable?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. All enrolled EdgeIIT students can access digital high-resolution mind maps inside the student portal, formatted for seamless reading on smartphones, tablets, or desktop screens.",
          },
        },
      ],
    },
  ],
};

export default function MindMapsFormulaSheetsPage() {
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
              Explore Batches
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
              HIGH-RETENTION REVISION RESOURCES • 5-SUBJECT COVERAGE
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Revise Entire Chapters in 15 Minutes with <br className="hidden sm:block" />
            <span className="text-[#315C96]">Chapter-Wise Visual Mind Maps</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            Eliminate revision fatigue before exams. Curated by IITian mentors, EdgeIIT&apos;s chapter mind maps connect foundational principles, edge-case derivations, and reaction pathways. High-resolution Google Drive synchronization with 5 subject filters (Physics, Chemistry, Maths, Botany, Zoology) in the student portal.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/batches"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-sm shadow-md transition-all"
            >
              <span>Explore All Batches</span>
              <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
            </Link>
            <a
              href="/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              download="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all shadow-xs"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Download Weekly Schedule</span>
            </a>
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#FFFDF9] hover:bg-[#F1E4D2] text-[#173F7A] font-bold text-sm border border-[#315C96]/40 transition-all"
            >
              <Calendar className="w-4 h-4 text-[#315C96]" />
              <span>Book Mentorship Call</span>
            </a>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              SUBJECT ARCHITECTURE
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              Curated for Speed and Precision
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Organic Chemistry Maps</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Interconnected reaction conversions connecting Alkanes, Alkyl Halides, Alcohols, Carbonyl Compounds, and Amines on single visual canvases.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Physics Conceptual Maps</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Derivations, sign conventions, dimensional constants, and high-frequency problem templates for Electrodynamics, Mechanics, and Modern Physics.
              </p>
            </div>

            <div className="p-6 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#173F7A]">Biology Cycle Diagrams</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                High-yield NCERT pathways covering Photosynthesis, Respiration, Calvin Cycle, Krebs Cycle, and Human Physiology flowcharts.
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

