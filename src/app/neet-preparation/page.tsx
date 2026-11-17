import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Compass,
  Target,
  Layers,
  BarChart3,
  Calendar,
  ArrowRight,
  ArrowLeft,
  HelpCircle,
} from "lucide-react";
import ScoreGradeLogo from "@/components/ScoreGradeLogo";
import Footer from "@/components/Footer";
import { BOOKING_URL, SITE_URL } from "@/data/config";

export const metadata: Metadata = {
  title: "NEET Preparation — Master NEET UG with Dedicated Academic Mentorship",
  description:
    "Prepare for NEET UG with EdgeIIT. Access NCERT-strict full-syllabus CBT mock tests, chapter-wise visual mind maps for Biology & Chemistry, and guidance from experienced mentors.",
  alternates: {
    canonical: `${SITE_URL}/neet-preparation`,
  },
  openGraph: {
    title: "NEET Preparation & Mock Test Series | EdgeIIT",
    description:
      "Structured NEET UG preparation featuring authentic exam-pattern mock tests, NCERT-focused mind maps, and personalized study mentorship. One-time enrollment fee of ₹999.",
    url: `${SITE_URL}/neet-preparation`,
    siteName: "EdgeIIT",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/student-study.jpg`,
        width: 1200,
        height: 630,
        alt: "EdgeIIT NEET UG Preparation & Academic Mentorship",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "NEET Preparation & Mock Test Series | EdgeIIT",
    description:
      "Structured NEET UG preparation with authentic CBT mock tests, NCERT visual mind maps, and personalized study mentorship.",
    images: [`${SITE_URL}/images/student-study.jpg`],
  },
};

const pageSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/neet-preparation/#webpage`,
      url: `${SITE_URL}/neet-preparation`,
      name: "NEET UG Preparation & Mentorship | EdgeIIT",
      description:
        "Structured NEET UG preparation with authentic CBT mock tests, NCERT visual mind maps, and personalized study mentorship.",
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
          name: "NEET Preparation",
          item: `${SITE_URL}/neet-preparation`,
        },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What makes EdgeIIT's NEET preparation unique?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "EdgeIIT emphasizes high-retention visual learning with chapter-wise mind maps for Botany and Zoology, rigorous NCERT-strict Physics numerical practice, and full-length CBT mock tests that simulate the exact pressure of the actual medical entrance exam.",
          },
        },
        {
          "@type": "Question",
          name: "Which batches are offered for NEET aspirants?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "EdgeIIT offers three specialized NEET batches: Class 11 Concept Retention Batch (optimized for 2028), Class 12 Comprehensive Coverage Batch (optimized for 2027), and Dropper Targeted Mastery Batch (optimized for 2027), each available for a one-time enrollment fee of ₹999 with access valid through May 2027.",
          },
        },
        {
          "@type": "Question",
          name: "Does the test series follow the latest NTA NEET exam pattern?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Yes. The EdgeIIT CBT engine supports NEET-pattern assessments across Physics, Chemistry, Botany, and Zoology with Section A and Section B question splits, timing counters, and negative marking analysis.",
          },
        },
      ],
    },
  ],
};

export default function NeetPreparationPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF9] text-[#202124] antialiased">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />

      {/* Top Header */}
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
            <a
              href={BOOKING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold transition-all shadow-sm"
            >
              <Calendar className="w-3.5 h-3.5 text-[#E5CBA9]" />
              <span>Book Free Counselling</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-16 sm:py-24 bg-gradient-to-b from-[#E5CBA9]/60 via-[#F1E4D2]/70 to-[#FFFDF9] border-b border-[#315C96]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#315C96]/30 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#173F7A] animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#173F7A]">
              EDGEIIT NEET UG PREPARATION
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold font-display text-[#173F7A] tracking-tight leading-tight">
            Master NEET UG with Disciplined <br className="hidden sm:block" />
            <span className="text-[#315C96]">NCERT Practice & Academic Mentorship</span>
          </h1>

          <p className="text-base sm:text-lg text-[#202124] max-w-3xl mx-auto leading-relaxed">
            EdgeIIT helps medical aspirants build rapid recall across Biology, conquer high-yield Chemistry mechanisms, and eliminate calculation errors in Physics through 100+ hours 1:1 IITian mentorship every month, 6 full-length CBT mock tests, chapter-wise visual mind maps, and a 100% refund guarantee (Secure a rank under 50,000 and get a 100% fee refund).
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
              <span>Book 1-on-1 Counselling</span>
            </a>
          </div>
        </div>
      </section>

      {/* Core Methodology */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#315C96]">
              NEET STRATEGY
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold font-display text-[#173F7A]">
              How EdgeIIT Helps Medical Aspirants Score 650+
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              High scores in NEET require rapid question scanning, razor-sharp accuracy, and flawless NCERT retention.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                NCERT-Strict Full-Syllabus Mock Tests
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Practice with tests curated line-by-line from NCERT across Botany and Zoology, accompanied by realistic multi-step Physics numericals and Organic Chemistry reaction conversions.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                High-Retention Biology Mind Maps
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Review extensive biological classification, morphology, genetics pathways, and plant physiology in minutes with structured visual diagrams designed for spatial memory recall.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                100+ Hours of Mentorship Every Month
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Work directly with experienced IITian mentors to master the 3-hour exam strategy: completing Biology in 45 minutes, tackling Chemistry in 45 minutes, and saving 80 minutes to solve Physics with high accuracy.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-3xl bg-[#F1E4D2]/40 border border-[#315C96]/20 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#173F7A] text-[#E5CBA9] flex items-center justify-center font-bold">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#173F7A]">
                Estimated Percentile &amp; AIR Projections
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                Instant post-test performance analysis featuring estimated percentile and All India Rank ranges calibrated against 10-year empirical NEET distributions, negative marking trap analysis, and question solutions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Batches */}
      <section className="py-16 bg-[#F1E4D2]/30 border-y border-[#315C96]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              NEET Batches on EdgeIIT
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Enroll today for a one-time fee of ₹999 (discounted from ₹1,499) and get complete access valid through May 2027.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Class 11 Medical
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2028
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Class 11 Concept Retention
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Ideal for medical aspirants who want to build early NCERT mastery in Plant &amp; Animal Kingdom, Cell Biology, and Kinematics.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: May 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#neet-11"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Class 11 Batch
              </Link>
            </div>

            <div className="p-6 rounded-3xl bg-[#FFFDF9] border-2 border-[#173F7A] shadow-md flex flex-col justify-between relative">
              <div className="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-[#173F7A] text-[#E5CBA9] text-[10px] font-black tracking-widest uppercase">
                POPULAR
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Class 12 Medical
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2027
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Class 12 Comprehensive Coverage
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Comprehensive preparation balancing CBSE board examinations with high-frequency NEET mock practice and genetics mastery.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: May 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#neet-12"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Class 12 Batch
              </Link>
            </div>

            <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#315C96]/20 shadow-xs flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold uppercase tracking-wider inline-block">
                    Repeat Aspirants
                  </span>
                  <span className="text-[10px] font-bold text-[#173F7A] bg-[#E5CBA9]/30 px-2 py-0.5 rounded-md">
                    Optimized for 2027
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#173F7A]">
                  Dropper Targeted Mastery
                </h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Targeted backlog recovery, high-density full-syllabus testing, and personalized mentor sessions to secure your dream medical seat.
                </p>
                <div className="pt-2">
                  <div className="text-2xl font-black text-[#173F7A]">
                    ₹999 <span className="text-xs font-normal text-slate-500 line-through">₹1,499</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    One-time enrollment · Expires: May 2027
                  </span>
                </div>
              </div>
              <Link
                href="/#neet-dropper"
                className="mt-6 w-full py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white text-xs font-bold text-center block transition-all"
              >
                Enroll in Dropper Batch
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-16 sm:py-20 bg-[#FFFDF9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <HelpCircle className="w-8 h-8 mx-auto text-[#173F7A]" />
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
              Frequently Asked Questions about EdgeIIT NEET
            </h2>
          </div>

          <div className="space-y-4">
            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                Are the Biology mind maps based strictly on NCERT?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Yes. 100% of our Biology mind maps are curated line-by-line from latest NCERT editions for Class 11 and Class 12, organizing key terminology, examples, scientists, and cycle steps for fast visual revision.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                How often can I attempt mock tests on the student portal?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Once enrolled, assigned mock tests are available in your student portal. You can take them under standard exam timing conditions, and review the detailed answer explanations along with estimated percentile and rank projections immediately after submission.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F1E4D2]/40 border border-[#315C96]/20">
              <h3 className="text-sm sm:text-base font-bold text-[#173F7A] mb-2">
                What is the fee structure for NEET batches?
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                EdgeIIT NEET batches are offered at a flat one-time enrollment fee of ₹999 (discounted from ₹1,499) with full access valid through May 2027. There are no monthly renewal charges or hidden fees.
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

